'use client';
import React, { useRef, useState } from 'react';
import { T } from '@/lib/tokens';
import { I } from '@/components/Icon';
import { Chip, Slider, Toggle } from '@/components/Primitives';
import { PreviewVideo } from './PreviewVideo';
import { TrimTrack } from './TrimTrack';
import { PaletteSample } from './PaletteSample';
import { fmtSize, fmtTime } from '@/lib/format';
import {
  ProbeButton,
  SizeBadge,
  zoneFor,
  RESOLUTION_PRESETS,
  FPS_PRESETS,
  COLOR_PRESETS,
  ASPECT_PRESETS,
  aspectCropRect,
  aspectPctRatio,
} from './Shared';
import type { ConverterState } from './Converter';
import { DesktopSidebar } from './DesktopSidebar';

type Props = {
  state: ConverterState;
  dims: { w: number; h: number };
  update: <K extends keyof ConverterState>(k: K, v: ConverterState[K]) => void;
  setMany: (patch: Partial<ConverterState>) => void;
  runProbe: () => void;
  submit: () => void;
};

export function DesktopConverter({ state, dims, update, setMany, runProbe, submit }: Props) {
  const sizeBytes = state.probe === 'measured' && state.measuredSize ? state.measuredSize : state.estimatedSize;
  const sizeMB = sizeBytes / 1024 / 1024;
  const estMB = state.estimatedSize / 1024 / 1024;
  const isMeasured = state.probe === 'measured';
  const isRunning = state.probe === 'running';
  const zone = zoneFor(sizeMB);
  const dur = state.trimEnd - state.trimStart;
  const totalFrames = Math.max(1, Math.round(state.fps * dur));
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [playhead, setPlayhead] = useState(0);

  return (
    <div
      style={{
        display: 'flex',
        width: '100%',
        height: '100vh',
        background: T.bg,
        color: T.text,
        fontFamily: T.font,
        overflow: 'hidden',
      }}
    >
      <DesktopSidebar active="converter" />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, minHeight: 0 }}>
        <WorkspaceHeader state={state} />
        <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
          <div style={{ flex: 1, padding: 20, display: 'flex', flexDirection: 'column', minWidth: 0, minHeight: 0, gap: 14 }}>
            <PreviewVideo
              fit
              videoRef={videoRef}
              onTimeChange={setPlayhead}
              src={state.video!.blobUrl}
              width={dims.w}
              height={dims.h}
              sourceWidth={state.video!.width}
              sourceHeight={state.video!.height}
              durationSec={dur}
              trimStart={state.trimStart}
              trimEnd={state.trimEnd}
              loop
              reverse={state.reverse}
              showRuleOfThirds={false}
              cropRect={state.crop}
              cropEditable={state.crop !== null}
              cropAspectLock={
                state.crop && state.aspect !== 'free'
                  ? aspectPctRatio(state.aspect, state.video!.width, state.video!.height)
                  : null
              }
              onCropChange={(c) => setMany({ crop: c, probe: 'idle' })}
              badge={
                <div
                  style={{
                    padding: '5px 10px',
                    background: 'rgba(0,0,0,0.7)',
                    backdropFilter: 'blur(10px)',
                    borderRadius: 6,
                    fontSize: 11,
                    fontFamily: T.mono,
                    color: T.text,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <div style={{ width: 6, height: 6, borderRadius: 3, background: T.accent }} />
                  ИСХОДНИК · {state.video!.width}×{state.video!.height} · {state.video!.fps.toFixed(0)}fps · {state.video!.durationSec.toFixed(2)}s
                </div>
              }
            />

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '8px 12px',
                background: T.surface,
                borderRadius: 10,
                border: `1px solid ${T.border}`,
              }}
            >
              <div
                style={{
                  fontFamily: T.mono,
                  fontSize: 12,
                  color: T.text,
                  fontVariantNumeric: 'tabular-nums',
                  display: 'flex',
                  gap: 6,
                }}
              >
                <span style={{ color: T.accent }}>{fmtTime(state.trimStart)}</span>
                <span style={{ color: T.muted }}>/ {fmtTime(state.video!.durationSec)}</span>
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <TrimTrack
                  duration={state.video!.durationSec}
                  start={state.trimStart}
                  end={state.trimEnd}
                  playhead={playhead}
                  onScrub={(t) => {
                    if (videoRef.current) videoRef.current.currentTime = t;
                  }}
                  onChange={(s, e) =>
                    setMany({ trimStart: s, trimEnd: e, probe: state.probe === 'measured' ? 'idle' : state.probe })
                  }
                  height={36}
                />
              </div>
              <div
                style={{
                  padding: '6px 10px',
                  borderRadius: 8,
                  fontSize: 12,
                  fontFamily: T.mono,
                  color: T.accent,
                  background: `${T.accent}15`,
                  border: `1px solid ${T.accent}40`,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {dur.toFixed(2)}s
              </div>
            </div>
          </div>
          <DesktopParams
            state={state}
            dims={dims}
            update={update}
            setMany={setMany}
            sizeMB={sizeMB}
            estMB={estMB}
            isMeasured={isMeasured}
            isRunning={isRunning}
            zone={zone}
            totalFrames={totalFrames}
            runProbe={runProbe}
            submit={submit}
            videoRef={videoRef}
            playhead={playhead}
          />
        </div>
      </div>
    </div>
  );
}

function WorkspaceHeader({ state }: { state: ConverterState }) {
  return (
    <div
      style={{
        height: 52,
        borderBottom: `1px solid ${T.border}`,
        background: T.bg,
        padding: '0 20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexShrink: 0,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div
          style={{
            padding: '5px 10px',
            borderRadius: 6,
            background: T.surface,
            border: `1px solid ${T.border}`,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <I.film s={14} />
          <span style={{ fontFamily: T.mono, fontSize: 12, color: T.text }}>{state.video!.displayName}</span>
          <span style={{ fontSize: 11, color: T.muted, fontFamily: T.mono }}>{fmtSize(state.video!.sizeBytes)}</span>
        </div>
        <div style={{ display: 'flex', gap: 4, fontSize: 11, color: T.muted, fontFamily: T.mono, alignItems: 'center' }}>
          <span>
            {state.video!.width}×{state.video!.height}
          </span>
          <span>·</span>
          <span>{state.video!.codec.toUpperCase()}</span>
          <span>·</span>
          <span>{state.video!.fps.toFixed(0)}fps</span>
          <span>·</span>
          <span>{state.video!.durationSec.toFixed(2)}s</span>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <button
          onClick={() => {
            if (confirm('Загрузить другое видео?')) location.reload();
          }}
          style={{
            height: 30,
            padding: '0 10px',
            borderRadius: 6,
            fontSize: 12,
            background: T.surface,
            color: T.textDim,
            border: `1px solid ${T.border}`,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            cursor: 'pointer',
          }}
        >
          <I.upload s={14} />
          Заменить
        </button>
      </div>
    </div>
  );
}

function DesktopParams(props: {
  state: ConverterState;
  dims: { w: number; h: number };
  update: <K extends keyof ConverterState>(k: K, v: ConverterState[K]) => void;
  setMany: (patch: Partial<ConverterState>) => void;
  sizeMB: number;
  estMB: number;
  isMeasured: boolean;
  isRunning: boolean;
  zone: { color: string; label: string };
  totalFrames: number;
  runProbe: () => void;
  submit: () => void;
  videoRef: React.MutableRefObject<HTMLVideoElement | null>;
  playhead: number;
}) {
  const { state, dims, update, setMany, sizeMB, estMB, isMeasured, isRunning, totalFrames, runProbe, submit, videoRef, playhead } = props;
  return (
    <div
      style={{
        width: 340,
        background: T.surface,
        borderLeft: `1px solid ${T.border}`,
        display: 'flex',
        flexDirection: 'column',
        flexShrink: 0,
      }}
    >
      <div
        style={{
          padding: '14px 16px',
          borderBottom: `1px solid ${T.border}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ fontSize: 13, fontWeight: 700 }}>Параметры</div>
        <div style={{ display: 'flex', gap: 4 }}>
          <button
            onClick={() =>
              setMany({
                resolutionH: 360,
                customResolution: false,
                fps: 15,
                colors: 128,
                quality: 0.72,
                dither: 'bayer',
                reverse: false,
                boomerang: false,
                loop: true,
                aspect: 'free',
                probe: 'idle',
                measuredSize: null,
              })
            }
            style={{
              padding: '4px 8px',
              borderRadius: 6,
              fontSize: 11,
              fontFamily: T.mono,
              background: T.surface3,
              color: T.textDim,
              border: `1px solid ${T.border}`,
              cursor: 'pointer',
            }}
          >
            Сброс
          </button>
        </div>
      </div>

      <div style={{ flex: 1, overflow: 'auto', padding: '0 16px' }}>
        <ParamGroup
          icon={<I.resolution s={16} />}
          label="Разрешение"
          value={`${dims.w} × ${dims.h}`}
          badge={!state.customResolution ? `${state.resolutionH}px` : 'custom'}
        >
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
            {RESOLUTION_PRESETS.map((p) => {
              const tooLarge = p.h > state.video!.height;
              return (
                <Chip
                  key={p.id}
                  mono
                  size="sm"
                  active={!state.customResolution && state.resolutionH === p.h}
                  disabled={tooLarge}
                  onClick={
                    tooLarge
                      ? undefined
                      : () => setMany({ resolutionH: p.h, customResolution: false, probe: 'idle' })
                  }
                >
                  {p.id}
                </Chip>
              );
            })}
            <Chip
              mono
              size="sm"
              active={state.customResolution}
              onClick={() => setMany({ customResolution: true, probe: 'idle' })}
            >
              Custom
            </Chip>
          </div>
          {state.customResolution && (
            <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
              <DimField label="W" value={state.customW} onChange={(v) => update('customW', v)} />
              <div style={{ alignSelf: 'center', color: T.muted }}>×</div>
              <DimField label="H" value={state.customH} onChange={(v) => update('customH', v)} />
            </div>
          )}
        </ParamGroup>

        <ParamGroup icon={<I.fps s={16} />} label="Частота кадров" value={`${state.fps} fps`} badge={`${totalFrames} кадров`}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 4 }}>
            {FPS_PRESETS.map((v) => {
              const tooHigh = v > state.video!.fps;
              return (
                <Chip
                  key={v}
                  mono
                  size="sm"
                  active={state.fps === v}
                  disabled={tooHigh}
                  onClick={tooHigh ? undefined : () => update('fps', v)}
                >
                  {v}
                </Chip>
              );
            })}
          </div>
          <Slider
            value={state.fps}
            min={5}
            max={Math.min(50, Math.round(state.video!.fps) || 50)}
            onChange={(v) => update('fps', Math.round(v))}
          />
          <div style={{ fontSize: 10, color: T.muted, fontFamily: T.mono, marginTop: 2 }}>
            Источник {Math.round(state.video!.fps)} fps · GIF ограничен 50 fps
          </div>
        </ParamGroup>

        <ParamGroup icon={<I.palette s={16} />} label="Цветовая палитра" value={`${state.colors} цветов`}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 4 }}>
            {COLOR_PRESETS.map((v) => (
              <Chip key={v} mono size="sm" active={state.colors === v} onClick={() => setMany({ colors: v, probe: 'idle' })}>
                {v}
              </Chip>
            ))}
          </div>
          <PaletteSample videoRef={videoRef} colors={state.colors} currentTime={playhead} height={18} />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
            <span style={{ fontSize: 11, color: T.textDim }}>Дизеринг</span>
            <div style={{ display: 'flex', gap: 4 }}>
              {(['none', 'bayer', 'fs'] as const).map((d) => (
                <Chip
                  key={d}
                  mono
                  size="sm"
                  active={state.dither === d}
                  onClick={() => setMany({ dither: d, probe: 'idle' })}
                >
                  {d === 'none' ? 'Нет' : d === 'bayer' ? 'Bayer' : 'F-S'}
                </Chip>
              ))}
            </div>
          </div>
        </ParamGroup>

        <ParamGroup
          icon={<I.crop s={16} />}
          label="Кадрирование"
          value={
            state.crop
              ? state.aspect === 'free'
                ? `${Math.round(state.crop.w * 100)}×${Math.round(state.crop.h * 100)}%`
                : state.aspect
              : '—'
          }
          badge={state.crop ? 'вкл' : 'выкл'}
        >
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            {ASPECT_PRESETS.map((a) => {
              const isActive = state.crop !== null && state.aspect === a.id;
              return (
                <Chip
                  key={a.id}
                  mono
                  size="sm"
                  active={isActive}
                  onClick={() => {
                    if (isActive) {
                      // Toggle off — disable cropping entirely.
                      setMany({ crop: null, probe: 'idle' });
                    } else if (a.id === 'free') {
                      // Activate free crop, keep existing rect or start with inset.
                      setMany({
                        aspect: 'free',
                        crop: state.crop ?? { x: 0.1, y: 0.1, w: 0.8, h: 0.8 },
                        probe: 'idle',
                      });
                    } else {
                      // Activate preset aspect: centred fit.
                      setMany({
                        aspect: a.id,
                        crop: aspectCropRect(state.video!.width, state.video!.height, a.id),
                        probe: 'idle',
                      });
                    }
                  }}
                >
                  {a.label}
                </Chip>
              );
            })}
          </div>
          <div style={{ fontSize: 10, color: T.muted, fontFamily: T.mono, marginTop: 4 }}>
            {state.crop
              ? state.aspect === 'free'
                ? 'Тяните за углы и центр — соотношение свободное'
                : 'Тяните за центр для смещения; углы меняют размер с сохранением пропорции'
              : 'Выберите соотношение, чтобы включить кадрирование'}
          </div>
        </ParamGroup>

        <ParamGroup icon={<I.scissors s={16} />} label="Обрезка по времени" value={`${(state.trimEnd - state.trimStart).toFixed(2)}s`}>
          <div style={{ display: 'flex', gap: 8 }}>
            <TimeField label="НАЧАЛО" value={state.trimStart} max={state.trimEnd - 0.1} onChange={(v) => setMany({ trimStart: v, probe: 'idle' })} />
            <TimeField label="КОНЕЦ" value={state.trimEnd} min={state.trimStart + 0.1} max={state.video!.durationSec} onChange={(v) => setMany({ trimEnd: v, probe: 'idle' })} />
          </div>
        </ParamGroup>

        <ParamGroup icon={<I.reverse s={16} />} label="Эффекты">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[
              { name: 'Реверс', desc: 'Воспроизведение задом наперёд', key: 'reverse' as const, on: state.reverse },
              { name: 'Boomerang', desc: 'Туда-обратно', key: 'boomerang' as const, on: state.boomerang },
              { name: 'Зацикливание', desc: 'Бесконечный цикл', key: 'loop' as const, on: state.loop },
            ].map(({ name, desc, key, on }) => (
              <div
                key={key}
                onClick={() => update(key, !on)}
                style={{
                  padding: '8px 10px',
                  background: T.surface2,
                  borderRadius: 8,
                  border: `1px solid ${T.border}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  cursor: 'pointer',
                }}
              >
                <div>
                  <div style={{ fontSize: 12, fontWeight: 500, color: T.text }}>{name}</div>
                  <div style={{ fontSize: 10, color: T.muted, marginTop: 1 }}>{desc}</div>
                </div>
                <Toggle on={on} />
              </div>
            ))}
          </div>
        </ParamGroup>

        <ParamGroup icon={<I.sparkle s={16} />} label="Качество сжатия" value={`${Math.round(state.quality * 100)}%`}>
          <Slider
            value={Math.round(state.quality * 100)}
            min={20}
            max={100}
            onChange={(v) => setMany({ quality: v / 100, probe: 'idle' })}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: T.muted, fontFamily: T.mono }}>
            <span>меньше</span>
            <span>лучше</span>
          </div>
        </ParamGroup>

        <div style={{ height: 16 }} />
      </div>

      {/* CTA footer */}
      <div
        style={{
          padding: '14px 16px',
          background: T.surface2,
          borderTop: `1px solid ${T.border}`,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div
              style={{
                fontSize: 10,
                color: T.muted,
                textTransform: 'uppercase',
                letterSpacing: 0.6,
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <span>Размер файла</span>
              <SizeBadge state={state.probe} />
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginTop: 4 }}>
              <span
                style={{
                  fontFamily: T.mono,
                  fontSize: 24,
                  fontWeight: 700,
                  color: T.text,
                  lineHeight: 1,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {isMeasured ? '' : '~'}
                {sizeMB.toFixed(2)}
              </span>
              <span style={{ fontFamily: T.mono, fontSize: 12, color: T.muted }}>MB</span>
              {isMeasured && (
                <span
                  style={{
                    fontFamily: T.mono,
                    fontSize: 10,
                    color: T.muted,
                    marginLeft: 4,
                    textDecoration: 'line-through',
                  }}
                >
                  ~{estMB.toFixed(2)}
                </span>
              )}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div
              style={{
                fontSize: 10,
                color: T.muted,
                textTransform: 'uppercase',
                letterSpacing: 0.6,
                fontWeight: 700,
              }}
            >
              Кадров × пикс
            </div>
            <div
              style={{
                fontFamily: T.mono,
                fontSize: 12,
                color: T.text,
                marginTop: 4,
                fontVariantNumeric: 'tabular-nums',
              }}
            >
              {totalFrames} × {((dims.w * dims.h) / 1000).toFixed(1)}K
            </div>
          </div>
        </div>
        <div style={{ height: 4, background: T.surface3, borderRadius: 2, overflow: 'hidden' }}>
          <div
            style={{
              width: `${Math.min((sizeMB / 10) * 100, 100)}%`,
              height: '100%',
              background: `linear-gradient(90deg, ${T.accent}, ${T.warn})`,
              transition: 'width .3s',
            }}
          />
        </div>
        <ProbeButton state={state.probe} pct={state.probePct} onClick={runProbe} />
        <button
          onClick={submit}
          style={{
            height: 44,
            borderRadius: 10,
            background: T.accent,
            color: T.accentInk,
            border: 'none',
            fontSize: 14,
            fontWeight: 700,
            letterSpacing: -0.1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            boxShadow: `0 4px 14px ${T.accent}33`,
            cursor: 'pointer',
          }}
        >
          <I.sparkle s={16} />
          Создать GIF
        </button>
      </div>
    </div>
  );
}

function ParamGroup({
  icon,
  label,
  value,
  children,
  badge,
}: {
  icon: React.ReactNode;
  label: string;
  value?: React.ReactNode;
  children: React.ReactNode;
  badge?: React.ReactNode;
}) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        padding: '14px 0',
        borderBottom: `1px solid ${T.border}`,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: T.textDim }}>
          <div style={{ color: T.accent }}>{icon}</div>
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: T.text,
              textTransform: 'uppercase',
              letterSpacing: 0.8,
            }}
          >
            {label}
          </span>
          {badge && (
            <span
              style={{
                fontSize: 9,
                fontFamily: T.mono,
                color: T.muted,
                padding: '1px 5px',
                background: T.surface3,
                borderRadius: 4,
                letterSpacing: 0.4,
              }}
            >
              {badge}
            </span>
          )}
        </div>
        {value !== undefined && (
          <div
            style={{
              fontFamily: T.mono,
              fontSize: 12,
              color: T.accent,
              fontVariantNumeric: 'tabular-nums',
              fontWeight: 600,
            }}
          >
            {value}
          </div>
        )}
      </div>
      {children}
    </div>
  );
}

function DimField({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div
      style={{
        flex: 1,
        height: 30,
        background: T.surface2,
        border: `1px solid ${T.border}`,
        borderRadius: 6,
        display: 'flex',
        alignItems: 'center',
        padding: '0 8px',
        gap: 4,
      }}
    >
      <span style={{ color: T.muted, fontFamily: T.mono, fontSize: 11 }}>{label}</span>
      <input
        type="number"
        value={value}
        onChange={(e) => {
          const n = Number(e.target.value);
          if (Number.isFinite(n) && n > 0) onChange(n);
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
        }}
      />
    </div>
  );
}

function TimeField({
  label,
  value,
  min = 0,
  max = 9999,
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  onChange: (v: number) => void;
}) {
  return (
    <div
      style={{
        flex: 1,
        padding: '6px 8px',
        borderRadius: 6,
        background: T.surface2,
        border: `1px solid ${T.border}`,
      }}
    >
      <div style={{ fontSize: 10, color: T.muted }}>{label}</div>
      <input
        type="number"
        step={0.1}
        min={min}
        max={max}
        value={value.toFixed(2)}
        onChange={(e) => {
          const n = Number(e.target.value);
          if (Number.isFinite(n)) onChange(Math.max(min, Math.min(max, n)));
        }}
        style={{
          width: '100%',
          background: 'transparent',
          border: 'none',
          outline: 'none',
          color: T.text,
          fontFamily: T.mono,
          fontSize: 12,
          padding: 0,
          fontVariantNumeric: 'tabular-nums',
        }}
      />
    </div>
  );
}
