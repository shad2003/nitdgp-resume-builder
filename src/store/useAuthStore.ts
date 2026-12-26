import { create } from 'zustand';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import { FirebaseError } from 'firebase/app';
import { auth, googleProvider } from '../lib/firebase';
import { upsertUserProfile } from '../services/resumeCloud';
import { useResumeStore } from './useResumeStore';
import { useThemeStore } from './useThemeStore';

function formatAuthError(err: unknown): string {
  if (err instanceof FirebaseError) {
    switch (err.code) {
      case 'auth/popup-closed-by-user':
        return 'Sign-in was cancelled before completing. Click "Continue with Google" to try again.';
      case 'auth/cancelled-popup-request':
        return 'Another Google sign-in window is already open.';
      case 'auth/popup-blocked':
        return 'Your browser blocked the Google sign-in popup. Please allow popups for this site and try again.';
      case 'auth/unauthorized-domain':
        return 'This domain is not authorized in Firebase Auth settings. Add it under Authentication → Settings → Authorized domains.';
      case 'auth/too-many-requests':
        return 'Too many sign-in attempts. Please wait a moment and try again.';
      case 'auth/network-request-failed':
        return 'Network error. Please check your internet connection and try again.';
      default:
        return err.message.replace(/^Firebase:\s*/i, '');
    }
  }
  return err instanceof Error
    ? err.message
    : 'Google sign-in failed. Please try again.';
}

/** Returns true only when an authenticated Firebase user has a verified email address. */
export function isVerifiedUser(user: User | null): user is User {
  return Boolean(user && user.emailVerified);
}

interface AuthStore {
  user: User | null;
  isAdmin: boolean;
  loading: boolean;
  error: string | null;
  initialized: boolean;

  initAuthListener: () => void;
  refreshAuthClaims: () => Promise<boolean>;
  clearMessages: () => void;
  signInWithGoogle: () => Promise<boolean>;
  logout: () => Promise<void>;
}

async function resolveAdminClaim(
  user: User,
  forceRefresh = false
): Promise<boolean> {
  if (!user.emailVerified) return false;
  try {
    const tokenResult = await user.getIdTokenResult(forceRefresh);
    return Boolean(tokenResult.claims.admin);
  } catch {
    return false;
  }
}

let unsubscribeAuth: (() => void) | null = null;
let previousAuthUid: string | null = null;

export const useAuthStore = create<AuthStore>((set, get) => ({
  user: null,
  isAdmin: false,
  loading: true,
  error: null,
  initialized: false,

  initAuthListener: () => {
    if (unsubscribeAuth) return;
    unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      const hadUser = previousAuthUid !== null;
      previousAuthUid = user ? user.uid : null;

      if (!user) {
        set({ user: null, isAdmin: false, loading: false, initialized: true });
        if (hadUser) {
          // User signed out (or session revoked): wipe active cloud resume state from memory & LocalStorage
          useResumeStore.getState().clearCloudSession();
        }
        return;
      }

      const isAdmin = await resolveAdminClaim(user, false);
      // Guard against race if user signed out while token claims were resolving
      if (auth.currentUser?.uid !== user.uid) return;
      set({ user, isAdmin, loading: false, initialized: true });

      if (user.emailVerified) {
        void upsertUserProfile({
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          photoURL: user.photoURL,
          provider: 'google',
        }).catch(() => {
          // Non-blocking while offline; retries on next online sign-in
        });
        void useThemeStore.getState().syncFromFirestore(user.uid);
      }
    });
  },

  refreshAuthClaims: async () => {
    const currentUser = get().user ?? auth.currentUser;
    if (!currentUser || !currentUser.emailVerified) {
      set({ isAdmin: false });
      return false;
    }
    const isAdmin = await resolveAdminClaim(currentUser, true);
    if (auth.currentUser?.uid === currentUser.uid) {
      set({ isAdmin });
    }
    return isAdmin;
  },

  clearMessages: () => set({ error: null }),

  signInWithGoogle: async () => {
    set({ error: null });
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (!cred.user.emailVerified) {
        set({
          user: cred.user,
          isAdmin: false,
          loading: false,
          initialized: true,
          error:
            'Your Google account email is not verified. Please verify it before accessing cloud sync.',
        });
        return false;
      }

      const isAdmin = await resolveAdminClaim(cred.user, false);
      set({ user: cred.user, isAdmin, loading: false, initialized: true });

      await upsertUserProfile({
        uid: cred.user.uid,
        email: cred.user.email,
        displayName: cred.user.displayName,
        photoURL: cred.user.photoURL,
        provider: 'google',
      }).catch(() => {});

      void useThemeStore.getState().syncFromFirestore(cred.user.uid);
      return true;
    } catch (err) {
      set({ error: formatAuthError(err) });
      return false;
    }
  },

  logout: async () => {
    set({ error: null, isAdmin: false });
    // Clear active cloud state BEFORE signOut completes so pending debounced writes abort immediately
    useResumeStore.getState().clearCloudSession();
    previousAuthUid = null;
    await signOut(auth);
    set({ user: null, isAdmin: false });
  },
}));
