'use client';
import React, { useEffect, useState } from 'react';
import { T } from '@/lib/tokens';
import { samplePalette } from '@/lib/palette';

/**
 * Reads the current frame of a <video> element and shows the dominant
 * `colors` palette as a tight strip. Re-samples whenever the video time
 * changes or the count changes.
 */
export function PaletteSample({
  videoRef,
  colors,
  height = 14,
  currentTime,
}: {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  colors: number;
  height?: number;
  /** Pass current playback time so we re-sample at scrub points. */
  currentTime?: number;
}) {
  const [pal, setPal] = useState<string[]>([]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const tryOnce = () => {
      const p = samplePalette(v, colors);
      if (p.length > 0) setPal(p);
    };
    tryOnce();
    const onLoaded = () => tryOnce();
    v.addEventListener('loadeddata', onLoaded);
    v.addEventListener('seeked', onLoaded);
    return () => {
      v.removeEventListener('loadeddata', onLoaded);
      v.removeEventListener('seeked', onLoaded);
    };
  }, [videoRef, colors, currentTime]);

  if (pal.length === 0) {
    return (
      <div
        style={{
          height,
          borderRadius: 4,
          background: T.surface3,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: T.mono,
          fontSize: 10,
          color: T.muted,
        }}
      >
        палитра соберётся при воспроизведении
      </div>
    );
  }

  // Use a flat grid that adapts to the number of colors. Up to ~32 per row,
  // wrapping into multiple rows for big palettes — visibly shows that 256 colors
  // is much denser than 16.
  const perRow = Math.min(pal.length, 32);
  const rows = Math.ceil(pal.length / perRow);
  const rowHeight = Math.max(6, Math.round(height / Math.min(rows, 3)));
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${perRow}, 1fr)`,
        gridAutoRows: `${rowHeight}px`,
        gap: 1,
        borderRadius: 4,
        overflow: 'hidden',
      }}
      title={`${pal.length} цветов из текущего кадра`}
    >
      {pal.map((c, i) => (
        <div key={i} style={{ background: c }} />
      ))}
    </div>
  );
}
