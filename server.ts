import crypto from 'crypto';
import fs from 'fs';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import {
  GoogleGenAI,
  ThinkingLevel,
  Type,
  type GenerateContentResponse,
} from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const GEMINI_MODEL = 'gemini-4-hydrogen';
const FIREBASE_PROJECT_ID = 'eco-gear-pdrm3';
const SESSION_COOKIE_NAME = 'postwise_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 14; // 14 days
const MAX_DRIVE_FILE_BYTES = 150 * 1024 * 1024; // 150 MB per video
const MAX_CHUNK_BYTES = 4 * 1024 * 1024; // 4 MB per chunk

// Ephemeral fallback avoids hardcoding any secret if SESSION_SECRET env is absent
const SESSION_SECRET =
  process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

const STORAGE_ROOT = path.resolve(__dirname, '.drive-storage');
const FILES_DIR = path.resolve(STORAGE_ROOT, 'files');
const TMP_DIR = path.resolve(STORAGE_ROOT, 'tmp');
const WORKSPACES_DIR = path.resolve(STORAGE_ROOT, 'workspaces');
const ACCOUNTS_PATH = path.resolve(STORAGE_ROOT, 'accounts.json');
const DRIVE_INDEX_PATH = path.resolve(STORAGE_ROOT, 'drive-index.json');

function ensureStorageDirs() {
  for (const dir of [STORAGE_ROOT, FILES_DIR, TMP_DIR, WORKSPACES_DIR]) {
    fs.mkdirSync(dir, { recursive: true });
  }
}
ensureStorageDirs();

const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VIDEO_EXT_RE = /\.(mp4|mov|webm|m4v|mkv|avi|3gp|ogv|mpeg|mpg)$/i;

const ALLOWED_PLATFORMS = ['Instagram', 'TikTok', 'Facebook', 'LinkedIn'] as const;
const ALLOWED_CATEGORIES = [
  'Public Relations',
  'Digital Marketing',
  'Edukasi',
  'Komunikasi Organisasi',
] as const;
const ALLOWED_LANGUAGES: Record<string, string> = {
  en: 'English',
  id: 'Indonesian (Bahasa Indonesia)',
  es: 'Spanish (Español)',
  fr: 'French (Français)',
};

function isValidSafeId(id: unknown): id is string {
  return typeof id === 'string' && SAFE_ID_RE.test(id);
}

function safePathInside(baseDir: string, targetName: string): string {
  if (!isValidSafeId(targetName.replace(/\.[^.]+$/, ''))) {
    throw new Error('Invalid storage path identifier.');
  }
  const baseResolved = path.resolve(baseDir);
  const fullPath = path.resolve(baseResolved, targetName);
  if (!fullPath.startsWith(baseResolved + path.sep)) {
    throw new Error('Path traversal blocked.');
  }
  return fullPath;
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function readJsonFileSync<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, 'utf8');
    if (!raw.trim()) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonFileAtomicSync(filePath: string, data: unknown): void {
  const tmpPath = `${filePath}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, filePath);
}

// ============================================================================
// Accounts, Sessions & Firebase RS256 Bridge
// ============================================================================

interface StoredAccount {
  uid: string;
  email: string;
  displayName: string;
  role: string;
  timezone: string;
  theme: 'light' | 'dark';
  language: 'en' | 'id' | 'es' | 'fr';
  photoURL: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
}

interface SessionPayload {
  uid: string;
  authType: 'workspace' | 'firebase';
  email: string;
  displayName: string;
  exp: number;
}

function loadAccounts(): StoredAccount[] {
  const data = readJsonFileSync<{ accounts?: StoredAccount[] }>(ACCOUNTS_PATH, {
    accounts: [],
  });
  return Array.isArray(data.accounts) ? data.accounts : [];
}

function saveAccounts(accounts: StoredAccount[]): void {
  writeJsonFileAtomicSync(ACCOUNTS_PATH, { accounts });
}

function hashPassword(password: string, existingSalt?: string): {
  salt: string;
  hash: string;
} {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyPassword(password: string, account: StoredAccount): boolean {
  const { hash } = hashPassword(password, account.salt);
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(account.passwordHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function signSession(payload: SessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as Partial<SessionPayload>;
    if (
      !isValidSafeId(parsed.uid) ||
      (parsed.authType !== 'workspace' && parsed.authType !== 'firebase') ||
      typeof parsed.exp !== 'number' ||
      parsed.exp < Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return {
      uid: parsed.uid,
      authType: parsed.authType,
      email: typeof parsed.email === 'string' ? parsed.email : '',
      displayName: typeof parsed.displayName === 'string' ? parsed.displayName : 'User',
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx <= 0) continue;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function getSessionFromReq(req: express.Request): SessionPayload | null {
  const cookies = parseCookies(req.headers.cookie);
  return verifySessionToken(cookies[SESSION_COOKIE_NAME]);
}

function isHttpsRequest(req: express.Request): boolean {
  const forwardedProto = req.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase();
  return req.secure || forwardedProto === 'https';
}

function setSessionCookie(
  req: express.Request,
  res: express.Response,
  payload: Omit<SessionPayload, 'exp'>
): void {
  const token = signSession({
    ...payload,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  });
  const secure = isHttpsRequest(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${SESSION_TTL_SECONDS}`,
  ];
  if (secure) {
    parts.push('SameSite=None', 'Secure', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(req: express.Request, res: express.Response): void {
  const secure = isHttpsRequest(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
  ];
  if (secure) {
    parts.push('SameSite=None', 'Secure', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function verifyMutationCsrf(req: express.Request, res: express.Response): boolean {
  if (req.get('X-Requested-With') !== 'POSTWISE') {
    res.status(403).json({
      error: 'CSRF_CHECK_FAILED',
      message: 'Missing required workspace request header.',
    });
    return false;
  }
  const origin = req.get('origin');
  const expectedHost = (
    req.get('x-forwarded-host')?.split(',')[0]?.trim() ||
    req.get('host') ||
    ''
  ).toLowerCase();
  if (origin && expectedHost) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      if (originHost !== expectedHost) {
        res.status(403).json({
          error: 'ORIGIN_MISMATCH',
          message: 'Cross-origin request rejected.',
        });
        return false;
      }
    } catch {
      res.status(403).json({
        error: 'INVALID_ORIGIN',
        message: 'Invalid request origin.',
      });
      return false;
    }
  }
  return true;
}

function publicAccountView(acc: StoredAccount) {
  return {
    uid: acc.uid,
    email: acc.email,
    displayName: acc.displayName,
    role: acc.role,
    timezone: acc.timezone,
    theme: acc.theme,
    language: acc.language,
    photoURL: acc.photoURL,
    providerId: 'password' as const,
    authType: 'workspace' as const,
  };
}

// Simple per-key auth attempt rate limiter (brute-force protection)
const authAttempts = new Map<string, { count: number; resetAt: number }>();
function checkAuthRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = authAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    authAttempts.set(key, { count: 1, resetAt: now + 5 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 20) {
    return false;
  }
  entry.count += 1;
  return true;
}

// Firebase public X.509 certificate cache & RS256 ID token verifier
let cachedCerts: Record<string, string> = {};
let certsExpiresAt = 0;

async function getFirebasePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (now < certsExpiresAt && Object.keys(cachedCerts).length > 0) {
    return cachedCerts;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!resp.ok) {
    throw new Error('Failed to fetch Firebase public certificates.');
  }
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;
  cachedCerts = (await resp.json()) as Record<string, string>;
  certsExpiresAt = now + Math.max(60, maxAgeSec) * 1000;
  return cachedCerts;
}

async function verifyFirebaseIdToken(idToken: string): Promise<{
  uid: string;
  email: string;
  name: string;
}> {
  const segments = idToken.split('.');
  if (segments.length !== 3) {
    throw new Error('Malformed Firebase ID token.');
  }
  const [headerB64, payloadB64, sigB64] = segments;
  const header = JSON.parse(
    Buffer.from(headerB64, 'base64url').toString('utf8')
  ) as { alg?: string; kid?: string };
  if (header.alg !== 'RS256' || typeof header.kid !== 'string') {
    throw new Error('Unsupported Firebase token header.');
  }

  const certs = await getFirebasePublicCerts();
  const certPem = certs[header.kid];
  if (!certPem) {
    throw new Error('Firebase signing key not found.');
  }

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();
  const signatureOk = verifier.verify(certPem, Buffer.from(sigB64, 'base64url'));
  if (!signatureOk) {
    throw new Error('Invalid Firebase ID token signature.');
  }

  const payload = JSON.parse(
    Buffer.from(payloadB64, 'base64url').toString('utf8')
  ) as Record<string, unknown>;
  const nowSec = Math.floor(Date.now() / 1000);
  const expectedIss = `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`;
  if (payload.aud !== FIREBASE_PROJECT_ID || payload.iss !== expectedIss) {
    throw new Error('Firebase token audience or issuer mismatch.');
  }
  if (!isValidSafeId(payload.sub)) {
    throw new Error('Invalid Firebase token subject.');
  }
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec - 60) {
    throw new Error('Firebase ID token expired.');
  }
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) {
    throw new Error('Firebase ID token issued-at invalid.');
  }

  return {
    uid: payload.sub,
    email: typeof payload.email === 'string' ? payload.email : '',
    name: typeof payload.name === 'string' ? payload.name : 'User',
  };
}

// ============================================================================
// Cloud Drive Storage Index & Chunked Upload State
// ============================================================================

interface DriveFileRecord {
  fileId: string;
  ownerId: string;
  contentId: string;
  sourceType: 'upload' | 'link';
  fileName: string;
  mimeType: string;
  size: number;
  storedFileName?: string;
  externalUrl?: string;
  updatedAt: string;
}

interface PendingUploadSession {
  uploadId: string;
  ownerId: string;
  contentId: string;
  fileName: string;
  mimeType: string;
  expectedSize: number;
  receivedBytes: number;
  tmpPath: string;
  createdAt: number;
}

const pendingUploads = new Map<string, PendingUploadSession>();

function loadDriveIndex(): DriveFileRecord[] {
  const data = readJsonFileSync<{ files?: DriveFileRecord[] }>(DRIVE_INDEX_PATH, {
    files: [],
  });
  return Array.isArray(data.files) ? data.files : [];
}

function saveDriveIndex(files: DriveFileRecord[]): void {
  writeJsonFileAtomicSync(DRIVE_INDEX_PATH, { files });
}

function sanitizeSafeDownloadName(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9._ -]/g, '_').trim();
  return cleaned || 'postwise-video.mp4';
}

function toPublicDriveRecord(rec: DriveFileRecord) {
  return {
    fileId: rec.fileId,
    contentId: rec.contentId,
    sourceType: rec.sourceType,
    fileName: rec.fileName,
    mimeType: rec.mimeType,
    size: rec.size,
    streamUrl:
      rec.sourceType === 'upload'
        ? `/api/drive/file/${rec.fileId}`
        : rec.externalUrl || '',
    downloadUrl:
      rec.sourceType === 'upload'
        ? `/api/drive/file/${rec.fileId}?download=1`
        : rec.externalUrl || '',
    externalUrl: rec.externalUrl,
    updatedAt: rec.updatedAt,
  };
}

function removeStoredBinarySafe(storedFileName: string | undefined): void {
  if (!storedFileName) return;
  try {
    const filePath = safePathInside(FILES_DIR, storedFileName);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch {
    // ignore cleanup error
  }
}

function cleanupExpiredPendingUploads(): void {
  const cutoff = Date.now() - 60 * 60 * 1000;
  for (const [id, sess] of pendingUploads.entries()) {
    if (sess.createdAt < cutoff) {
      pendingUploads.delete(id);
      try {
        if (fs.existsSync(sess.tmpPath)) fs.unlinkSync(sess.tmpPath);
      } catch {
        // ignore
      }
    }
  }
}

function isAllowedExternalUrl(raw: string): string | null {
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== 'https:' && u.protocol !== 'http:') {
      return null;
    }
    return u.toString();
  } catch {
    return null;
  }
}

// ============================================================================
// Gemini AI Helpers
// ============================================================================

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isNonRetryableError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return (
    msg.includes('API_KEY_INVALID') ||
    msg.includes('PERMISSION_DENIED') ||
    msg.includes('NOT_FOUND') ||
    msg.includes('INVALID_ARGUMENT') ||
    /\b(400|401|403|404)\b/.test(msg)
  );
}

async function withGeminiRetry<T>(
  operation: () => Promise<T>,
  maxAttempts = 3
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (err) {
      lastError = err;
      if (attempt >= maxAttempts || isNonRetryableError(err)) {
        throw err;
      }
      const backoffMs = 500 * Math.pow(2, attempt - 1) + Math.floor(Math.random() * 150);
      await new Promise((resolve) => setTimeout(resolve, backoffMs));
    }
  }
  throw lastError;
}

function extractUpstreamStatus(err: unknown): { status: number; message: string } {
  const rawMessage =
    err instanceof Error ? err.message : 'Unexpected Gemini API error.';

  if (rawMessage.includes('API_KEY_INVALID') || /\b400\b/.test(rawMessage)) {
    return {
      status: 400,
      message:
        'Gemini API key appears invalid or request was rejected. Please check GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (rawMessage.includes('PERMISSION_DENIED') || /\b403\b/.test(rawMessage)) {
    return {
      status: 403,
      message:
        'Gemini API permission denied. Please verify your GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (rawMessage.includes('NOT_FOUND') || /\b404\b/.test(rawMessage)) {
    return {
      status: 404,
      message: `Gemini model (${GEMINI_MODEL}) was not found or is currently unavailable.`,
    };
  }
  if (rawMessage.includes('RESOURCE_EXHAUSTED') || /\b429\b/.test(rawMessage)) {
    return {
      status: 429,
      message:
        'Gemini API quota or rate limit reached. Wait briefly or review your API key billing tier in Settings > Secrets.',
    };
  }
  return {
    status: 502,
    message: rawMessage,
  };
}

// ============================================================================
// Express App Initialization
// ============================================================================

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Raw binary parser specifically for chunked Cloud Drive uploads
  app.use(
    '/api/drive/upload-chunk',
    express.raw({ type: 'application/octet-stream', limit: MAX_CHUNK_BYTES })
  );
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    const aiConfigured = Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');
    res.json({
      ok: true,
      model: GEMINI_MODEL,
      aiConfigured,
      cloudDriveEnabled: true,
      workspaceAuthEnabled: true,
      maxFileBytes: MAX_DRIVE_FILE_BYTES,
    });
  });

  // --------------------------------------------------------------------------
  // Domain-Independent Workspace Auth & Firebase Session Bridge
  // --------------------------------------------------------------------------

  app.get('/api/auth/me', (req, res) => {
    const session = getSessionFromReq(req);
    if (!session) {
      res.json({ user: null });
      return;
    }
    if (session.authType === 'workspace') {
      const account = loadAccounts().find((a) => a.uid === session.uid);
      if (!account) {
        clearSessionCookie(req, res);
        res.json({ user: null });
        return;
      }
      res.json({ user: publicAccountView(account) });
      return;
    }
    res.json({
      user: {
        uid: session.uid,
        email: session.email,
        displayName: session.displayName,
        authType: 'firebase',
      },
    });
  });

  app.post('/api/auth/register', (req, res) => {
    if (!verifyMutationCsrf(req, res)) return;

    const ipKey = `reg:${req.ip || 'unknown'}`;
    if (!checkAuthRateLimit(ipKey)) {
      res.status(429).json({
        error: 'RATE_LIMITED',
        message: 'Too many registration attempts. Please wait a few minutes.',
      });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const email = sanitizeText(body.email, 254).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    const displayName =
      sanitizeText(body.displayName, 120) || email.split('@')[0] || 'User';
    const role = sanitizeText(body.role, 80) || 'Social Media & PR Lead';
    const timezone = sanitizeText(body.timezone, 80) || 'Asia/Jakarta';
    const theme = body.theme === 'dark' ? 'dark' : 'light';
    const language =
      body.language === 'id' || body.language === 'es' || body.language === 'fr'
        ? body.language
        : 'en';

    if (!EMAIL_RE.test(email)) {
      res.status(400).json({
        error: 'INVALID_EMAIL',
        message: 'Please enter a valid email address.',
      });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({
        error: 'INVALID_PASSWORD',
        message: 'Password must be between 6 and 128 characters.',
      });
      return;
    }

    const accounts = loadAccounts();
    if (accounts.some((a) => a.email === email)) {
      res.status(409).json({
        error: 'EMAIL_EXISTS',
        message: 'An account with this email already exists. Please sign in instead.',
      });
      return;
    }

    const { salt, hash } = hashPassword(password);
    const nowIso = new Date().toISOString();
    const account: StoredAccount = {
      uid: `ws_${crypto.randomUUID().replace(/-/g, '')}`,
      email,
      displayName,
      role,
      timezone,
      theme,
      language,
      photoURL: '',
      salt,
      passwordHash: hash,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    accounts.push(account);
    saveAccounts(accounts);

    setSessionCookie(req, res, {
      uid: account.uid,
      authType: 'workspace',
      email: account.email,
      displayName: account.displayName,
    });

    res.status(201).json({ user: publicAccountView(account) });
  });

  app.post('/api/auth/login', (req, res) => {
    if (!verifyMutationCsrf(req, res)) return;

    const body = (req.body ?? {}) as Record<string, unknown>;
    const email = sanitizeText(body.email, 254).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';

    const rateKey = `login:${req.ip || 'unknown'}:${email}`;
    if (!checkAuthRateLimit(rateKey)) {
      res.status(429).json({
        error: 'RATE_LIMITED',
        message: 'Too many login attempts. Please wait a few minutes.',
      });
      return;
    }

    if (!EMAIL_RE.test(email) || !password) {
      res.status(400).json({
        error: 'INVALID_CREDENTIALS',
        message: 'Email and password are required.',
      });
      return;
    }

    const accounts = loadAccounts();
    const account = accounts.find((a) => a.email === email);
    if (!account || !verifyPassword(password, account)) {
      res.status(401).json({
        error: 'INVALID_CREDENTIALS',
        message: 'Incorrect email or password.',
      });
      return;
    }

    setSessionCookie(req, res, {
      uid: account.uid,
      authType: 'workspace',
      email: account.email,
      displayName: account.displayName,
    });

    res.json({ user: publicAccountView(account) });
  });

  app.post('/api/auth/firebase-bridge', async (req, res) => {
    if (!verifyMutationCsrf(req, res)) return;

    const body = (req.body ?? {}) as Record<string, unknown>;
    const idToken = typeof body.idToken === 'string' ? body.idToken.trim() : '';
    if (!idToken) {
      res.status(400).json({
        error: 'MISSING_TOKEN',
        message: 'Firebase ID token is required.',
      });
      return;
    }

    try {
      const verified = await verifyFirebaseIdToken(idToken);
      setSessionCookie(req, res, {
        uid: verified.uid,
        authType: 'firebase',
        email: verified.email,
        displayName: verified.name,
      });
      res.json({ ok: true, uid: verified.uid });
    } catch (err) {
      res.status(401).json({
        error: 'INVALID_FIREBASE_TOKEN',
        message:
          err instanceof Error ? err.message : 'Could not verify Firebase token.',
      });
    }
  });

  app.patch('/api/auth/profile', (req, res) => {
    if (!verifyMutationCsrf(req, res)) return;

    const session = getSessionFromReq(req);
    if (!session || session.authType !== 'workspace') {
      res.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Workspace authentication required.',
      });
      return;
    }

    const accounts = loadAccounts();
    const idx = accounts.findIndex((a) => a.uid === session.uid);
    if (idx === -1) {
      res.status(404).json({ error: 'ACCOUNT_NOT_FOUND' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const current = accounts[idx];
    const next: StoredAccount = {
      ...current,
      displayName:
        body.displayName !== undefined
          ? sanitizeText(body.displayName, 120) || current.displayName
          : current.displayName,
      role:
        body.role !== undefined
          ? sanitizeText(body.role, 80) || current.role
          : current.role,
      timezone:
        body.timezone !== undefined
          ? sanitizeText(body.timezone, 80) || current.timezone
          : current.timezone,
      theme:
        body.theme === 'light' || body.theme === 'dark'
          ? body.theme
          : current.theme,
      language:
        body.language === 'en' ||
        body.language === 'id' ||
        body.language === 'es' ||
        body.language === 'fr'
          ? body.language
          : current.language,
      photoURL:
        body.photoURL !== undefined
          ? sanitizeText(body.photoURL, 1024)
          : current.photoURL,
      updatedAt: new Date().toISOString(),
    };

    accounts[idx] = next;
    saveAccounts(accounts);
    res.json({ user: publicAccountView(next) });
  });

  app.post('/api/auth/logout', (req, res) => {
    if (!verifyMutationCsrf(req, res)) return;
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  // --------------------------------------------------------------------------
  // Workspace Cross-Device Sync API (for Workspace Email/Password accounts)
  // --------------------------------------------------------------------------

  app.get('/api/workspace', (req, res) => {
    const session = getSessionFromReq(req);
    if (!session || session.authType !== 'workspace') {
      res.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Sign in with a Workspace account to sync progress.',
      });
      return;
    }

    const filePath = safePathInside(WORKSPACES_DIR, `${session.uid}.json`);
    const existing = readJsonFileSync<{
      contents?: unknown[];
      notifications?: unknown[];
      notificationPrefs?: Record<string, boolean>;
    }>(filePath, {
      contents: [],
      notifications: [],
      notificationPrefs: {
        scheduleReminder: true,
        optimalTimeAlert: true,
        revisionAlert: true,
        weeklyDigest: false,
      },
    });

    res.json({
      contents: Array.isArray(existing.contents) ? existing.contents : [],
      notifications: Array.isArray(existing.notifications) ? existing.notifications : [],
      notificationPrefs: existing.notificationPrefs ?? {
        scheduleReminder: true,
        optimalTimeAlert: true,
        revisionAlert: true,
        weeklyDigest: false,
      },
    });
  });

  app.put('/api/workspace', (req, res) => {
    if (!verifyMutationCsrf(req, res)) return;

    const session = getSessionFromReq(req);
    if (!session || session.authType !== 'workspace') {
      res.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Sign in with a Workspace account to save progress.',
      });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const contents = Array.isArray(body.contents) ? body.contents.slice(0, 200) : [];
    const notifications = Array.isArray(body.notifications)
      ? body.notifications.slice(0, 40)
      : [];
    const notificationPrefs =
      body.notificationPrefs && typeof body.notificationPrefs === 'object'
        ? body.notificationPrefs
        : {
            scheduleReminder: true,
            optimalTimeAlert: true,
            revisionAlert: true,
            weeklyDigest: false,
          };

    const filePath = safePathInside(WORKSPACES_DIR, `${session.uid}.json`);
    writeJsonFileAtomicSync(filePath, {
      contents,
      notifications,
      notificationPrefs,
      updatedAt: new Date().toISOString(),
    });
    res.json({ ok: true });
  });

  // --------------------------------------------------------------------------
  // Google-Drive-Style Cross-Device Video Storage & Streaming (/api/drive/*)
  // --------------------------------------------------------------------------

  app.get('/api/drive/health', (_req, res) => {
    res.json({
      ok: true,
      maxFileBytes: MAX_DRIVE_FILE_BYTES,
      chunkBytes: 2 * 1024 * 1024,
    });
  });

  app.get('/api/drive/files', (req, res) => {
    const session = getSessionFromReq(req);
    if (!session) {
      res.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Sign in to access your Cloud Drive video library.',
      });
      return;
    }

    const userFiles = loadDriveIndex().filter((f) => f.ownerId === session.uid);
    const totalBytes = userFiles.reduce(
      (sum, f) => sum + (f.sourceType === 'upload' ? f.size : 0),
      0
    );
    res.json({
      files: userFiles.map(toPublicDriveRecord),
      totalBytes,
      maxFileBytes: MAX_DRIVE_FILE_BYTES,
    });
  });

  app.post('/api/drive/upload-init', (req, res) => {
    if (!verifyMutationCsrf(req, res)) return;

    const session = getSessionFromReq(req);
    if (!session) {
      res.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Sign in first so videos can sync across devices.',
      });
      return;
    }

    cleanupExpiredPendingUploads();

    const body = (req.body ?? {}) as Record<string, unknown>;
    const contentId = body.contentId;
    const fileName = sanitizeText(body.fileName, 255);
    const mimeType = sanitizeText(body.mimeType, 120) || 'video/mp4';
    const size = Number(body.size);

    if (!isValidSafeId(contentId)) {
      res.status(400).json({ error: 'INVALID_CONTENT_ID', message: 'Invalid content ID.' });
      return;
    }
    if (!fileName || (!mimeType.startsWith('video/') && !VIDEO_EXT_RE.test(fileName))) {
      res.status(400).json({
        error: 'INVALID_VIDEO_TYPE',
        message: 'Only video files are accepted.',
      });
      return;
    }
    if (!Number.isFinite(size) || size <= 0 || size > MAX_DRIVE_FILE_BYTES) {
      res.status(400).json({
        error: 'INVALID_FILE_SIZE',
        message: `Video size must be between 1 byte and ${Math.round(
          MAX_DRIVE_FILE_BYTES / (1024 * 1024)
        )} MB.`,
      });
      return;
    }

    const uploadId = `upl_${crypto.randomUUID().replace(/-/g, '')}`;
    const tmpPath = safePathInside(TMP_DIR, `${uploadId}.part`);
    fs.writeFileSync(tmpPath, Buffer.alloc(0));

    pendingUploads.set(uploadId, {
      uploadId,
      ownerId: session.uid,
      contentId,
      fileName,
      mimeType,
      expectedSize: size,
      receivedBytes: 0,
      tmpPath,
      createdAt: Date.now(),
    });

    res.json({ uploadId, chunkBytes: 2 * 1024 * 1024 });
  });

  app.post('/api/drive/upload-chunk', (req, res) => {
    if (!verifyMutationCsrf(req, res)) return;

    const session = getSessionFromReq(req);
    if (!session) {
      res.status(401).json({ error: 'UNAUTHORIZED', message: 'Session expired.' });
      return;
    }

    const uploadId = typeof req.query.uploadId === 'string' ? req.query.uploadId : '';
    const upload = pendingUploads.get(uploadId);
    if (!upload || upload.ownerId !== session.uid) {
      res.status(404).json({
        error: 'UPLOAD_NOT_FOUND',
        message: 'Upload session not found or unauthorized.',
      });
      return;
    }

    const chunk = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    if (chunk.length === 0) {
      res.status(400).json({ error: 'EMPTY_CHUNK', message: 'Empty chunk received.' });
      return;
    }
    if (upload.receivedBytes + chunk.length > MAX_DRIVE_FILE_BYTES) {
      pendingUploads.delete(uploadId);
      try {
        fs.unlinkSync(upload.tmpPath);
      } catch {
        // ignore
      }
      res.status(413).json({
        error: 'FILE_TOO_LARGE',
        message: 'Uploaded video exceeds maximum allowed size.',
      });
      return;
    }

    fs.appendFileSync(upload.tmpPath, chunk);
    upload.receivedBytes += chunk.length;
    res.json({ ok: true, receivedBytes: upload.receivedBytes });
  });

  app.post('/api/drive/upload-complete', (req, res) => {
    if (!verifyMutationCsrf(req, res)) return;

    const session = getSessionFromReq(req);
    if (!session) {
      res.status(401).json({ error: 'UNAUTHORIZED', message: 'Session expired.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const uploadId = typeof body.uploadId === 'string' ? body.uploadId : '';
    const upload = pendingUploads.get(uploadId);
    if (!upload || upload.ownerId !== session.uid) {
      res.status(404).json({
        error: 'UPLOAD_NOT_FOUND',
        message: 'Upload session not found.',
      });
      return;
    }

    pendingUploads.delete(uploadId);

    const fileId = `drv_${crypto.randomUUID().replace(/-/g, '')}`;
    const storedFileName = `${fileId}.bin`;
    const finalPath = safePathInside(FILES_DIR, storedFileName);
    fs.renameSync(upload.tmpPath, finalPath);
    const stat = fs.statSync(finalPath);

    const index = loadDriveIndex();
    const filtered = index.filter((item) => {
      if (item.ownerId === session.uid && item.contentId === upload.contentId) {
        removeStoredBinarySafe(item.storedFileName);
        return false;
      }
      return true;
    });

    const record: DriveFileRecord = {
      fileId,
      ownerId: session.uid,
      contentId: upload.contentId,
      sourceType: 'upload',
      fileName: upload.fileName,
      mimeType: upload.mimeType,
      size: stat.size,
      storedFileName,
      updatedAt: new Date().toISOString(),
    };

    filtered.push(record);
    saveDriveIndex(filtered);

    res.status(201).json({ file: toPublicDriveRecord(record) });
  });

  app.post('/api/drive/link', (req, res) => {
    if (!verifyMutationCsrf(req, res)) return;

    const session = getSessionFromReq(req);
    if (!session) {
      res.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Sign in to attach a Cloud Drive link.',
      });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const contentId = body.contentId;
    const rawUrl = typeof body.url === 'string' ? body.url : '';
    const fileName = sanitizeText(body.fileName, 255) || 'Cloud Video Link';

    if (!isValidSafeId(contentId)) {
      res.status(400).json({ error: 'INVALID_CONTENT_ID', message: 'Invalid content ID.' });
      return;
    }

    const safeUrl = rawUrl.length <= 2048 ? isAllowedExternalUrl(rawUrl) : null;
    if (!safeUrl) {
      res.status(400).json({
        error: 'INVALID_URL',
        message: 'Provide a valid https:// or http:// Google Drive / video link.',
      });
      return;
    }

    const index = loadDriveIndex();
    const filtered = index.filter((item) => {
      if (item.ownerId === session.uid && item.contentId === contentId) {
        removeStoredBinarySafe(item.storedFileName);
        return false;
      }
      return true;
    });

    const record: DriveFileRecord = {
      fileId: `lnk_${crypto.randomUUID().replace(/-/g, '')}`,
      ownerId: session.uid,
      contentId,
      sourceType: 'link',
      fileName,
      mimeType: 'video/cloud-link',
      size: 0,
      externalUrl: safeUrl,
      updatedAt: new Date().toISOString(),
    };

    filtered.push(record);
    saveDriveIndex(filtered);
    res.status(201).json({ file: toPublicDriveRecord(record) });
  });

  app.get('/api/drive/file/:fileId', (req, res) => {
    const session = getSessionFromReq(req);
    if (!session) {
      res.status(401).json({ error: 'UNAUTHORIZED', message: 'Sign in required.' });
      return;
    }

    const fileId = req.params.fileId;
    if (!isValidSafeId(fileId)) {
      res.status(400).json({ error: 'INVALID_FILE_ID' });
      return;
    }

    const record = loadDriveIndex().find(
      (f) => f.fileId === fileId && f.ownerId === session.uid
    );
    if (!record || record.sourceType !== 'upload' || !record.storedFileName) {
      res.status(404).json({ error: 'FILE_NOT_FOUND' });
      return;
    }

    let filePath: string;
    try {
      filePath = safePathInside(FILES_DIR, record.storedFileName);
    } catch {
      res.status(400).json({ error: 'INVALID_PATH' });
      return;
    }

    if (!fs.existsSync(filePath)) {
      res.status(404).json({ error: 'FILE_MISSING' });
      return;
    }

    const stat = fs.statSync(filePath);
    const total = stat.size;
    const isDownload = req.query.download === '1';

    res.setHeader('Content-Type', record.mimeType || 'video/mp4');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'private, max-age=3600');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (isDownload) {
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${sanitizeSafeDownloadName(record.fileName)}"`
      );
    }

    const range = req.headers.range;
    if (range && typeof range === 'string') {
      const match = /^bytes=(\d+)-(\d*)$/.exec(range.trim());
      if (!match) {
        res.status(416).setHeader('Content-Range', `bytes */${total}`).end();
        return;
      }
      const start = Number(match[1]);
      const end = match[2] ? Math.min(total - 1, Number(match[2])) : total - 1;
      if (start >= total || start > end || Number.isNaN(start) || Number.isNaN(end)) {
        res.status(416).setHeader('Content-Range', `bytes */${total}`).end();
        return;
      }
      const chunkLen = end - start + 1;
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${total}`);
      res.setHeader('Content-Length', String(chunkLen));
      fs.createReadStream(filePath, { start, end }).pipe(res);
      return;
    }

    res.setHeader('Content-Length', String(total));
    fs.createReadStream(filePath).pipe(res);
  });

  app.delete('/api/drive/by-content/:contentId', (req, res) => {
    if (!verifyMutationCsrf(req, res)) return;

    const session = getSessionFromReq(req);
    if (!session) {
      res.status(401).json({ error: 'UNAUTHORIZED' });
      return;
    }
    const contentId = req.params.contentId;
    if (!isValidSafeId(contentId)) {
      res.status(400).json({ error: 'INVALID_CONTENT_ID' });
      return;
    }

    const index = loadDriveIndex();
    const next = index.filter((item) => {
      if (item.ownerId === session.uid && item.contentId === contentId) {
        removeStoredBinarySafe(item.storedFileName);
        return false;
      }
      return true;
    });
    saveDriveIndex(next);
    res.json({ ok: true });
  });

  app.delete('/api/drive/file/:fileId', (req, res) => {
    if (!verifyMutationCsrf(req, res)) return;

    const session = getSessionFromReq(req);
    if (!session) {
      res.status(401).json({ error: 'UNAUTHORIZED' });
      return;
    }
    const fileId = req.params.fileId;
    if (!isValidSafeId(fileId)) {
      res.status(400).json({ error: 'INVALID_FILE_ID' });
      return;
    }

    const index = loadDriveIndex();
    const next = index.filter((item) => {
      if (item.ownerId === session.uid && item.fileId === fileId) {
        removeStoredBinarySafe(item.storedFileName);
        return false;
      }
      return true;
    });
    saveDriveIndex(next);
    res.json({ ok: true });
  });

  // --------------------------------------------------------------------------
  // Gemini AI Endpoints
  // --------------------------------------------------------------------------

  app.post('/api/ai/content-assistant', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY_MISSING',
        message:
          'GEMINI_API_KEY is not configured yet. Add your Gemini API key in Settings > Secrets to generate AI recommendations.',
      });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const topic = sanitizeText(body.topic, 500);
    if (!topic) {
      res.status(400).json({
        error: 'INVALID_INPUT',
        message: 'Topic or campaign brief is required.',
      });
      return;
    }

    const platform = ALLOWED_PLATFORMS.includes(body.platform as (typeof ALLOWED_PLATFORMS)[number])
      ? (body.platform as string)
      : 'Instagram';
    const category = ALLOWED_CATEGORIES.includes(body.category as (typeof ALLOWED_CATEGORIES)[number])
      ? (body.category as string)
      : 'Public Relations';
    const targetAudience =
      sanitizeText(body.targetAudience, 200) || 'General public, media & stakeholders';
    const tone = sanitizeText(body.tone, 120) || 'Credible, engaging & brand-safe';
    const langCode = typeof body.language === 'string' && body.language in ALLOWED_LANGUAGES
      ? body.language
      : 'en';
    const outputLanguage = ALLOWED_LANGUAGES[langCode];
    const count = Math.min(3, Math.max(1, Number(body.count) || 3));

    const prompt = [
      `Generate ${count} distinct, high-impact social media and PR content recommendations.`,
      `Campaign / Topic Brief: ${topic}`,
      `Target Platform: ${platform}`,
      `Category: ${category}`,
      `Target Audience: ${targetAudience}`,
      `Desired Tone: ${tone}`,
      `Write all titles, hooks, captions, and rationales strictly in ${outputLanguage}.`,
      `Include optimal posting time in 24-hour HH:mm format suited for ${platform}, recommended day of week, format (Reels, Carousel, Story, Video, or Image), and 5-7 relevant hashtags (each starting with #).`,
    ].join('\n');

    try {
      const response = await withGeminiRetry(() =>
        ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: prompt,
          config: {
            systemInstruction:
              'You are a senior Creative Strategist and Public Relations Communications Director for POSTWISE. Provide crisp, publication-ready social media ideas with realistic hooks, audience-aligned captions, and optimal posting hours.',
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                ideas: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      hook: { type: Type.STRING },
                      caption: { type: Type.STRING },
                      hashtags: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      format: {
                        type: Type.STRING,
                        enum: ['Reels', 'Carousel', 'Story', 'Video', 'Image'],
                      },
                      recommendedTime: {
                        type: Type.STRING,
                        description: '24-hour HH:mm format, e.g. 19:00',
                      },
                      recommendedDay: { type: Type.STRING },
                      rationale: { type: Type.STRING },
                    },
                    required: [
                      'title',
                      'hook',
                      'caption',
                      'hashtags',
                      'format',
                      'recommendedTime',
                      'recommendedDay',
                      'rationale',
                    ],
                  },
                },
              },
              required: ['ideas'],
            },
          },
        })
      );

      const rawJson = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawJson) as { ideas?: unknown[] };
      if (!Array.isArray(parsed.ideas)) {
        res.status(502).json({
          error: 'INVALID_MODEL_RESPONSE',
          message: 'Model returned an unexpected structure.',
        });
        return;
      }

      res.json({ ideas: parsed.ideas, model: GEMINI_MODEL });
    } catch (err) {
      const { status, message } = extractUpstreamStatus(err);
      res.status(status).json({ error: 'GEMINI_REQUEST_FAILED', message });
    }
  });

  app.post('/api/ai/chat', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY_MISSING',
        message:
          'GEMINI_API_KEY is not configured yet. Add your Gemini API key in Settings > Secrets to chat with Gemini AI.',
      });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const message = sanitizeText(body.message, 1500);
    if (!message) {
      res.status(400).json({
        error: 'INVALID_INPUT',
        message: 'Chat message cannot be empty.',
      });
      return;
    }

    const platform = ALLOWED_PLATFORMS.includes(body.platform as (typeof ALLOWED_PLATFORMS)[number])
      ? (body.platform as string)
      : 'Instagram';
    const category = ALLOWED_CATEGORIES.includes(body.category as (typeof ALLOWED_CATEGORIES)[number])
      ? (body.category as string)
      : 'Public Relations';
    const langCode = typeof body.language === 'string' && body.language in ALLOWED_LANGUAGES
      ? body.language
      : 'en';
    const outputLanguage = ALLOWED_LANGUAGES[langCode];

    const rawHistory = Array.isArray(body.history) ? body.history.slice(-12) : [];
    const history = rawHistory
      .map((entry) => {
        if (!entry || typeof entry !== 'object') return null;
        const item = entry as Record<string, unknown>;
        const role = item.role === 'model' ? 'model' : item.role === 'user' ? 'user' : null;
        const text = sanitizeText(item.text, 2000);
        if (!role || !text) return null;
        return { role, parts: [{ text }] };
      })
      .filter(
        (entry): entry is { role: 'user' | 'model'; parts: { text: string }[] } =>
          Boolean(entry)
      );

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    let closed = false;
    req.on('close', () => {
      closed = true;
    });

    try {
      const chat = ai.chats.create({
        model: GEMINI_MODEL,
        history,
        config: {
          systemInstruction: [
            'You are POSTWISE Gemini PR Strategist — an experienced Public Relations & Social Media Editorial Director.',
            `Active workspace context: Platform = ${platform}, Category = ${category}.`,
            `Respond strictly in ${outputLanguage}.`,
            'Give practical, concise, actionable guidance for PR campaigns, press statements, captions, hooks, and editorial calendars.',
            'Keep answers well-structured with crisp bullet points or ready-to-copy drafts when helpful.',
          ].join(' '),
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const streamResponse = await withGeminiRetry(() =>
        chat.sendMessageStream({ message })
      );

      for await (const chunk of streamResponse) {
        if (closed) break;
        const c = chunk as GenerateContentResponse;
        const text = c.text ?? '';
        if (text) {
          res.write(`data: ${JSON.stringify({ text })}\n\n`);
        }
      }

      if (!closed) {
        res.write(`data: ${JSON.stringify({ done: true, model: GEMINI_MODEL })}\n\n`);
        res.end();
      }
    } catch (err) {
      if (!closed) {
        const { message: errMsg } = extractUpstreamStatus(err);
        res.write(`data: ${JSON.stringify({ error: errMsg })}\n\n`);
        res.end();
      }
    }
  });

  app.post('/api/ai/optimal-advice', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY_MISSING',
        message:
          'GEMINI_API_KEY is not configured yet. Add your Gemini API key in Settings > Secrets to generate Gemini schedule advice.',
      });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const platform = ALLOWED_PLATFORMS.includes(body.platform as (typeof ALLOWED_PLATFORMS)[number])
      ? (body.platform as string)
      : 'Instagram';
    const timezone = sanitizeText(body.timezone, 64) || 'Asia/Jakarta';
    const bestWindow = sanitizeText(body.bestWindow, 80) || '18:00 - 20:00';
    const bestDay = sanitizeText(body.bestDay, 80) || 'Thursday';
    const langCode = typeof body.language === 'string' && body.language in ALLOWED_LANGUAGES
      ? body.language
      : 'en';
    const outputLanguage = ALLOWED_LANGUAGES[langCode];

    const rawPosts = Array.isArray(body.posts) ? body.posts.slice(0, 10) : [];
    const postLines = rawPosts
      .map((p, idx) => {
        if (!p || typeof p !== 'object') return null;
        const item = p as Record<string, unknown>;
        const title = sanitizeText(item.title, 120);
        const time = sanitizeText(item.time, 16);
        const status = sanitizeText(item.status, 32);
        const category = sanitizeText(item.category, 48);
        if (!title) return null;
        return `${idx + 1}. ${title} (${status || 'Draft'}, ${category || 'PR'}, ${time || 'unscheduled'})`;
      })
      .filter((line): line is string => Boolean(line));

    const prompt = [
      `Provide a concise, data-driven optimal posting strategy for ${platform}.`,
      `Timezone: ${timezone}`,
      `Baseline Peak Window: ${bestWindow} on ${bestDay}`,
      postLines.length > 0
        ? `User's recent ${platform} posts:\n${postLines.join('\n')}`
        : `User has not published on ${platform} yet — recommend an ideal starting cadence.`,
      `Write all fields strictly in ${outputLanguage}.`,
      'Return 3 concrete recommended time slots (24-hour HH:mm time, day of week, and concise PR rationale), an overall headline, strategic rationale, and one immediate nextAction.',
    ].join('\n\n');

    try {
      const response = await withGeminiRetry(() =>
        ai.models.generateContent({
          model: GEMINI_MODEL,
          contents: prompt,
          config: {
            systemInstruction:
              'You are a Social Media Audience Timing Strategist at POSTWISE. Recommend realistic, platform-native posting windows tailored for PR and brand teams.',
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                headline: { type: Type.STRING },
                recommendedSlots: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      day: { type: Type.STRING },
                      time: {
                        type: Type.STRING,
                        description: '24-hour HH:mm format, e.g. 19:00',
                      },
                      reason: { type: Type.STRING },
                    },
                    required: ['day', 'time', 'reason'],
                  },
                },
                rationale: { type: Type.STRING },
                nextAction: { type: Type.STRING },
              },
              required: ['headline', 'recommendedSlots', 'rationale', 'nextAction'],
            },
          },
        })
      );

      const rawJson = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawJson) as Record<string, unknown>;
      res.json({ ...parsed, model: GEMINI_MODEL });
    } catch (err) {
      const { status, message } = extractUpstreamStatus(err);
      res.status(status).json({ error: 'GEMINI_REQUEST_FAILED', message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`POSTWISE server running on http://localhost:${PORT}`);
  });
}

startServer();
