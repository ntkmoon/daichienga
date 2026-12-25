import { useCallback, useEffect, useState } from 'react';

interface DocumentWithWebkit extends Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
  webkitFullscreenEnabled?: boolean;
}

interface HTMLElementWithWebkit extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

function detectInitialTouch(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia?.('(pointer: coarse)').matches) return true;
  if (window.matchMedia?.('(any-pointer: coarse)').matches && !window.matchMedia?.('(pointer: fine)').matches) {
    return true;
  }
  return false;
}

function detectPortrait(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerHeight > window.innerWidth;
}

function getFullscreenElement(): Element | null {
  if (typeof document === 'undefined') return null;
  const doc = document as DocumentWithWebkit;
  return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

function detectCanFullscreen(): boolean {
  if (typeof document === 'undefined') return false;
  const doc = document as DocumentWithWebkit;
  const el = document.documentElement as HTMLElementWithWebkit;
  const enabled = Boolean(doc.fullscreenEnabled ?? doc.webkitFullscreenEnabled);
  const hasFn = typeof el.requestFullscreen === 'function' || typeof el.webkitRequestFullscreen === 'function';
  return enabled && hasFn;
}

export function isTouchLikeDevice(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia?.('(pointer: coarse)').matches) return true;
  if (
    window.matchMedia?.('(any-pointer: coarse)').matches &&
    !window.matchMedia?.('(pointer: fine)').matches
  ) {
    return true;
  }
  return false;
}

export function requestAppFullscreen(): void {
  if (typeof document === 'undefined' || getFullscreenElement()) return;
  if (!detectCanFullscreen()) return;
  const root = document.documentElement as HTMLElementWithWebkit;
  try {
    const res = root.requestFullscreen
      ? root.requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions)
      : root.webkitRequestFullscreen?.();
    if (res && typeof res.catch === 'function') res.catch(() => {});
  } catch {
    // Fallback without options object for older mobile browsers
    try {
      const res = root.requestFullscreen
        ? root.requestFullscreen()
        : root.webkitRequestFullscreen?.();
      if (res && typeof res.catch === 'function') res.catch(() => {});
    } catch {
      // Ignore fullscreen rejections gracefully
    }
  }
}

export interface PlayViewportState {
  isTouchMode: boolean;
  isPortrait: boolean;
  isFullscreen: boolean;
  canFullscreen: boolean;
  toggleFullscreen: () => void;
}

/**
 * Tracks real input capability (touch vs desktop keyboard/gamepad),
 * live orientation (portrait vs landscape), and fullscreen state.
 */
export function usePlayViewport(): PlayViewportState {
  const [isTouchMode, setIsTouchMode] = useState<boolean>(detectInitialTouch);
  const [isPortrait, setIsPortrait] = useState<boolean>(detectPortrait);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => Boolean(getFullscreenElement()));
  const [canFullscreen] = useState<boolean>(detectCanFullscreen);

  useEffect(() => {
    const handleResize = () => {
      setIsPortrait(detectPortrait());
    };

    const mqlCoarse = window.matchMedia?.('(pointer: coarse)');
    const handleMediaChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        setIsTouchMode(true);
      } else if (window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) {
        setIsTouchMode(false);
      }
    };

    // Switch immediately to touch mode when a real touch pointer arrives
    // (covers hybrid tablets/laptops seamlessly without flickering on resize).
    const handlePointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        setIsTouchMode(true);
      } else if (e.pointerType === 'mouse' && window.matchMedia?.('(pointer: fine)').matches) {
        setIsTouchMode(false);
      }
    };

    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(getFullscreenElement()));
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    mqlCoarse?.addEventListener?.('change', handleMediaChange);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      window.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      mqlCoarse?.removeEventListener?.('change', handleMediaChange);
    };
  }, []);

  const toggleFullscreen = useCallback(() => {
    const doc = document as DocumentWithWebkit;
    const root = document.documentElement as HTMLElementWithWebkit;
    try {
      if (getFullscreenElement()) {
        const res = doc.exitFullscreen ? doc.exitFullscreen() : doc.webkitExitFullscreen?.();
        if (res && typeof res.catch === 'function') res.catch(() => {});
      } else {
        const res = root.requestFullscreen
          ? root.requestFullscreen()
          : root.webkitRequestFullscreen?.();
        if (res && typeof res.catch === 'function') res.catch(() => {});
      }
    } catch {
      // Gracefully ignore fullscreen rejections on restricted browsers
    }
  }, []);

  return {
    isTouchMode,
    isPortrait,
    isFullscreen,
    canFullscreen,
    toggleFullscreen,
  };
}
