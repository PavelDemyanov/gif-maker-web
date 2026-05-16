'use client';
import React, { useEffect, useRef, useState } from 'react';
import { T } from '@/lib/tokens';

export function Chip({
  active,
  children,
  onClick,
  mono,
  size = 'md',
  disabled,
}: {
  active?: boolean;
  children: React.ReactNode;
  onClick?: () => void;
  mono?: boolean;
  size?: 'sm' | 'md';
  disabled?: boolean;
}) {
  const pad = size === 'sm' ? '6px 10px' : '8px 12px';
  const fs = size === 'sm' ? 12 : 13;
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        padding: pad,
        borderRadius: 8,
        border: 'none',
        background: active ? T.accent : T.surface2,
        color: active ? T.accentInk : T.text,
        fontSize: fs,
        fontWeight: active ? 600 : 500,
        fontFamily: mono ? T.mono : T.font,
        cursor: disabled ? 'default' : 'pointer',
        letterSpacing: mono ? 0 : -0.1,
        whiteSpace: 'nowrap',
        boxShadow: active ? 'none' : `inset 0 0 0 1px ${T.border}`,
        opacity: disabled ? 0.5 : 1,
        transition: 'background .15s, color .15s',
      }}
    >
      {children}
    </button>
  );
}

export function Slider({
  value,
  min = 0,
  max = 100,
  step = 1,
  onChange,
  ticks,
  color = T.accent,
  width = '100%',
}: {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange?: (v: number) => void;
  ticks?: number[];
  color?: string;
  width?: number | string;
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);
  const pct = Math.max(0, Math.min(1, (value - min) / (max - min))) * 100;

  const handleAt = (clientX: number) => {
    if (!onChange) return;
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const raw = min + p * (max - min);
    const stepped = Math.round(raw / step) * step;
    onChange(Math.max(min, Math.min(max, stepped)));
  };

  useEffect(() => {
    const onMove = (e: PointerEvent) => draggingRef.current && handleAt(e.clientX);
    const onUp = () => (draggingRef.current = false);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  });

  return (
    <div
      ref={trackRef}
      style={{
        width,
        position: 'relative',
        height: 28,
        display: 'flex',
        alignItems: 'center',
        cursor: onChange ? 'pointer' : 'default',
        touchAction: 'none',
      }}
      onPointerDown={(e) => {
        draggingRef.current = true;
        (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
        handleAt(e.clientX);
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          height: 6,
          borderRadius: 6,
          background: T.surface3,
        }}
      />
      {ticks?.map((t, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: `${((t - min) / (max - min)) * 100}%`,
            width: 2,
            height: 10,
            background: T.faint,
            transform: 'translateX(-1px)',
            borderRadius: 1,
          }}
        />
      ))}
      <div
        style={{
          position: 'absolute',
          left: 0,
          width: `${pct}%`,
          height: 6,
          borderRadius: 6,
          background: color,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: `calc(${pct}% - 11px)`,
          width: 22,
          height: 22,
          borderRadius: '50%',
          background: '#fff',
          boxShadow: '0 2px 6px rgba(0,0,0,0.4), 0 0 0 1px rgba(0,0,0,0.1)',
          pointerEvents: 'none',
        }}
      />
    </div>
  );
}

export function Toggle({ on, onChange }: { on: boolean; onChange?: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange?.(!on)}
      style={{
        width: 40,
        height: 24,
        borderRadius: 12,
        background: on ? T.accent : T.surface3,
        position: 'relative',
        transition: 'background .15s',
        border: 'none',
        padding: 0,
        cursor: 'pointer',
        flexShrink: 0,
      }}
      aria-pressed={on}
    >
      <div
        style={{
          position: 'absolute',
          top: 2,
          left: on ? 18 : 2,
          width: 20,
          height: 20,
          borderRadius: '50%',
          background: '#fff',
          boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
          transition: 'left .15s',
        }}
      />
    </button>
  );
}

export function Card({
  title,
  action,
  children,
  pad = 16,
  style = {},
  noBg,
}: {
  title?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  pad?: number;
  style?: React.CSSProperties;
  noBg?: boolean;
}) {
  return (
    <div
      style={{
        background: noBg ? 'transparent' : T.surface,
        border: `1px solid ${T.border}`,
        borderRadius: 14,
        padding: pad,
        ...style,
      }}
    >
      {title && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 12,
          }}
        >
          <div
            style={{
              fontSize: 11,
              color: T.muted,
              textTransform: 'uppercase',
              letterSpacing: 0.8,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            {title}
          </div>
          {action}
        </div>
      )}
      {children}
    </div>
  );
}

export function PaletteSwatch({ count = 64 }: { count?: number }) {
  const colors = [
    '#0a0a0a', '#1f2937', '#374151', '#6b7280', '#9ca3af', '#d1d5db', '#f9fafb',
    '#7c2d12', '#b45309', '#d97706', '#f59e0b', '#fbbf24', '#fde047',
    '#14532d', '#166534', '#16a34a', '#22c55e', '#86efac', '#bbf7d0',
    '#0c4a6e', '#0369a1', '#0284c7', '#38bdf8', '#7dd3fc',
    '#581c87', '#7c3aed', '#a78bfa', '#c4b5fd',
    '#9f1239', '#be123c', '#e11d48', '#fb7185', '#fecdd3',
  ];
  const visible = count >= 256 ? colors.concat(colors).slice(0, 32) : colors.slice(0, Math.min(count, colors.length));
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${visible.length}, 1fr)`,
        gap: 2,
        height: 14,
        borderRadius: 4,
        overflow: 'hidden',
      }}
    >
      {visible.map((c, i) => (
        <div key={i} style={{ background: c }} />
      ))}
    </div>
  );
}

export function NumberCounter({
  label,
  value,
  onChange,
  step = 1,
  min,
  max,
}: {
  label?: string;
  value: number;
  onChange: (v: number) => void;
  step?: number;
  min?: number;
  max?: number;
}) {
  const inc = (d: number) => {
    let v = Math.round((value + d * step) * 100) / 100;
    if (min != null) v = Math.max(min, v);
    if (max != null) v = Math.min(max, v);
    onChange(v);
  };
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        background: T.surface2,
        border: `1px solid ${T.border}`,
        borderRadius: 6,
        padding: '0 4px',
        height: 30,
        flex: 1,
      }}
    >
      {label && <span style={{ color: T.muted, fontFamily: T.mono, fontSize: 11, marginLeft: 4 }}>{label}</span>}
      <input
        type="number"
        value={value}
        onChange={(e) => {
          const n = Number(e.target.value);
          if (Number.isFinite(n)) onChange(n);
        }}
        style={{
          flex: 1,
          minWidth: 0,
          background: 'transparent',
          border: 'none',
          outline: 'none',
          color: T.text,
          fontFamily: T.mono,
          fontSize: 12,
          textAlign: 'right',
        }}
      />
      <button
        onClick={() => inc(-1)}
        style={{ width: 20, height: 22, background: 'transparent', border: 'none', color: T.muted, cursor: 'pointer' }}
      >
        −
      </button>
      <button
        onClick={() => inc(1)}
        style={{ width: 20, height: 22, background: 'transparent', border: 'none', color: T.muted, cursor: 'pointer' }}
      >
        +
      </button>
    </div>
  );
}

export function useIsDesktop(breakpoint = 900) {
  const [is, setIs] = useState(false);
  useEffect(() => {
    const m = window.matchMedia(`(min-width: ${breakpoint}px)`);
    const update = () => setIs(m.matches);
    update();
    m.addEventListener('change', update);
    return () => m.removeEventListener('change', update);
  }, [breakpoint]);
  return is;
}
