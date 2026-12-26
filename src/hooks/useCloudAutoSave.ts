import { useCallback, useEffect, useRef } from 'react';
import { isVerifiedUser, useAuthStore } from '../store/useAuthStore';
import { useResumeStore } from '../store/useResumeStore';
import {
  extractResumeDocument,
  saveCloudResume,
} from '../services/resumeCloud';

const DEBOUNCE_MS = 1500;

/**
 * Debounced Cloud Auto-Save (~1.5s after edits) when signed in and editing a cloud resume.
 * Keeps Zustand + LocalStorage active as instant offline/slow-Wi-Fi fallback.
 */
export function useCloudAutoSave() {
  const user = useAuthStore((s) => s.user);
  const activeResumeId = useResumeStore((s) => s.activeResumeId);
  const activeResumeTitle = useResumeStore((s) => s.activeResumeTitle);
  const profile = useResumeStore((s) => s.profile);
  const education = useResumeStore((s) => s.education);
  const sections = useResumeStore((s) => s.sections);
  const settings = useResumeStore((s) => s.settings);
  const totalPages = useResumeStore((s) => s.totalPages);
  const drawerWidth = useResumeStore((s) => s.drawerWidth);
  const inlineRuns = useResumeStore((s) => s.inlineRuns);
  const setSyncMeta = useResumeStore((s) => s.setSyncMeta);

  const timerRef = useRef<number | null>(null);
  const lastSyncedSnapshotRef = useRef<string>('');
  const mountedResumeRef = useRef<string | null>(null);

  const serializedSnapshot = JSON.stringify({
    title: activeResumeTitle,
    profile,
    education,
    sections,
    settings,
    totalPages,
    drawerWidth,
    inlineRuns,
  });

  const performSave = useCallback(async () => {
    const liveUser = useAuthStore.getState().user;
    const liveState = useResumeStore.getState();
    if (
      !isVerifiedUser(user) ||
      !activeResumeId ||
      !isVerifiedUser(liveUser) ||
      liveUser.uid !== user.uid ||
      liveState.activeResumeId !== activeResumeId
    ) {
      return;
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setSyncMeta({ syncStatus: 'offline' });
      return;
    }

    const docData = extractResumeDocument(liveState);
    setSyncMeta({ syncStatus: 'saving' });

    try {
      await saveCloudResume(
        user.uid,
        activeResumeId,
        docData,
        liveState.activeResumeTitle
      );
      const afterUser = useAuthStore.getState().user;
      const afterState = useResumeStore.getState();
      if (
        !afterUser ||
        afterUser.uid !== user.uid ||
        afterState.activeResumeId !== activeResumeId
      ) {
        return;
      }
      lastSyncedSnapshotRef.current = JSON.stringify({
        title: afterState.activeResumeTitle,
        profile: afterState.profile,
        education: afterState.education,
        sections: afterState.sections,
        settings: afterState.settings,
        totalPages: afterState.totalPages,
        drawerWidth: afterState.drawerWidth,
        inlineRuns: afterState.inlineRuns,
      });
      setSyncMeta({ syncStatus: 'saved', lastSavedAt: Date.now() });
    } catch {
      const afterUser = useAuthStore.getState().user;
      const afterState = useResumeStore.getState();
      if (
        !afterUser ||
        afterUser.uid !== user.uid ||
        afterState.activeResumeId !== activeResumeId
      ) {
        return;
      }
      setSyncMeta({
        syncStatus:
          typeof navigator !== 'undefined' && !navigator.onLine
            ? 'offline'
            : 'error',
      });
    }
  }, [user, activeResumeId, setSyncMeta]);

  // Reset baseline when switching active resume so loading doesn't trigger an immediate redundant write
  useEffect(() => {
    if (activeResumeId !== mountedResumeRef.current) {
      mountedResumeRef.current = activeResumeId;
      lastSyncedSnapshotRef.current = serializedSnapshot;
      if (activeResumeId && user) {
        setSyncMeta({
          syncStatus:
            typeof navigator !== 'undefined' && !navigator.onLine
              ? 'offline'
              : 'saved',
        });
      }
    }
  }, [activeResumeId, user, serializedSnapshot, setSyncMeta]);

  // Online / offline status listeners
  useEffect(() => {
    const onOffline = () => setSyncMeta({ syncStatus: 'offline' });
    const onOnline = () => {
      if (user && activeResumeId) {
        void performSave();
      }
    };
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, [user, activeResumeId, performSave, setSyncMeta]);

  // Debounced auto-save after edits (~1.5s)
  useEffect(() => {
    if (!isVerifiedUser(user) || !activeResumeId) {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      return;
    }
    if (serializedSnapshot === lastSyncedSnapshotRef.current) return;

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setSyncMeta({ syncStatus: 'offline' });
      return;
    }

    setSyncMeta({ syncStatus: 'saving' });

    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }

    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      void performSave();
    }, DEBOUNCE_MS);

    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [serializedSnapshot, user, activeResumeId, performSave, setSyncMeta]);

  return { retrySave: performSave };
}
