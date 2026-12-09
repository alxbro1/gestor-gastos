'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnomalLogoIntro } from './AnomalLogoIntro';

const FADE_OUT_DURATION_MS = 500;

export function AppIntroSplash() {
  const [visible, setVisible] = useState(true);
  const [fadingOut, setFadingOut] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current !== null) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const handleIntroComplete = useCallback(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      setVisible(false);
      return;
    }

    setFadingOut(true);
    timeoutRef.current = setTimeout(() => {
      setVisible(false);
    }, FADE_OUT_DURATION_MS);
  }, []);

  if (!visible) {
    return null;
  }

  return (
    <div
      className={`fixed inset-0 z-50 bg-[#101010] flex items-center justify-center px-8 transition-opacity duration-500 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="w-full max-w-4xl">
        <AnomalLogoIntro onComplete={handleIntroComplete} />
      </div>
    </div>
  );
}
