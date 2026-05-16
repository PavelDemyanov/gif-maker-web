'use client';
import React from 'react';
import { T } from '@/lib/tokens';
import { I } from '@/components/Icon';
import { fmtSize, fmtETA } from '@/lib/format';
import type { Job } from '@/lib/jobs';
import Link from 'next/link';

type Props = {
  job: Job;
  onBackground: () => void;
  onCancel: () => void;
};

export function MobileProcessing({ job, onBackground, onCancel }: Props) {
  const pct = job.pct;
  const done = job.stage === 'done';
  const error = job.stage === 'error';
  const elapsed = (job.finishedAt || Date.now()) - job.startedAt;
  const etaSec = pct > 5 && pct < 100 ? Math.max(1, ((elapsed / Math.max(1, pct)) * (100 - pct)) / 1000) : 0;
  const totalFrames = Math.max(1, Math.round(job.meta.fps * job.meta.duration));
  const currentFrame = Math.min(totalFrames, Math.round((pct / 100) * totalFrames));
  const stages: Array<[string, string, 'done' | 'work' | 'wait']> = [
    ['Извлечение кадров', `${totalFrames} кадров`, pct >= 5 ? 'done' : 'work'],
    [`Масштабирование ${job.meta.width}×${job.meta.height}`, 'lanczos', pct >= 20 ? 'done' : pct >= 5 ? 'work' : 'wait'],
    [`Квантование палитры`, `${job.meta.colors} цветов`, pct >= 60 ? 'done' : pct >= 20 ? 'work' : 'wait'],
    ['LZW кодирование', '—', pct >= 95 ? 'done' : pct >= 60 ? 'work' : 'wait'],
    ['Финализация GIF', '—', done ? 'done' : pct >= 95 ? 'work' : 'wait'],
  ];

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: '100vh',
        background: T.bg,
        color: T.text,
        fontFamily: T.font,
      }}
    >
      <div
        style={{
          padding: 'max(16px, env(safe-area-inset-top)) 16px 12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <button
          onClick={onBackground}
          style={{
            height: 36,
            padding: '0 12px',
            borderRadius: 10,
            background: T.surface2,
            border: `1px solid ${T.border}`,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            color: T.text,
            fontSize: 13,
            fontWeight: 500,
            cursor: 'pointer',
          }}
        >
          <I.arrowDown s={14} />
          В фон
        </button>
        {!done && !error && (
          <div
            style={{
              fontFamily: T.mono,
              fontSize: 12,
              color: T.accent,
              padding: '6px 10px',
              background: `${T.accent}15`,
              borderRadius: 8,
              border: `1px solid ${T.accent}40`,
            }}
          >
            осталось {fmtETA(etaSec)}
          </div>
        )}
        {done && (
          <div
            style={{
              fontFamily: T.mono,
              fontSize: 12,
              color: T.accent,
              padding: '6px 10px',
              background: `${T.accent}15`,
              borderRadius: 8,
              border: `1px solid ${T.accent}40`,
            }}
          >
            готово
          </div>
        )}
      </div>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '0 16px', gap: 24 }}>
        <div style={{ position: 'relative', marginTop: 20 }}>
          <div
            style={{
              width: '100%',
              aspectRatio: '4/3',
              borderRadius: 16,
              overflow: 'hidden',
              background: `linear-gradient(135deg, #1c1c1c 0%, #141414 100%)`,
              position: 'relative',
              border: `1px solid ${T.border}`,
            }}
          >
            {done && job.outputFile && (
              <img
                src={`/api/jobs/${job.id}/file`}
                alt="result"
                style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
              />
            )}
            {!done && (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: T.muted,
                  fontSize: 12,
                  fontFamily: T.mono,
                }}
              >
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 24,
                    border: `3px solid ${T.accent}30`,
                    borderTopColor: T.accent,
                    animation: 'spin 1s linear infinite',
                  }}
                />
              </div>
            )}
            {!done && (
              <>
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    bottom: 0,
                    left: `${pct}%`,
                    width: 2,
                    background: T.accent,
                    boxShadow: `0 0 20px ${T.accent}`,
                    transition: 'left .3s',
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    bottom: 0,
                    left: 0,
                    width: `${pct}%`,
                    background: `linear-gradient(90deg, transparent 0%, ${T.accent}10 100%)`,
                  }}
                />
              </>
            )}
            {!done && (
              <div
                style={{
                  position: 'absolute',
                  bottom: 12,
                  left: 12,
                  right: 12,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontFamily: T.mono,
                  fontSize: 11,
                  color: T.text,
                }}
              >
                <div style={{ padding: '3px 8px', background: 'rgba(0,0,0,0.6)', borderRadius: 6, backdropFilter: 'blur(8px)' }}>
                  кадр {currentFrame} / {totalFrames}
                </div>
                <div style={{ padding: '3px 8px', background: 'rgba(0,0,0,0.6)', borderRadius: 6, backdropFilter: 'blur(8px)' }}>
                  {job.meta.width}×{job.meta.height}
                </div>
              </div>
            )}
          </div>
        </div>

        <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div
            style={{
              fontFamily: T.mono,
              fontSize: 64,
              fontWeight: 700,
              color: T.text,
              lineHeight: 1,
              letterSpacing: -2,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {pct}
            <span style={{ color: T.muted, fontSize: 36, marginLeft: 4 }}>%</span>
          </div>
          <div style={{ fontSize: 14, color: T.textDim, fontWeight: 500 }}>{job.stageLabel}</div>
        </div>

        <div style={{ height: 8, background: T.surface3, borderRadius: 4, overflow: 'hidden' }}>
          <div
            style={{
              width: `${pct}%`,
              height: '100%',
              background: `linear-gradient(90deg, ${T.accentDim}, ${T.accent})`,
              borderRadius: 4,
              transition: 'width .2s',
            }}
          />
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 0,
            background: T.surface,
            borderRadius: 14,
            border: `1px solid ${T.border}`,
            overflow: 'hidden',
          }}
        >
          {stages.map(([label, sub, st], i) => (
            <div
              key={i}
              style={{
                padding: '12px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                borderBottom: i < stages.length - 1 ? `1px solid ${T.border}` : 'none',
              }}
            >
              <div
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 11,
                  flexShrink: 0,
                  background: st === 'done' ? T.accent : st === 'work' ? 'transparent' : T.surface3,
                  border: st === 'work' ? `2px solid ${T.accent}` : 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: T.accentInk,
                }}
              >
                {st === 'done' && <I.check s={14} />}
                {st === 'work' && (
                  <div
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 4,
                      background: T.accent,
                      animation: 'pulse 1s ease-in-out infinite',
                    }}
                  />
                )}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 500, color: st === 'wait' ? T.muted : T.text }}>{label}</div>
                <div style={{ fontSize: 11, color: T.muted, fontFamily: T.mono, marginTop: 1 }}>{sub}</div>
              </div>
            </div>
          ))}
        </div>

        {done && job.outputFile && (
          <div
            style={{
              padding: 16,
              background: T.surface,
              borderRadius: 14,
              border: `1px solid ${T.accent}55`,
              display: 'flex',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 10,
                background: `${T.accent}15`,
                border: `1px solid ${T.accent}40`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: T.accent,
              }}
            >
              <I.check s={22} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontFamily: T.mono, fontSize: 13, fontWeight: 600 }}>{job.outputFile}</div>
              <div style={{ fontSize: 11, color: T.muted, fontFamily: T.mono }}>
                {fmtSize(job.outputSize || 0)} · {((job.finishedAt! - job.startedAt) / 1000).toFixed(1)}s
              </div>
            </div>
          </div>
        )}

        {error && (
          <div
            style={{
              padding: 16,
              background: T.surface,
              borderRadius: 14,
              border: `1px solid ${T.danger}55`,
              color: T.danger,
              fontFamily: T.mono,
              fontSize: 12,
            }}
          >
            {job.error || 'Ошибка кодирования'}
          </div>
        )}

        <div style={{ flex: 1 }} />
      </div>

      <div
        style={{
          padding: '12px 16px max(22px, env(safe-area-inset-bottom))',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          background: T.surface,
          borderTop: `1px solid ${T.border}`,
        }}
      >
        {!done && !error && (
          <>
            <div
              style={{
                fontSize: 11,
                color: T.muted,
                textAlign: 'center',
                fontFamily: T.mono,
                letterSpacing: 0.3,
                marginBottom: 2,
              }}
            >
              Можно свернуть и продолжить позже — задание идёт на сервере
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                onClick={onCancel}
                style={{
                  flex: 1,
                  height: 48,
                  borderRadius: 12,
                  background: 'transparent',
                  color: T.danger,
                  border: `1px solid ${T.danger}40`,
                  fontSize: 14,
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  cursor: 'pointer',
                }}
              >
                <I.close s={14} />
                Отмена
              </button>
              <button
                onClick={onBackground}
                style={{
                  flex: 2,
                  height: 48,
                  borderRadius: 12,
                  background: T.accent,
                  color: T.accentInk,
                  border: 'none',
                  fontSize: 15,
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  boxShadow: `0 4px 12px ${T.accent}33`,
                  cursor: 'pointer',
                }}
              >
                <I.arrowDown s={16} />
                Свернуть в фон
              </button>
            </div>
          </>
        )}
        {done && job.outputFile && (
          <div style={{ display: 'flex', gap: 8 }}>
            <Link
              href="/library"
              style={{
                flex: 1,
                height: 48,
                borderRadius: 12,
                background: T.surface2,
                color: T.text,
                border: `1px solid ${T.border}`,
                fontSize: 14,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                textDecoration: 'none',
              }}
            >
              <I.grid s={14} />
              В каталог
            </Link>
            <a
              href={`/api/jobs/${job.id}/file?download=1`}
              style={{
                flex: 2,
                height: 48,
                borderRadius: 12,
                background: T.accent,
                color: T.accentInk,
                border: 'none',
                fontSize: 15,
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                boxShadow: `0 4px 12px ${T.accent}33`,
                textDecoration: 'none',
              }}
            >
              <I.download s={16} />
              Скачать GIF
            </a>
          </div>
        )}
        {error && (
          <button
            onClick={onCancel}
            style={{
              height: 48,
              borderRadius: 12,
              background: T.surface2,
              color: T.text,
              border: `1px solid ${T.border}`,
              fontSize: 14,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Закрыть
          </button>
        )}
      </div>
    </div>
  );
}
