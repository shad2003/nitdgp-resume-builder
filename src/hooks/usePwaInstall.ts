import { useCallback, useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt: () => Promise<void>;
}

declare global {
  interface Navigator {
    standalone?: boolean;
  }
}

// Module-level store so `beforeinstallprompt` is never lost across client-side route transitions
let deferredPromptRef: BeforeInstallPromptEvent | null = null;
const promptListeners = new Set<() => void>();

let globalInstalled =
  typeof window !== 'undefined' &&
  (window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true);

function notifyListeners() {
  promptListeners.forEach((cb) => cb());
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPromptRef = e as BeforeInstallPromptEvent;
    notifyListeners();
  });

  window.addEventListener('appinstalled', () => {
    deferredPromptRef = null;
    globalInstalled = true;
    notifyListeners();
  });

  if (typeof window.matchMedia === 'function') {
    const mq = window.matchMedia('(display-mode: standalone)');
    const onModeChange = (ev: MediaQueryListEvent) => {
      if (ev.matches) {
        deferredPromptRef = null;
        globalInstalled = true;
        notifyListeners();
      }
    };
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onModeChange);
    }
  }
}

function detectIosSafari(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return false;
  }
  const ua = navigator.userAgent || '';
  const isIos =
    /iPad|iPhone|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!isIos) return false;
  const isOtherIosBrowser = /CriOS|FxiOS|EdgiOS|OPiOS|DuckDuckGo/i.test(ua);
  const isSafari = /Safari/i.test(ua) && !isOtherIosBrowser;
  return isSafari;
}

export function usePwaInstall() {
  const [canInstallPrompt, setCanInstallPrompt] = useState<boolean>(
    () => deferredPromptRef !== null && !globalInstalled
  );
  const [isInstalled, setIsInstalled] = useState<boolean>(() => globalInstalled);
  const [isIosSafari] = useState<boolean>(() => detectIosSafari());
  const [guideOpen, setGuideOpen] = useState(false);

  useEffect(() => {
    const sync = () => {
      setIsInstalled(globalInstalled);
      setCanInstallPrompt(deferredPromptRef !== null && !globalInstalled);
      if (globalInstalled) {
        setGuideOpen(false);
      }
    };
    promptListeners.add(sync);
    sync();
    return () => {
      promptListeners.delete(sync);
    };
  }, []);

  const triggerInstall = useCallback(async (): Promise<
    'accepted' | 'dismissed' | 'guide'
  > => {
    if (globalInstalled) return 'accepted';

    if (deferredPromptRef) {
      const promptEvent = deferredPromptRef;
      deferredPromptRef = null;
      notifyListeners();
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice.outcome === 'accepted') {
          globalInstalled = true;
          notifyListeners();
          return 'accepted';
        }
        return 'dismissed';
      } catch {
        setGuideOpen(true);
        return 'guide';
      }
    }

    // iOS Safari (or browsers without a deferred prompt yet): show concise manual guide
    setGuideOpen(true);
    return 'guide';
  }, []);

  const closeGuide = useCallback(() => setGuideOpen(false), []);

  return {
    canInstallPrompt,
    isInstalled,
    isIosSafari,
    guideOpen,
    triggerInstall,
    closeGuide,
  };
}
