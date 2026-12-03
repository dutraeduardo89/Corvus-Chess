'use client';

import { useEffect, useState } from 'react';

interface LoadingScreenProps {
  message?: string;
  initialProgress?: number;
}

export default function LoadingScreen({
  message = 'Preparing the board…',
  initialProgress = 22,
}: LoadingScreenProps) {
  const [progress, setProgress] = useState<number>(initialProgress);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 96) return 96;
        const step = prev < 60 ? 16 : prev < 85 ? 8 : 2;
        return Math.min(96, prev + step);
      });
    }, 75);

    return () => window.clearInterval(timer);
  }, []);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={message}
      className="fixed inset-0 z-50 flex min-h-screen w-full flex-col justify-end overflow-hidden bg-[#140f0b] text-[#1a1410]"
    >
      <img
        src="/assets/corvus/loading-screen.jpg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover object-center"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#140f0b]/90 via-transparent to-transparent"
      />

      <div className="relative z-10 mx-auto mb-8 w-[calc(100%-2rem)] max-w-2xl rounded-sm border-2 border-[#1a1410] bg-[#efe3c6] px-6 py-5 shadow-[5px_5px_0_#1a1410] sm:mb-12">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-sm border border-[#473626] bg-[#f7eed8] p-1">
            <img
              src="/assets/corvus/corvus-logo.png"
              alt="Corvus Chess emblem"
              className="h-full w-full object-contain"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-4">
              <p className="font-serif text-xs font-bold uppercase tracking-[0.2em] text-[#473626]">
                Corvus Chess
              </p>
              <span className="font-mono text-xs font-bold tabular-nums text-[#1a1410]">
                {progress}%
              </span>
            </div>
            <p className="mt-0.5 font-serif text-base font-bold text-[#1a1410]">{message}</p>

            <div
              role="progressbar"
              aria-label="Loading progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              className="mt-3 h-3 w-full overflow-hidden rounded-xs border-2 border-[#1a1410] bg-[#f7eed8]"
            >
              <div
                style={{ width: `${progress}%` }}
                className="h-full bg-[#1a1410] transition-[width] duration-150 ease-out"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
