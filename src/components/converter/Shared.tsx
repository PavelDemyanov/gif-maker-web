'use client';
import React from 'react';
import { T } from '@/lib/tokens';
import { I } from '@/components/Icon';

export const RESOLUTION_PRESETS = [
  { id: '240p', h: 240 },
  { id: '360p', h: 360 },
  { id: '480p', h: 480 },
  { id: '720p', h: 720 },
  { id: '1080p', h: 1080 },
] as const;

// GIF stores frame delay in 1/100 s, so anything above 50 fps gets rounded
// or clamped by viewers (most browsers raise sub-2 delays to the minimum).
// 50 fps is the practical ceiling that actually plays at the expected speed.
export const FPS_PRESETS = [10, 15, 20, 24, 30, 50] as const;
export const FPS_MAX = 50;
export const COLOR_PRESETS = [16, 32, 64, 128, 256] as const;
export const ASPECT_PRESETS = [
  { id: 'free', label: 'Свободно' },
  { id: '1:1', label: '1:1' },
  { id: '16:9', label: '16:9' },
  { id: '3:2', label: '3:2' },
  { id: '9:16', label: '9:16' },
] as const;

export type AspectId = (typeof ASPECT_PRESETS)[number]['id'];

export const ASPECT_RATIO: Record<Exclude<AspectId, 'free'>, [number, number]> = {
  '1:1': [1, 1],
  '16:9': [16, 9],
  '3:2': [3, 2],
  '9:16': [9, 16],
};

/**
 * Aspect ratio expressed in crop-percent space (i.e. w_pct / h_pct).
 * Since cropPct is fractions of source dimensions, the locked ratio in
 * pct-space is `(aw/ah) * (sourceH/sourceW)`.
 */
export function aspectPctRatio(aspect: AspectId, sourceW: number, sourceH: number): number | null {
  if (aspect === 'free' || !sourceW || !sourceH) return null;
  const [aw, ah] = ASPECT_RATIO[aspect];
  return (aw / ah) * (sourceH / sourceW);
}

/**
 * Compute the centred crop rectangle (in 0..1 source coordinates) that turns
 * the source into the requested aspect. Returns `null` for 'free'.
 */
export function aspectCropRect(
  sourceW: number,
  sourceH: number,
  aspect: AspectId,
): { x: number; y: number; w: number; h: number } | null {
  if (aspect === 'free') return null;
  if (!sourceW || !sourceH) return null;
  const [aw, ah] = ASPECT_RATIO[aspect];
  const sourceR = sourceW / sourceH;
  const targetR = aw / ah;
  let w = 1;
  let h = 1;
  let x = 0;
  let y = 0;
  if (sourceR > targetR) {
    w = targetR / sourceR;
    x = (1 - w) / 2;
  } else if (sourceR < targetR) {
    h = sourceR / targetR;
    y = (1 - h) / 2;
  }
  return { x, y, w, h };
}

export function computeDims({
  sourceW,
  sourceH,
  resolutionH,
  aspect,
}: {
  sourceW: number;
  sourceH: number;
  resolutionH: number;
  aspect: AspectId;
}) {
  if (!sourceW || !sourceH) return { w: resolutionH, h: resolutionH };
  let ratio = sourceW / sourceH;
  if (aspect === '1:1') ratio = 1;
  else if (aspect === '16:9') ratio = 16 / 9;
  else if (aspect === '3:2') ratio = 3 / 2;
  else if (aspect === '9:16') ratio = 9 / 16;
  const h = Math.round(resolutionH / 2) * 2;
  const w = Math.round((h * ratio) / 2) * 2;
  return { w, h };
}

export function MobIconBtn({
  icon,
  active,
  onClick,
  badge,
}: {
  icon: React.ReactNode;
  active?: boolean;
  onClick?: () => void;
  badge?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      style={{
        width: 36,
        height: 36,
        borderRadius: 10,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: active ? T.accent : T.surface2,
        color: active ? T.accentInk : T.text,
        border: `1px solid ${active ? T.accent : T.border}`,
        position: 'relative',
        cursor: onClick ? 'pointer' : 'default',
      }}
    >
      {icon}
      {badge && (
        <div
          style={{
            position: 'absolute',
            top: 6,
            right: 6,
            width: 6,
            height: 6,
            borderRadius: 3,
            background: T.accent,
            border: `1.5px solid ${T.surface2}`,
          }}
        />
      )}
    </button>
  );
}

export function ProbeButton({
  state,
  pct,
  onClick,
}: {
  state: 'idle' | 'running' | 'measured';
  pct: number;
  onClick?: () => void;
}) {
  const isMeasured = state === 'measured';
  const isRunning = state === 'running';
  return (
    <button
      onClick={onClick}
      disabled={isRunning}
      style={{
        height: 40,
        borderRadius: 10,
        background: isRunning ? T.surface3 : 'transparent',
        color: isMeasured ? T.muted : T.accent,
        border: `1px solid ${isMeasured ? T.border : T.accent + '55'}`,
        fontSize: 13,
        fontWeight: 600,
        fontFamily: T.font,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        position: 'relative',
        overflow: 'hidden',
        cursor: isRunning ? 'progress' : 'pointer',
      }}
    >
      {isRunning && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            width: `${pct}%`,
            background: `${T.accent}1a`,
            transition: 'width .3s',
          }}
        />
      )}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, zIndex: 1 }}>
        {isRunning ? (
          <>
            <div
              style={{
                width: 14,
                height: 14,
                borderRadius: 7,
                border: `2px solid ${T.accent}55`,
                borderTopColor: T.accent,
                animation: 'spin 0.8s linear infinite',
              }}
            />
            <span>Кодируем пробу… {pct}%</span>
          </>
        ) : isMeasured ? (
          <>
            <I.check s={14} />
            <span>Пересчитать пробу</span>
          </>
        ) : (
          <>
            <I.rocket s={14} />
            <span>Точный расчёт · 60 кадров</span>
          </>
        )}
      </div>
    </button>
  );
}

export function SizeBadge({ state }: { state: 'idle' | 'running' | 'measured' }) {
  const isMeasured = state === 'measured';
  const isRunning = state === 'running';
  return (
    <span
      style={{
        padding: '1px 6px',
        borderRadius: 4,
        background: isMeasured ? `${T.accent}20` : T.surface3,
        color: isMeasured ? T.accent : T.muted,
        fontFamily: T.mono,
        letterSpacing: 0.4,
        fontSize: 9,
      }}
    >
      {isMeasured ? 'ИЗМЕРЕНО · 60 FPS' : isRunning ? 'ПРОБА…' : 'ОЦЕНКА ~'}
    </span>
  );
}

export function SizeMeter({ sizeMB }: { sizeMB: number }) {
  const meter = Math.min(sizeMB / 10, 1);
  return (
    <div style={{ position: 'relative', height: 6, background: T.surface3, borderRadius: 3, overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: `${meter * 100}%`,
          background: `linear-gradient(90deg, ${T.accent} 0%, ${T.accent} 20%, ${T.warn} 50%, ${T.danger} 100%)`,
          borderRadius: 3,
          transition: 'width .3s',
        }}
      />
    </div>
  );
}

export function zoneFor(sizeMB: number) {
  const zone = sizeMB < 2 ? 'light' : sizeMB < 5 ? 'mid' : 'heavy';
  const label = ({ light: 'лёгкий', mid: 'средний', heavy: 'тяжёлый' } as const)[zone];
  const color = ({ light: T.accent, mid: T.warn, heavy: T.danger } as const)[zone];
  return { label, color };
}
