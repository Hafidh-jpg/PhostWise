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

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req, res) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    const aiConfigured = Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');
    res.json({ ok: true, model: GEMINI_MODEL, aiConfigured });
  });

  // POST /api/ai/content-assistant — Generate structured PR & social content ideas via Gemini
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

  // POST /api/ai/chat — Multi-turn streaming PR & Content Strategist chat via SSE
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

  // POST /api/ai/optimal-advice — Generate platform-specific Gemini posting schedule advice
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
