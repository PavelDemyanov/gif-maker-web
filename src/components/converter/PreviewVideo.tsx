'use client';
import React, { useEffect, useRef, useState } from 'react';
import { T } from '@/lib/tokens';
import { I } from '@/components/Icon';
import { fmtTime } from '@/lib/format';

export type CropRect = { x: number; y: number; w: number; h: number };

export function PreviewVideo({
  src,
  width,
  height,
  sourceWidth,
  sourceHeight,
  durationSec,
  trimStart,
  trimEnd,
  loop = true,
  reverse = false,
  badge,
  overlay,
  aspectRatio,
  showRuleOfThirds = false,
  cropRect,
  cropEditable = false,
  cropAspectLock = null,
  onCropChange,
  fit = false,
  videoRef,
  onTimeChange,
}: {
  src?: string;
  width: number;
  height: number;
  /** Original video dimensions — used to letterbox the crop frame correctly. */
  sourceWidth?: number;
  sourceHeight?: number;
  durationSec: number;
  trimStart: number;
  trimEnd: number;
  loop?: boolean;
  reverse?: boolean;
  badge?: React.ReactNode;
  overlay?: React.ReactNode;
  aspectRatio?: string;
  showRuleOfThirds?: boolean;
  cropRect?: CropRect | null;
  /** If true, corners and the centre can be dragged to reshape the crop. */
  cropEditable?: boolean;
  /** w/h ratio in crop-percent space the corner-drag should preserve. null = free resize. */
  cropAspectLock?: number | null;
  onCropChange?: (r: CropRect) => void;
  fit?: boolean;
  videoRef?: React.MutableRefObject<HTMLVideoElement | null>;
  onTimeChange?: (t: number) => void;
}) {
  const localRef = useRef<HTMLVideoElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const setRef = (el: HTMLVideoElement | null) => {
    localRef.current = el;
    if (videoRef) videoRef.current = el;
  };
  const ref = localRef;
  const [playing, setPlaying] = useState(false);
  const [t, setT] = useState(0);
  const [hover, setHover] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const onTime = () => {
      setT(v.currentTime);
      onTimeChange?.(v.currentTime);
      if (loop && v.currentTime >= trimEnd) {
        v.currentTime = trimStart;
      }
    };
    const onEnded = () => {
      if (loop) {
        v.currentTime = trimStart;
        v.play().catch(() => {});
      }
    };
    v.addEventListener('timeupdate', onTime);
    v.addEventListener('ended', onEnded);
    return () => {
      v.removeEventListener('timeupdate', onTime);
      v.removeEventListener('ended', onEnded);
    };
  }, [loop, trimEnd, trimStart, onTimeChange]);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) {
      if (v.currentTime < trimStart || v.currentTime >= trimEnd) v.currentTime = trimStart;
      v.play();
      setPlaying(true);
    } else {
      v.pause();
      setPlaying(false);
    }
  };

  // ── Crop drag handling ────────────────────────────────────────────────
  const drag = useRef<{ corner: 'tl' | 'tr' | 'bl' | 'br' | 'move' | null; startX: number; startY: number; orig: CropRect | null }>({
    corner: null,
    startX: 0,
    startY: 0,
    orig: null,
  });

  const onHandlePointerDown = (corner: 'tl' | 'tr' | 'bl' | 'br' | 'move') => (e: React.PointerEvent) => {
    if (!cropEditable || !cropRect || !onCropChange) return;
    e.stopPropagation();
    e.preventDefault();
    drag.current = { corner, startX: e.clientX, startY: e.clientY, orig: { ...cropRect } };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const d = drag.current;
      if (!d.corner || !d.orig || !stageRef.current || !onCropChange) return;
      const rect = stageRef.current.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const dx = (e.clientX - d.startX) / rect.width;
      const dy = (e.clientY - d.startY) / rect.height;
      const MIN = 0.08;
      const orig = d.orig;
      let { x, y, w, h } = orig;
      if (d.corner === 'move') {
        x = Math.max(0, Math.min(1 - w, orig.x + dx));
        y = Math.max(0, Math.min(1 - h, orig.y + dy));
      } else if (cropAspectLock && cropAspectLock > 0) {
        // Aspect-locked resize: keep w/h ratio. Anchor is the opposite corner.
        const r = cropAspectLock; // w/h
        const anchorX = d.corner === 'tl' || d.corner === 'bl' ? orig.x + orig.w : orig.x;
        const anchorY = d.corner === 'tl' || d.corner === 'tr' ? orig.y + orig.h : orig.y;
        // Movable corner in *pct* coords as user dragged it (unclamped).
        const moveX = d.corner === 'tl' || d.corner === 'bl' ? orig.x + dx : orig.x + orig.w + dx;
        const moveY = d.corner === 'tl' || d.corner === 'tr' ? orig.y + dy : orig.y + orig.h + dy;
        // Raw desired w/h from drag.
        let dw = Math.abs(moveX - anchorX);
        let dh = Math.abs(moveY - anchorY);
        // Enforce aspect: pick whichever axis gives the larger box (so cursor leads).
        if (dw / Math.max(1e-6, dh) > r) {
          dh = dw / r;
        } else {
          dw = dh * r;
        }
        // Clamp inside [0..1] keeping anchor fixed.
        // Available room from anchor toward the movable corner.
        const dirX = d.corner === 'tl' || d.corner === 'bl' ? -1 : 1; // anchor → movable
        const dirY = d.corner === 'tl' || d.corner === 'tr' ? -1 : 1;
        const maxW = dirX > 0 ? 1 - anchorX : anchorX;
        const maxH = dirY > 0 ? 1 - anchorY : anchorY;
        if (dw > maxW) {
          dw = maxW;
          dh = dw / r;
        }
        if (dh > maxH) {
          dh = maxH;
          dw = dh * r;
        }
        if (dw < MIN) {
          dw = MIN;
          dh = dw / r;
        }
        if (dh < MIN) {
          dh = MIN;
          dw = dh * r;
        }
        const nx = dirX > 0 ? anchorX : anchorX - dw;
        const ny = dirY > 0 ? anchorY : anchorY - dh;
        x = nx;
        y = ny;
        w = dw;
        h = dh;
      } else {
        // Free resize per-corner.
        let x2 = orig.x + orig.w;
        let y2 = orig.y + orig.h;
        let nx = orig.x;
        let ny = orig.y;
        if (d.corner === 'tl' || d.corner === 'bl') nx = Math.max(0, Math.min(x2 - MIN, orig.x + dx));
        if (d.corner === 'tr' || d.corner === 'br') x2 = Math.max(nx + MIN, Math.min(1, x2 + dx));
        if (d.corner === 'tl' || d.corner === 'tr') ny = Math.max(0, Math.min(y2 - MIN, orig.y + dy));
        if (d.corner === 'bl' || d.corner === 'br') y2 = Math.max(ny + MIN, Math.min(1, y2 + dy));
        x = nx;
        y = ny;
        w = x2 - nx;
        h = y2 - ny;
      }
      onCropChange({ x, y, w, h });
    };
    const onUp = () => {
      drag.current.corner = null;
      drag.current.orig = null;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [onCropChange, cropAspectLock]);

  // Кнопка play/pause: на паузе всегда видна, при воспроизведении — только при hover.
  const showCtl = !playing || hover;

  // The "stage" wraps the video at its native aspect so the crop frame sits
  // exactly on the visible pixels (no letterbox drift).
  const stageAspect =
    sourceWidth && sourceHeight && sourceWidth > 0 && sourceHeight > 0
      ? `${sourceWidth} / ${sourceHeight}`
      : undefined;

  return (
    <div
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onClick={(e) => {
        const target = e.target as HTMLElement;
        if (target.tagName === 'VIDEO' || target === e.currentTarget) toggle();
      }}
      style={{
        position: 'relative',
        borderRadius: 16,
        overflow: 'hidden',
        border: `1px solid ${T.border}`,
        background: '#000',
        aspectRatio: fit ? undefined : aspectRatio ?? stageAspect,
        flex: fit ? 1 : undefined,
        minHeight: fit ? 0 : undefined,
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: src ? 'pointer' : 'default',
      }}
    >
      <div
        ref={stageRef}
        style={{
          position: 'relative',
          aspectRatio: stageAspect,
          maxWidth: '100%',
          maxHeight: '100%',
          height: stageAspect ? 'auto' : '100%',
          width: stageAspect ? 'auto' : '100%',
          display: 'block',
        }}
      >
        {src && (
          <video
            ref={setRef}
            src={src}
            muted
            playsInline
            preload="metadata"
            style={{
              width: '100%',
              height: '100%',
              display: 'block',
              objectFit: 'fill',
              transform: reverse ? 'scaleX(1)' : undefined,
            }}
          />
        )}

        {showRuleOfThirds && (
          <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
            <div style={{ position: 'absolute', top: '33.33%', left: 0, right: 0, height: 1, background: `${T.accent}33` }} />
            <div style={{ position: 'absolute', top: '66.66%', left: 0, right: 0, height: 1, background: `${T.accent}33` }} />
            <div style={{ position: 'absolute', top: 0, bottom: 0, left: '33.33%', width: 1, background: `${T.accent}33` }} />
            <div style={{ position: 'absolute', top: 0, bottom: 0, left: '66.66%', width: 1, background: `${T.accent}33` }} />
          </div>
        )}

        {cropRect && (
          <>
            {/* Dimmed area outside crop */}
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: `${cropRect.y * 100}%`, background: 'rgba(0,0,0,0.45)', pointerEvents: 'none' }} />
            <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: `${(1 - (cropRect.y + cropRect.h)) * 100}%`, background: 'rgba(0,0,0,0.45)', pointerEvents: 'none' }} />
            <div style={{ position: 'absolute', top: `${cropRect.y * 100}%`, height: `${cropRect.h * 100}%`, left: 0, width: `${cropRect.x * 100}%`, background: 'rgba(0,0,0,0.45)', pointerEvents: 'none' }} />
            <div style={{ position: 'absolute', top: `${cropRect.y * 100}%`, height: `${cropRect.h * 100}%`, right: 0, width: `${(1 - (cropRect.x + cropRect.w)) * 100}%`, background: 'rgba(0,0,0,0.45)', pointerEvents: 'none' }} />

            {/* Crop frame */}
            <div
              onPointerDown={cropEditable ? onHandlePointerDown('move') : undefined}
              style={{
                position: 'absolute',
                top: `${cropRect.y * 100}%`,
                left: `${cropRect.x * 100}%`,
                width: `${cropRect.w * 100}%`,
                height: `${cropRect.h * 100}%`,
                border: `1.5px solid ${T.accent}`,
                borderRadius: 4,
                boxShadow: `0 0 0 1px rgba(0,0,0,0.4)`,
                pointerEvents: cropEditable ? 'auto' : 'none',
                cursor: cropEditable ? 'move' : 'default',
                touchAction: 'none',
              }}
            >
              {/* rule of thirds inside crop */}
              <div style={{ position: 'absolute', top: '33.33%', left: 0, right: 0, height: 1, background: `${T.accent}55`, pointerEvents: 'none' }} />
              <div style={{ position: 'absolute', top: '66.66%', left: 0, right: 0, height: 1, background: `${T.accent}55`, pointerEvents: 'none' }} />
              <div style={{ position: 'absolute', top: 0, bottom: 0, left: '33.33%', width: 1, background: `${T.accent}55`, pointerEvents: 'none' }} />
              <div style={{ position: 'absolute', top: 0, bottom: 0, left: '66.66%', width: 1, background: `${T.accent}55`, pointerEvents: 'none' }} />

              {(['tl', 'tr', 'bl', 'br'] as const).map((k) => {
                const pos =
                  k === 'tl'
                    ? { top: -9, left: -9, cursor: 'nwse-resize' }
                    : k === 'tr'
                    ? { top: -9, right: -9, cursor: 'nesw-resize' }
                    : k === 'bl'
                    ? { bottom: -9, left: -9, cursor: 'nesw-resize' }
                    : { bottom: -9, right: -9, cursor: 'nwse-resize' };
                return (
                  <div
                    key={k}
                    onPointerDown={cropEditable ? onHandlePointerDown(k) : undefined}
                    style={{
                      position: 'absolute',
                      ...pos,
                      width: 18,
                      height: 18,
                      background: T.accent,
                      borderRadius: 4,
                      border: '2px solid rgba(0,0,0,0.55)',
                      pointerEvents: cropEditable ? 'auto' : 'none',
                      touchAction: 'none',
                    }}
                  />
                );
              })}
            </div>
          </>
        )}
      </div>

      <div style={{ position: 'absolute', top: 10, left: 10, display: 'flex', gap: 6, pointerEvents: 'none' }}>
        <div
          style={{
            padding: '4px 8px',
            borderRadius: 6,
            background: 'rgba(0,0,0,0.65)',
            backdropFilter: 'blur(8px)',
            fontSize: 11,
            color: T.text,
            fontFamily: T.mono,
          }}
        >
          {width}×{height}
        </div>
        <div
          style={{
            padding: '4px 8px',
            borderRadius: 6,
            background: 'rgba(0,0,0,0.65)',
            backdropFilter: 'blur(8px)',
            fontSize: 11,
            color: T.text,
            fontFamily: T.mono,
          }}
        >
          {durationSec.toFixed(2)}s
        </div>
        {badge}
      </div>

      <button
        onClick={(e) => {
          e.stopPropagation();
          toggle();
        }}
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          transform: `translate(-50%,-50%) scale(${showCtl ? 1 : 0.85})`,
          width: 56,
          height: 56,
          borderRadius: 28,
          background: 'rgba(255,255,255,0.95)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#0a0a0a',
          border: 'none',
          cursor: 'pointer',
          boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
          opacity: showCtl ? 1 : 0,
          pointerEvents: showCtl ? 'auto' : 'none',
          transition: 'opacity .18s ease, transform .18s ease',
        }}
        aria-label={playing ? 'Пауза' : 'Воспроизвести'}
        aria-hidden={!showCtl}
      >
        {playing ? <I.pause s={22} /> : <I.play s={22} style={{ marginLeft: 2 }} />}
      </button>

      <div
        style={{
          position: 'absolute',
          bottom: 10,
          left: 10,
          fontFamily: T.mono,
          fontSize: 11,
          padding: '4px 8px',
          borderRadius: 6,
          background: 'rgba(0,0,0,0.65)',
          backdropFilter: 'blur(8px)',
          color: T.text,
          pointerEvents: 'none',
        }}
      >
        {fmtTime(t)} / {fmtTime(durationSec)}
      </div>

      {overlay}
    </div>
  );
}
