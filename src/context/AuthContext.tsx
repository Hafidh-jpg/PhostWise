import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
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

interface AuthContextValue {
  user: User | null;
  profile: UserProfileDoc | null;
  authReady: boolean;
  authLoadingProvider: AuthProviderType | null;
  authError: string | null;
  authErrorCode: string | null;
  authModalOpen: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  clearAuthError: () => void;
  signInWithProvider: (provider: AuthProviderType) => Promise<boolean>;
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
    default:
      return 'Connected Account';
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileDoc | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoadingProvider, setAuthLoadingProvider] =
    useState<AuthProviderType | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authErrorCode, setAuthErrorCode] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const syncUserProfile = useCallback(
    async (firebaseUser: User, explicitProviderId?: string) => {
      if (!isValidFirebaseUid(firebaseUser.uid)) {
        return null;
      }

      if (!firebaseUser.email || !firebaseUser.emailVerified) {
        const localFallback: UserProfileDoc = {
          uid: firebaseUser.uid,
          displayName: sanitizeString(firebaseUser.displayName, 'User', 120),
          email: sanitizeString(firebaseUser.email, 'user@postwise.app', 254),
          photoURL: sanitizeString(firebaseUser.photoURL, '', 1024),
          providerId: normalizeProviderId(
            explicitProviderId || firebaseUser.providerData[0]?.providerId
          ),
          role: DEFAULT_SETTINGS.role,
          timezone: DEFAULT_SETTINGS.timezone,
          theme: DEFAULT_SETTINGS.theme,
          language: DEFAULT_SETTINGS.language,
        };
        setProfile(localFallback);
        return localFallback;
      }

      const path = `users/${firebaseUser.uid}`;
      const userRef = doc(db, 'users', firebaseUser.uid);

      let existingSnap;
      try {
        existingSnap = await getDoc(userRef);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, path);
      }

      const resolvedProviderId = normalizeProviderId(
        explicitProviderId || firebaseUser.providerData[0]?.providerId
      );
      const safeEmail = sanitizeString(firebaseUser.email, 'user@postwise.app', 254);
      const safeName = sanitizeString(
        firebaseUser.displayName || safeEmail.split('@')[0],
        'User',
        120
      );
      const rawPhoto = firebaseUser.photoURL ?? '';
      const safePhoto = rawPhoto.length <= 1024 ? rawPhoto : '';

      if (!existingSnap.exists()) {
        const newProfile: UserProfileDoc = {
          uid: firebaseUser.uid,
          displayName: safeName,
          email: safeEmail,
          photoURL: safePhoto,
          providerId: resolvedProviderId,
          role: sanitizeString(DEFAULT_SETTINGS.role, 'Social Media & PR Lead', 80),
          timezone: sanitizeString(DEFAULT_SETTINGS.timezone, 'Asia/Jakarta', 80),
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

        setProfile(newProfile);
        return newProfile;
      }

      const prevData = existingSnap.data() as Partial<UserProfileDoc>;
      const updatedProfile: UserProfileDoc = {
        uid: firebaseUser.uid,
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

      setProfile(updatedProfile);
      return updatedProfile;
    },
    []
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        try {
          await syncUserProfile(firebaseUser);
        } catch (err) {
          console.error('Profile sync warning:', err);
        }
      } else {
        setProfile(null);
      }
      setAuthReady(true);
    });

    return () => unsubscribe();
  }, [syncUserProfile]);

  const openAuthModal = useCallback(() => {
    setAuthError(null);
    setAuthErrorCode(null);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    if (!authLoadingProvider) {
      setAuthModalOpen(false);
    }
  }, [authLoadingProvider]);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
    setAuthErrorCode(null);
  }, []);

  const signInWithProvider = useCallback(
    async (providerType: AuthProviderType): Promise<boolean> => {
      setAuthLoadingProvider(providerType);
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

        try {
          await syncUserProfile(credential.user, providerIdMap[providerType]);
        } catch (firestoreErr) {
          console.error('Firestore profile sync failed:', firestoreErr);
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
      }
    },
    [syncUserProfile]
  );

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    setProfile(null);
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
      if (!user || !isValidFirebaseUid(user.uid)) return;
      if (!user.email || !user.emailVerified) return;

      const current: UserProfileDoc = profile ?? {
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
        setProfile(nextProfile);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [profile, user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        authLoadingProvider,
        authError,
        authErrorCode,
        authModalOpen,
        openAuthModal,
        closeAuthModal,
        clearAuthError,
        signInWithProvider,
        signOutUser,
        syncProfilePatch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
