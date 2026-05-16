'use client';
import React, { useCallback, useEffect, useRef } from 'react';
import { T } from '@/lib/tokens';

export function TrimTrack({
  duration,
  start,
  end,
  videoBlobUrl,
  onChange,
  height = 44,
  playhead,
  onScrub,
}: {
  duration: number;
  start: number;
  end: number;
  videoBlobUrl?: string;
  onChange: (start: number, end: number) => void;
  height?: number;
  /** Current playback time in seconds — shown as a vertical line. */
  playhead?: number;
  /** Move the video playhead to this time (in seconds). */
  onScrub?: (t: number) => void;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const drag = useRef<{ which: 'start' | 'end' | 'box' | null; offset: number }>({ which: null, offset: 0 });

  const onPointerDown = useCallback(
    (which: 'start' | 'end' | 'box') => (e: React.PointerEvent) => {
      e.stopPropagation();
      drag.current.which = which;
      const rect = ref.current!.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      drag.current.offset = which === 'box' ? x - start / duration : 0;
      (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    },
    [duration, start],
  );

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!drag.current.which || !ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      const p = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const t = p * duration;
      if (drag.current.which === 'start') {
        const ns = Math.max(0, Math.min(end - 0.1, t));
        onChange(ns, end);
        onScrub?.(ns);
      } else if (drag.current.which === 'end') {
        const ne = Math.max(start + 0.1, Math.min(duration, t));
        onChange(start, ne);
        // peek the last frame of the selection so the user sees where it cuts
        onScrub?.(Math.max(start, ne - 0.04));
      } else {
        const span = end - start;
        const ns = Math.max(0, Math.min(duration - span, t - drag.current.offset * duration));
        onChange(ns, ns + span);
        onScrub?.(ns);
      }
    };
    const onUp = () => {
      drag.current.which = null;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [duration, end, start, onChange, onScrub]);

  const a = start / Math.max(0.01, duration);
  const b = end / Math.max(0.01, duration);

  return (
    <div
      ref={ref}
      style={{
        position: 'relative',
        height,
        borderRadius: 6,
        overflow: 'hidden',
        border: `1px solid ${T.border}`,
        background: T.surface2,
        touchAction: 'none',
      }}
    >
      <div style={{ display: 'flex', height: '100%' }}>
        {Array.from({ length: 12 }).map((_, i) => (
          <div
            key={i}
            style={{
              flex: 1,
              background: `linear-gradient(${i % 2 ? '135deg' : '45deg'}, #1f2937, #0f172a)`,
              borderRight: i < 11 ? `1px solid ${T.bg}` : 'none',
            }}
          />
        ))}
      </div>
      <div style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: `${a * 100}%`, background: 'rgba(0,0,0,0.65)' }} />
      <div style={{ position: 'absolute', top: 0, bottom: 0, right: 0, width: `${(1 - b) * 100}%`, background: 'rgba(0,0,0,0.65)' }} />
      <div
        onPointerDown={onPointerDown('box')}
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: `${a * 100}%`,
          width: `${(b - a) * 100}%`,
          border: `2px solid ${T.accent}`,
          borderRadius: 3,
          boxSizing: 'border-box',
          cursor: 'grab',
        }}
      />
      {playhead != null && playhead >= 0 && playhead <= duration && (
        <div
          style={{
            position: 'absolute',
            top: -3,
            bottom: -3,
            left: `${(playhead / Math.max(0.01, duration)) * 100}%`,
            width: 2,
            background: '#fff',
            boxShadow: '0 0 8px rgba(255,255,255,0.7)',
            borderRadius: 1,
            transform: 'translateX(-1px)',
            pointerEvents: 'none',
            zIndex: 1,
          }}
        />
      )}
      <div
        onPointerDown={onPointerDown('start')}
        style={{
          position: 'absolute',
          top: -2,
          bottom: -2,
          left: `calc(${a * 100}% - 6px)`,
          width: 12,
          background: T.accent,
          borderRadius: 3,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'ew-resize',
          touchAction: 'none',
        }}
      >
        <div style={{ width: 2, height: 16, background: T.bg, borderRadius: 1 }} />
      </div>
      <div
        onPointerDown={onPointerDown('end')}
        style={{
          position: 'absolute',
          top: -2,
          bottom: -2,
          left: `calc(${b * 100}% - 6px)`,
          width: 12,
          background: T.accent,
          borderRadius: 3,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'ew-resize',
          touchAction: 'none',
        }}
      >
        <div style={{ width: 2, height: 16, background: T.bg, borderRadius: 1 }} />
      </div>
    </div>
  );
}
