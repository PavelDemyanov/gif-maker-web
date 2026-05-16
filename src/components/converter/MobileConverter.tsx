'use client';
import React, { useRef, useState } from 'react';
import { T } from '@/lib/tokens';
import { I } from '@/components/Icon';
import { Chip, Slider, Toggle, Card } from '@/components/Primitives';
import { PreviewVideo } from './PreviewVideo';
import { TrimTrack } from './TrimTrack';
import { PaletteSample } from './PaletteSample';
import { fmtSize } from '@/lib/format';
import {
  MobIconBtn,
  ProbeButton,
  SizeBadge,
  SizeMeter,
  zoneFor,
  RESOLUTION_PRESETS,
  FPS_PRESETS,
  COLOR_PRESETS,
  ASPECT_PRESETS,
  aspectCropRect,
  aspectPctRatio,
} from './Shared';
import type { ConverterState } from './Converter';
import { useJobs } from '@/lib/jobsContext';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

type Props = {
  state: ConverterState;
  dims: { w: number; h: number };
  update: <K extends keyof ConverterState>(k: K, v: ConverterState[K]) => void;
  setMany: (patch: Partial<ConverterState>) => void;
  runProbe: () => void;
  submit: () => void;
};

export function MobileConverter({ state, dims, update, setMany, runProbe, submit }: Props) {
  const { activeJobs } = useJobs();
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [playhead, setPlayhead] = useState(0);
  const showBgJob = activeJobs.length > 0;
  const bgJob = activeJobs[0];

  const sizeBytes = state.probe === 'measured' && state.measuredSize ? state.measuredSize : state.estimatedSize;
  const sizeMB = sizeBytes / 1024 / 1024;
  const estMB = state.estimatedSize / 1024 / 1024;
  const isMeasured = state.probe === 'measured';
  const isRunning = state.probe === 'running';
  const zone = zoneFor(sizeMB);
  const dur = state.trimEnd - state.trimStart;
  const totalFrames = Math.max(1, Math.round(state.fps * dur));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', background: T.bg, color: T.text, fontFamily: T.font }}>
      <MobAppBar
        title="GIF Maker"
        sub={`${state.video!.displayName} · ${fmtSize(state.video!.sizeBytes)}`}
        leading={
          <MobIconBtn
            icon={<I.folder s={18} />}
            onClick={() => {
              if (confirm('Загрузить другое видео?')) location.reload();
            }}
          />
        }
        trailing={
          <>
            <Link href="/library">
              <MobIconBtn icon={<I.grid s={18} />} />
            </Link>
            <MobIconBtn icon={<I.settings s={18} />} />
          </>
        }
      />

      <div style={{ flex: 1, padding: '0 16px', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <PreviewVideo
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
          videoRef={videoRef}
          onTimeChange={setPlayhead}
          cropRect={state.crop}
          cropEditable={state.crop !== null}
          cropAspectLock={
            state.crop && state.aspect !== 'free'
              ? aspectPctRatio(state.aspect, state.video!.width, state.video!.height)
              : null
          }
          onCropChange={(c) => setMany({ crop: c, probe: 'idle' })}
        />

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <I.scissors s={14} />
              <span style={{ fontSize: 11, fontWeight: 600, color: T.textDim, letterSpacing: 0.4, textTransform: 'uppercase' }}>
                Обрезка
              </span>
            </div>
            <div style={{ fontFamily: T.mono, fontSize: 12, fontVariantNumeric: 'tabular-nums' }}>
              <span style={{ color: T.accent }}>{dur.toFixed(2)}s</span>
              <span style={{ color: T.muted }}> / {state.video!.durationSec.toFixed(2)}s</span>
            </div>
          </div>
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
          />
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <ToggleRow
            label="Реверс"
            icon={<I.reverse s={18} />}
            on={state.reverse}
            onChange={(v) => update('reverse', v)}
          />
          <ToggleRow
            label="Boomerang"
            icon={
              <svg width="18" height="18" viewBox="0 0 20 20" fill="none">
                <path d="M3 10 Q5 5 8 10 T13 10 T18 10" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" />
              </svg>
            }
            on={state.boomerang}
            onChange={(v) => update('boomerang', v)}
          />
        </div>

        <Card>
          <ParamHeader icon={<I.resolution s={16} />} label="Разрешение" value={`${dims.w} × ${dims.h}`} />
          <div style={{ display: 'flex', gap: 6, overflowX: 'auto', margin: '0 -16px', padding: '0 16px' }}>
            {RESOLUTION_PRESETS.map((p) => {
              const tooLarge = p.h > state.video!.height;
              return (
                <Chip
                  key={p.id}
                  mono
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
              active={state.customResolution}
              onClick={() =>
                setMany({ customResolution: true, customW: dims.w, customH: dims.h, probe: 'idle' })
              }
            >
              Custom
            </Chip>
          </div>
          {state.customResolution && (
            <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
              <NumberField label="W" value={state.customW} onChange={(v) => update('customW', v)} />
              <div style={{ alignSelf: 'center', color: T.muted }}>×</div>
              <NumberField label="H" value={state.customH} onChange={(v) => update('customH', v)} />
            </div>
          )}
        </Card>

        <Card>
          <ParamHeader
            icon={<I.fps s={16} />}
            label="Частота кадров"
            value={`${state.fps} fps`}
          />
          <div style={{ display: 'flex', gap: 6, overflowX: 'auto', margin: '0 -16px', padding: '0 16px' }}>
            {FPS_PRESETS.map((v) => {
              const tooHigh = v > state.video!.fps;
              return (
                <Chip
                  key={v}
                  mono
                  active={state.fps === v}
                  disabled={tooHigh}
                  onClick={tooHigh ? undefined : () => update('fps', v)}
                >
                  {v}
                </Chip>
              );
            })}
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginTop: 8,
              fontFamily: T.mono,
              fontSize: 11,
              color: T.muted,
            }}
          >
            <span>{totalFrames} кадров · источник {Math.round(state.video!.fps)} fps</span>
            <span>~{dur.toFixed(1)} сек</span>
          </div>
        </Card>

        <Card>
          <ParamHeader
            icon={<I.palette s={16} />}
            label="Палитра"
            value={`${state.colors} цветов`}
          />
          <div style={{ display: 'flex', gap: 6, overflowX: 'auto', margin: '0 -16px', padding: '0 16px' }}>
            {COLOR_PRESETS.map((v) => (
              <Chip
                key={v}
                mono
                active={state.colors === v}
                onClick={() => setMany({ colors: v, probe: 'idle' })}
              >
                {v}
              </Chip>
            ))}
          </div>
          <div style={{ marginTop: 10 }}>
            <PaletteSample videoRef={videoRef} colors={state.colors} currentTime={playhead} height={18} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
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
        </Card>

        <Card>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', color: T.textDim }}>
              <I.crop s={16} />
              <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: 0.5, textTransform: 'uppercase' }}>
                Кадрирование
              </span>
              <span
                style={{
                  fontSize: 9,
                  fontFamily: T.mono,
                  color: state.crop ? T.accent : T.muted,
                  padding: '1px 5px',
                  background: state.crop ? `${T.accent}20` : T.surface3,
                  borderRadius: 4,
                  letterSpacing: 0.4,
                }}
              >
                {state.crop ? 'ВКЛ' : 'ВЫКЛ'}
              </span>
            </div>
            <div style={{ fontFamily: T.mono, fontSize: 13, color: T.text, fontVariantNumeric: 'tabular-nums' }}>
              {state.crop
                ? state.aspect === 'free'
                  ? `${Math.round(state.crop.w * 100)}×${Math.round(state.crop.h * 100)}%`
                  : state.aspect
                : '—'}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6, overflowX: 'auto', margin: '0 -16px', padding: '0 16px' }}>
            {ASPECT_PRESETS.map((a) => {
              const isActive = state.crop !== null && state.aspect === a.id;
              return (
                <Chip
                  key={a.id}
                  mono
                  active={isActive}
                  onClick={() => {
                    if (isActive) {
                      setMany({ crop: null, probe: 'idle' });
                    } else if (a.id === 'free') {
                      setMany({
                        aspect: 'free',
                        crop: state.crop ?? { x: 0.1, y: 0.1, w: 0.8, h: 0.8 },
                        probe: 'idle',
                      });
                    } else {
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
          <div style={{ fontSize: 10, color: T.muted, fontFamily: T.mono, marginTop: 8, lineHeight: 1.4 }}>
            {state.crop
              ? state.aspect === 'free'
                ? 'Тяните за углы и центр рамки на превью'
                : 'Тяните за центр — соотношение сохранится'
              : 'Выберите соотношение, чтобы включить кадрирование'}
          </div>
        </Card>

        <Card>
          <ParamHeader
            icon={<I.sparkle s={16} />}
            label="Качество сжатия"
            value={`${Math.round(state.quality * 100)}%`}
          />
          <Slider
            value={Math.round(state.quality * 100)}
            min={20}
            max={100}
            onChange={(v) => setMany({ quality: v / 100, probe: 'idle' })}
          />
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginTop: 6,
              fontFamily: T.mono,
              fontSize: 10,
              color: T.muted,
            }}
          >
            <span>меньше</span>
            <span>лучше</span>
          </div>
        </Card>

        <div style={{ height: 8 }} />
      </div>

      {showBgJob && bgJob && (
        <div
          style={{
            margin: '0 12px 10px',
            padding: '10px 12px',
            background: T.surface,
            borderRadius: 14,
            border: `1px solid ${T.accent}44`,
            boxShadow: `0 8px 20px rgba(0,0,0,0.4), 0 0 0 4px ${T.accent}06`,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            cursor: 'pointer',
          }}
          onClick={() => router.push('/library')}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 30,
                height: 30,
                borderRadius: 8,
                background: `${T.accent}15`,
                border: `1px solid ${T.accent}40`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: T.accent,
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: 6,
                  border: `2px solid ${T.accent}55`,
                  borderTopColor: T.accent,
                  animation: 'spin 0.9s linear infinite',
                }}
              />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontSize: 12,
                  fontFamily: T.mono,
                  color: T.text,
                  fontWeight: 600,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {bgJob.meta.name}.gif
              </div>
              <div
                style={{
                  fontSize: 10,
                  color: T.muted,
                  fontFamily: T.mono,
                  marginTop: 1,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {bgJob.stageLabel} · {bgJob.pct}%
              </div>
            </div>
            <div
              style={{
                padding: '5px 10px',
                borderRadius: 8,
                fontSize: 11,
                fontWeight: 600,
                color: T.accent,
                background: `${T.accent}15`,
                border: `1px solid ${T.accent}40`,
              }}
            >
              Открыть
            </div>
          </div>
          <div style={{ height: 3, background: T.surface3, borderRadius: 2, overflow: 'hidden' }}>
            <div
              style={{
                width: `${bgJob.pct}%`,
                height: '100%',
                background: `linear-gradient(90deg, ${T.accentDim}, ${T.accent})`,
                transition: 'width .2s',
              }}
            />
          </div>
        </div>
      )}

      <div
        style={{
          background: T.surface,
          borderTop: `1px solid ${T.border}`,
          padding: '12px 16px max(22px, env(safe-area-inset-bottom))',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          position: 'sticky',
          bottom: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div
              style={{
                fontSize: 10,
                color: T.muted,
                fontWeight: 700,
                letterSpacing: 0.6,
                textTransform: 'uppercase',
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <span>Размер</span>
              <SizeBadge state={state.probe} />
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 4 }}>
              <div
                style={{
                  fontFamily: T.mono,
                  fontSize: 30,
                  fontWeight: 700,
                  color: T.text,
                  lineHeight: 1,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {isMeasured ? '' : '~'}
                {sizeMB.toFixed(2)}
              </div>
              <div style={{ fontFamily: T.mono, fontSize: 13, color: T.muted }}>MB</div>
              {isMeasured && (
                <div style={{ fontFamily: T.mono, fontSize: 11, color: T.muted, marginLeft: 4 }}>
                  <span style={{ textDecoration: 'line-through' }}>~{estMB.toFixed(2)}</span>
                </div>
              )}
            </div>
          </div>
          <div
            style={{
              padding: '4px 10px',
              borderRadius: 999,
              background: `${zone.color}22`,
              color: zone.color,
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: 0.3,
              border: `1px solid ${zone.color}55`,
            }}
          >
            {zone.label}
          </div>
        </div>

        <SizeMeter sizeMB={sizeMB} />

        <ProbeButton state={state.probe} pct={state.probePct} onClick={runProbe} />

        <button
          onClick={submit}
          style={{
            height: 52,
            borderRadius: 14,
            background: T.accent,
            color: T.accentInk,
            border: 'none',
            fontSize: 16,
            fontWeight: 700,
            letterSpacing: -0.2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            boxShadow: `0 6px 18px ${T.accent}33`,
            cursor: 'pointer',
          }}
        >
          <I.sparkle s={18} />
          Создать GIF
        </button>
      </div>
    </div>
  );
}

function MobAppBar({
  title,
  sub,
  leading,
  trailing,
}: {
  title: string;
  sub?: string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
}) {
  return (
    <div
      style={{
        paddingTop: 'max(20px, env(safe-area-inset-top))',
        padding: '20px 16px 12px',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>{leading}</div>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>{trailing}</div>
      </div>
      <div>
        <div style={{ fontSize: 28, fontWeight: 700, color: T.text, letterSpacing: -0.6, lineHeight: 1.1 }}>{title}</div>
        {sub && (
          <div
            style={{
              fontSize: 13,
              color: T.muted,
              marginTop: 4,
              fontFamily: T.mono,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {sub}
          </div>
        )}
      </div>
    </div>
  );
}

function ToggleRow({
  label,
  icon,
  on,
  onChange,
}: {
  label: string;
  icon: React.ReactNode;
  on: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div
      style={{
        flex: 1,
        padding: '10px 12px',
        borderRadius: 12,
        background: T.surface,
        border: `1px solid ${T.border}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        cursor: 'pointer',
      }}
      onClick={() => onChange(!on)}
    >
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        {icon}
        <span style={{ fontSize: 14, fontWeight: 500 }}>{label}</span>
      </div>
      <Toggle on={on} />
    </div>
  );
}

function ParamHeader({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', color: T.textDim }}>
        {icon}
        <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: 0.5, textTransform: 'uppercase' }}>{label}</span>
      </div>
      <div style={{ fontFamily: T.mono, fontSize: 13, color: T.text, fontVariantNumeric: 'tabular-nums' }}>{value}</div>
    </div>
  );
}

function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div
      style={{
        flex: 1,
        height: 36,
        background: T.surface2,
        border: `1px solid ${T.border}`,
        borderRadius: 8,
        display: 'flex',
        alignItems: 'center',
        padding: '0 10px',
        gap: 6,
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
          fontSize: 13,
          textAlign: 'right',
        }}
      />
    </div>
  );
}
