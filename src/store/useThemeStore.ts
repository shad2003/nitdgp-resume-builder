import { create } from 'zustand';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';

export type ThemeMode = 'dark' | 'light';

const STORAGE_KEY = 'nitdgp-theme';

function detectInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'dark';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
    if (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: light)').matches
    ) {
      return 'light';
    }
  } catch {
    // Ignore storage/media query restrictions
  }
  return 'dark';
}

function applyThemeToDom(theme: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('dark', theme === 'dark');
  root.classList.toggle('light', theme === 'light');
  root.setAttribute('data-theme', theme);
}

interface ThemeStore {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode, syncUid?: string | null) => void;
  toggleTheme: (syncUid?: string | null) => void;
  syncFromFirestore: (uid: string) => Promise<void>;
}

const initialTheme = detectInitialTheme();
applyThemeToDom(initialTheme);

export const useThemeStore = create<ThemeStore>((set, get) => ({
  theme: initialTheme,

  setTheme: (theme, syncUid) => {
    applyThemeToDom(theme);
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Ignore storage quota / privacy mode errors
    }
    set({ theme });

    if (syncUid) {
      void setDoc(
        doc(db, 'users', syncUid),
        {
          preferences: { theme },
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      ).catch(() => {
        // Non-blocking: localStorage keeps preference immediately even offline
      });
    }
  },

  toggleTheme: (syncUid) => {
    const next: ThemeMode = get().theme === 'dark' ? 'light' : 'dark';
    get().setTheme(next, syncUid);
  },

  syncFromFirestore: async (uid) => {
    try {
      const snap = await getDoc(doc(db, 'users', uid));
      if (!snap.exists()) return;
      const remoteTheme = snap.data()?.preferences?.theme;
      if (
        (remoteTheme === 'light' || remoteTheme === 'dark') &&
        remoteTheme !== get().theme
      ) {
        applyThemeToDom(remoteTheme);
        try {
          window.localStorage.setItem(STORAGE_KEY, remoteTheme);
        } catch {
          // Ignore storage errors
        }
        set({ theme: remoteTheme });
      }
    } catch {
      // Non-blocking: keep localStorage/system preference on read failure
    }
  },
}));
