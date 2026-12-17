import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  auth,
  createAppleProvider,
  createGoogleProvider,
  createMicrosoftProvider,
  db,
  handleFirestoreError,
  isValidFirebaseUid,
  normalizeLanguage,
  normalizeProviderId,
  OperationType,
  sanitizeString,
  type AuthProviderType,
  type UserProfileDoc,
} from '../firebase';
import { DEFAULT_AVATAR_URL, DEFAULT_SETTINGS } from '../data/seedData';
import type { TranslationDict } from '../i18n/translations';
import {
  bridgeFirebaseToken,
  CloudClientError,
  fetchAuthMe,
  loginWorkspaceAccount,
  logoutCloudSession,
  patchWorkspaceProfile,
  registerWorkspaceAccount,
  type WorkspaceAccountUser,
} from '../utils/cloudClient';
import type { AppLanguage } from '../types';

export interface AppAuthUser {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  emailVerified: boolean;
  providerId: string;
  providerData: Array<{ providerId: string }>;
  authType: 'firebase' | 'workspace';
}

export type AuthActionLoading = AuthProviderType | 'login' | 'register' | null;

interface AuthContextValue {
  user: AppAuthUser | null;
  profile: UserProfileDoc | null;
  authReady: boolean;
  cloudServerAvailable: boolean;
  authLoadingProvider: AuthProviderType | null;
  authLoadingAction: AuthActionLoading;
  authError: string | null;
  authErrorCode: string | null;
  authModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  clearAuthError: () => void;
  signInWithProvider: (provider: AuthProviderType) => Promise<boolean>;
  registerWithEmail: (input: {
    email: string;
    password: string;
    displayName?: string;
    role?: string;
    timezone?: string;
    theme?: 'light' | 'dark';
    language?: AppLanguage;
  }) => Promise<boolean>;
  loginWithEmail: (input: {
    email: string;
    password: string;
  }) => Promise<boolean>;
  signOutUser: () => Promise<void>;
  syncProfilePatch: (
    patch: Partial<
      Pick<
        UserProfileDoc,
        'displayName' | 'role' | 'timezone' | 'theme' | 'language' | 'photoURL'
      >
    >
  ) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function getLocalizedAuthError(
  code: string | null,
  fallback: string | null,
  tAuth: TranslationDict['auth']
): string | null {
  if (!code && !fallback) return null;
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return tAuth.errPopupClosed;
    case 'auth/popup-blocked':
      return tAuth.errPopupBlocked;
    case 'auth/operation-not-allowed':
      return tAuth.errNotAllowed;
    case 'auth/account-exists-with-different-credential':
      return tAuth.errDiffCred;
    case 'auth/unauthorized-domain':
      return tAuth.errUnauthorized;
    case 'auth/network-request-failed':
      return tAuth.errNetwork;
    case 'auth/invalid-email':
    case 'INVALID_EMAIL':
      return tAuth.errInvalidEmail;
    case 'auth/weak-password':
    case 'INVALID_PASSWORD':
      return tAuth.errWeakPassword;
    case 'INVALID_CREDENTIALS':
      return tAuth.errWrongPassword;
    case 'EMAIL_EXISTS':
      return tAuth.errEmailExists;
    case 'CLOUD_SERVER_UNAVAILABLE':
      return tAuth.cloudServerUnavailable;
    default:
      return fallback ? tAuth.errDefault : null;
  }
}

export function getProviderDisplayName(providerId?: string | null): string {
  switch (providerId) {
    case 'google.com':
      return 'Google';
    case 'microsoft.com':
      return 'Microsoft';
    case 'apple.com':
      return 'Apple';
    case 'password':
      return 'POSTWISE Workspace';
    default:
      return 'Connected Account';
  }
}

function toFirebaseAppUser(
  firebaseUser: User,
  explicitProviderId?: string
): AppAuthUser {
  const providerId = normalizeProviderId(
    explicitProviderId || firebaseUser.providerData[0]?.providerId
  );
  return {
    uid: firebaseUser.uid,
    displayName: firebaseUser.displayName,
    email: firebaseUser.email,
    photoURL: firebaseUser.photoURL,
    emailVerified: firebaseUser.emailVerified,
    providerId,
    providerData:
      firebaseUser.providerData.length > 0
        ? firebaseUser.providerData.map((p) => ({ providerId: p.providerId }))
        : [{ providerId }],
    authType: 'firebase',
  };
}

function toWorkspaceAppUser(account: WorkspaceAccountUser): AppAuthUser {
  return {
    uid: account.uid,
    displayName: account.displayName,
    email: account.email,
    photoURL: account.photoURL || DEFAULT_AVATAR_URL,
    emailVerified: true,
    providerId: 'password',
    providerData: [{ providerId: 'password' }],
    authType: 'workspace',
  };
}

function toWorkspaceProfileDoc(account: WorkspaceAccountUser): UserProfileDoc {
  return {
    uid: account.uid,
    displayName: sanitizeString(account.displayName, 'User', 120),
    email: sanitizeString(account.email, 'user@postwise.app', 254),
    photoURL: sanitizeString(account.photoURL, DEFAULT_AVATAR_URL, 1024),
    providerId: 'password',
    role: sanitizeString(account.role, DEFAULT_SETTINGS.role, 80),
    timezone: sanitizeString(account.timezone, DEFAULT_SETTINGS.timezone, 80),
    theme: account.theme === 'dark' ? 'dark' : 'light',
    language: normalizeLanguage(account.language),
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<AppAuthUser | null>(null);
  const [firebaseProfile, setFirebaseProfile] =
    useState<UserProfileDoc | null>(null);
  const [workspaceUser, setWorkspaceUser] = useState<AppAuthUser | null>(null);
  const [workspaceProfile, setWorkspaceProfile] =
    useState<UserProfileDoc | null>(null);

  const [fbReady, setFbReady] = useState(false);
  const [cloudReady, setCloudReady] = useState(false);
  const [cloudServerAvailable, setCloudServerAvailable] = useState(false);

  const [authLoadingProvider, setAuthLoadingProvider] =
    useState<AuthProviderType | null>(null);
  const [authLoadingAction, setAuthLoadingAction] =
    useState<AuthActionLoading>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authErrorCode, setAuthErrorCode] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const syncUserProfile = useCallback(
    async (rawUser: User, explicitProviderId?: string) => {
      if (!isValidFirebaseUid(rawUser.uid)) {
        return null;
      }

      if (!rawUser.email || !rawUser.emailVerified) {
        const localFallback: UserProfileDoc = {
          uid: rawUser.uid,
          displayName: sanitizeString(rawUser.displayName, 'User', 120),
          email: sanitizeString(rawUser.email, 'user@postwise.app', 254),
          photoURL: sanitizeString(rawUser.photoURL, '', 1024),
          providerId: normalizeProviderId(
            explicitProviderId || rawUser.providerData[0]?.providerId
          ),
          role: DEFAULT_SETTINGS.role,
          timezone: DEFAULT_SETTINGS.timezone,
          theme: DEFAULT_SETTINGS.theme,
          language: DEFAULT_SETTINGS.language,
        };
        setFirebaseProfile(localFallback);
        return localFallback;
      }

      const path = `users/${rawUser.uid}`;
      const userRef = doc(db, 'users', rawUser.uid);

      let existingSnap;
      try {
        existingSnap = await getDoc(userRef);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, path);
      }

      const resolvedProviderId = normalizeProviderId(
        explicitProviderId || rawUser.providerData[0]?.providerId
      );
      const safeEmail = sanitizeString(rawUser.email, 'user@postwise.app', 254);
      const safeName = sanitizeString(
        rawUser.displayName || safeEmail.split('@')[0],
        'User',
        120
      );
      const rawPhoto = rawUser.photoURL ?? '';
      const safePhoto = rawPhoto.length <= 1024 ? rawPhoto : '';

      if (!existingSnap.exists()) {
        const newProfile: UserProfileDoc = {
          uid: rawUser.uid,
          displayName: safeName,
          email: safeEmail,
          photoURL: safePhoto,
          providerId: resolvedProviderId,
          role: sanitizeString(
            DEFAULT_SETTINGS.role,
            'Social Media & PR Lead',
            80
          ),
          timezone: sanitizeString(
            DEFAULT_SETTINGS.timezone,
            'Asia/Jakarta',
            80
          ),
          theme: DEFAULT_SETTINGS.theme,
          language: DEFAULT_SETTINGS.language,
        };

        try {
          await setDoc(userRef, {
            ...newProfile,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }

        setFirebaseProfile(newProfile);
        return newProfile;
      }

      const prevData = existingSnap.data() as Partial<UserProfileDoc>;
      const updatedProfile: UserProfileDoc = {
        uid: rawUser.uid,
        displayName: sanitizeString(
          prevData.displayName || safeName,
          'User',
          120
        ),
        email: safeEmail,
        photoURL: sanitizeString(
          safePhoto || prevData.photoURL || DEFAULT_AVATAR_URL,
          '',
          1024
        ),
        providerId: resolvedProviderId,
        role: sanitizeString(prevData.role, DEFAULT_SETTINGS.role, 80),
        timezone: sanitizeString(
          prevData.timezone,
          DEFAULT_SETTINGS.timezone,
          80
        ),
        theme:
          prevData.theme === 'light' || prevData.theme === 'dark'
            ? prevData.theme
            : DEFAULT_SETTINGS.theme,
        language: normalizeLanguage(prevData.language),
      };

      const needsUpdate =
        prevData.displayName !== updatedProfile.displayName ||
        prevData.email !== updatedProfile.email ||
        prevData.photoURL !== updatedProfile.photoURL ||
        prevData.providerId !== updatedProfile.providerId ||
        prevData.role !== updatedProfile.role ||
        prevData.timezone !== updatedProfile.timezone ||
        prevData.theme !== updatedProfile.theme ||
        prevData.language !== updatedProfile.language;

      if (needsUpdate) {
        try {
          await updateDoc(userRef, {
            displayName: updatedProfile.displayName,
            email: updatedProfile.email,
            photoURL: updatedProfile.photoURL,
            providerId: updatedProfile.providerId,
            role: updatedProfile.role,
            timezone: updatedProfile.timezone,
            theme: updatedProfile.theme,
            language: updatedProfile.language,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }

      setFirebaseProfile(updatedProfile);
      return updatedProfile;
    },
    []
  );

  useEffect(() => {
    let active = true;

    void fetchAuthMe().then((me) => {
      if (!active) return;
      setCloudServerAvailable(me.cloudAvailable);
      if (me.user && me.user.authType === 'workspace') {
        setWorkspaceUser(toWorkspaceAppUser(me.user));
        setWorkspaceProfile(toWorkspaceProfileDoc(me.user));
      } else {
        setWorkspaceUser(null);
        setWorkspaceProfile(null);
      }
      setCloudReady(true);
    });

    const unsubscribe = onAuthStateChanged(auth, async (rawUser) => {
      if (!active) return;
      if (rawUser) {
        setFirebaseUser(toFirebaseAppUser(rawUser));
        setWorkspaceUser(null);
        setWorkspaceProfile(null);
        try {
          await syncUserProfile(rawUser);
        } catch (err) {
          console.error('Profile sync warning:', err);
        }
        try {
          const token = await rawUser.getIdToken();
          await bridgeFirebaseToken(token);
        } catch {
          // Best-effort bridge for Cloud Drive endpoints
        }
      } else {
        setFirebaseUser(null);
        setFirebaseProfile(null);
      }
      if (active) {
        setFbReady(true);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [syncUserProfile]);

  const user = firebaseUser ?? workspaceUser;
  const profile = firebaseUser ? firebaseProfile : workspaceProfile;
  const authReady = fbReady && cloudReady;

  const openAuthModal = useCallback(() => {
    setAuthError(null);
    setAuthErrorCode(null);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    if (!authLoadingAction) {
      setAuthModalOpen(false);
    }
  }, [authLoadingAction]);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
    setAuthErrorCode(null);
  }, []);

  const signInWithProvider = useCallback(
    async (providerType: AuthProviderType): Promise<boolean> => {
      setAuthLoadingProvider(providerType);
      setAuthLoadingAction(providerType);
      setAuthError(null);
      setAuthErrorCode(null);

      try {
        const provider =
          providerType === 'google'
            ? createGoogleProvider()
            : providerType === 'microsoft'
              ? createMicrosoftProvider()
              : createAppleProvider();

        const credential = await signInWithPopup(auth, provider);
        const providerIdMap: Record<AuthProviderType, string> = {
          google: 'google.com',
          microsoft: 'microsoft.com',
          apple: 'apple.com',
        };

        setWorkspaceUser(null);
        setWorkspaceProfile(null);
        setFirebaseUser(
          toFirebaseAppUser(credential.user, providerIdMap[providerType])
        );

        try {
          await syncUserProfile(credential.user, providerIdMap[providerType]);
        } catch (firestoreErr) {
          console.error('Firestore profile sync failed:', firestoreErr);
        }

        try {
          const idToken = await credential.user.getIdToken();
          await bridgeFirebaseToken(idToken);
        } catch {
          // Best-effort bridge
        }

        setAuthModalOpen(false);
        return true;
      } catch (err: unknown) {
        const code =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code?: unknown }).code)
            : 'auth/unknown';
        setAuthErrorCode(code);
        setAuthError(code);
        return false;
      } finally {
        setAuthLoadingProvider(null);
        setAuthLoadingAction(null);
      }
    },
    [syncUserProfile]
  );

  const registerWithEmail = useCallback(
    async (input: {
      email: string;
      password: string;
      displayName?: string;
      role?: string;
      timezone?: string;
      theme?: 'light' | 'dark';
      language?: AppLanguage;
    }): Promise<boolean> => {
      setAuthLoadingAction('register');
      setAuthError(null);
      setAuthErrorCode(null);

      try {
        const account = await registerWorkspaceAccount(input);
        setCloudServerAvailable(true);
        if (auth.currentUser) {
          await signOut(auth).catch(() => undefined);
        }
        setFirebaseUser(null);
        setFirebaseProfile(null);
        setWorkspaceUser(toWorkspaceAppUser(account));
        setWorkspaceProfile(toWorkspaceProfileDoc(account));
        setAuthModalOpen(false);
        return true;
      } catch (err: unknown) {
        if (err instanceof CloudClientError) {
          if (err.code === 'CLOUD_SERVER_UNAVAILABLE') {
            setCloudServerAvailable(false);
          }
          setAuthErrorCode(err.code);
          setAuthError(err.message);
        } else {
          setAuthErrorCode('auth/unknown');
          setAuthError('Registration failed');
        }
        return false;
      } finally {
        setAuthLoadingAction(null);
      }
    },
    []
  );

  const loginWithEmail = useCallback(
    async (input: { email: string; password: string }): Promise<boolean> => {
      setAuthLoadingAction('login');
      setAuthError(null);
      setAuthErrorCode(null);

      try {
        const account = await loginWorkspaceAccount(input);
        setCloudServerAvailable(true);
        if (auth.currentUser) {
          await signOut(auth).catch(() => undefined);
        }
        setFirebaseUser(null);
        setFirebaseProfile(null);
        setWorkspaceUser(toWorkspaceAppUser(account));
        setWorkspaceProfile(toWorkspaceProfileDoc(account));
        setAuthModalOpen(false);
        return true;
      } catch (err: unknown) {
        if (err instanceof CloudClientError) {
          if (err.code === 'CLOUD_SERVER_UNAVAILABLE') {
            setCloudServerAvailable(false);
          }
          setAuthErrorCode(err.code);
          setAuthError(err.message);
        } else {
          setAuthErrorCode('auth/unknown');
          setAuthError('Sign-in failed');
        }
        return false;
      } finally {
        setAuthLoadingAction(null);
      }
    },
    []
  );

  const signOutUser = useCallback(async () => {
    await Promise.allSettled([signOut(auth), logoutCloudSession()]);
    setFirebaseUser(null);
    setFirebaseProfile(null);
    setWorkspaceUser(null);
    setWorkspaceProfile(null);
    setAuthError(null);
    setAuthErrorCode(null);
  }, []);

  const syncProfilePatch = useCallback(
    async (
      patch: Partial<
        Pick<
          UserProfileDoc,
          'displayName' | 'role' | 'timezone' | 'theme' | 'language' | 'photoURL'
        >
      >
    ) => {
      if (!user) return;

      if (user.authType === 'workspace') {
        const updated = await patchWorkspaceProfile(patch);
        setWorkspaceUser(toWorkspaceAppUser(updated));
        setWorkspaceProfile(toWorkspaceProfileDoc(updated));
        return;
      }

      if (!isValidFirebaseUid(user.uid)) return;
      if (!user.email || !user.emailVerified) return;

      const current: UserProfileDoc = firebaseProfile ?? {
        uid: user.uid,
        displayName: sanitizeString(user.displayName, 'User', 120),
        email: sanitizeString(user.email, 'user@postwise.app', 254),
        photoURL: sanitizeString(user.photoURL, '', 1024),
        providerId: normalizeProviderId(user.providerData[0]?.providerId),
        role: DEFAULT_SETTINGS.role,
        timezone: DEFAULT_SETTINGS.timezone,
        theme: DEFAULT_SETTINGS.theme,
        language: DEFAULT_SETTINGS.language,
      };

      const nextPhotoRaw = patch.photoURL ?? current.photoURL;
      const safePhoto =
        nextPhotoRaw.length <= 1024 ? nextPhotoRaw : current.photoURL;

      const nextProfile: UserProfileDoc = {
        ...current,
        displayName: sanitizeString(
          patch.displayName ?? current.displayName,
          'User',
          120
        ),
        role: sanitizeString(patch.role ?? current.role, DEFAULT_SETTINGS.role, 80),
        timezone: sanitizeString(
          patch.timezone ?? current.timezone,
          DEFAULT_SETTINGS.timezone,
          80
        ),
        theme:
          patch.theme === 'light' || patch.theme === 'dark'
            ? patch.theme
            : current.theme,
        language: normalizeLanguage(patch.language ?? current.language),
        photoURL: safePhoto,
      };

      const path = `users/${user.uid}`;
      const userRef = doc(db, 'users', user.uid);
      try {
        await updateDoc(userRef, {
          displayName: nextProfile.displayName,
          email: nextProfile.email,
          photoURL: nextProfile.photoURL,
          providerId: nextProfile.providerId,
          role: nextProfile.role,
          timezone: nextProfile.timezone,
          theme: nextProfile.theme,
          language: nextProfile.language,
          updatedAt: serverTimestamp(),
        });
        setFirebaseProfile(nextProfile);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [firebaseProfile, user]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      authReady,
      cloudServerAvailable,
      authLoadingProvider,
      authLoadingAction,
      authError,
      authErrorCode,
      authModalOpen,
      openAuthModal,
      closeAuthModal,
      clearAuthError,
      signInWithProvider,
      registerWithEmail,
      loginWithEmail,
      signOutUser,
      syncProfilePatch,
    }),
    [
      authError,
      authErrorCode,
      authLoadingAction,
      authLoadingProvider,
      authModalOpen,
      authReady,
      clearAuthError,
      closeAuthModal,
      cloudServerAvailable,
      loginWithEmail,
      openAuthModal,
      profile,
      registerWithEmail,
      signInWithProvider,
      signOutUser,
      syncProfilePatch,
      user,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
