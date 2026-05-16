'use client';
import React from 'react';
import { T } from '@/lib/tokens';
import { I } from '@/components/Icon';
import { fmtSize, fmtETA } from '@/lib/format';
import type { Job } from '@/lib/jobs';
import { DesktopSidebar } from './DesktopSidebar';
import Link from 'next/link';

type Props = { job: Job; onBackground: () => void; onCancel: () => void };

export function DesktopProcessing({ job, onBackground, onCancel }: Props) {
  const pct = job.pct;
  const done = job.stage === 'done';
  const error = job.stage === 'error';
  const elapsed = (job.finishedAt || Date.now()) - job.startedAt;
  const etaSec = pct > 5 && pct < 100 ? Math.max(1, ((elapsed / Math.max(1, pct)) * (100 - pct)) / 1000) : 0;
  const totalFrames = Math.max(1, Math.round(job.meta.fps * job.meta.duration));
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
        width: '100%',
        minHeight: '100vh',
        background: T.bg,
        color: T.text,
        fontFamily: T.font,
      }}
    >
      <DesktopSidebar active="converter" />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <div
          style={{
            height: 52,
            borderBottom: `1px solid ${T.border}`,
            padding: '0 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <div
              style={{
                padding: '5px 10px',
                borderRadius: 6,
                background: T.surface,
                border: `1px solid ${T.border}`,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 12,
                fontFamily: T.mono,
              }}
            >
              <I.film s={14} />
              <span>{job.meta.name}.gif</span>
              <span style={{ color: T.muted }}>·</span>
              <span style={{ color: T.muted }}>{job.meta.width}×{job.meta.height}</span>
              <span style={{ color: T.muted }}>·</span>
              <span style={{ color: T.muted }}>{job.meta.fps}fps</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={onBackground}
              style={{
                height: 30,
                padding: '0 14px',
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
              <I.arrowDown s={14} />
              Свернуть в фон
            </button>
            {!done && !error && (
              <button
                onClick={onCancel}
                style={{
                  height: 30,
                  padding: '0 14px',
                  borderRadius: 6,
                  fontSize: 12,
                  background: 'transparent',
                  color: T.danger,
                  border: `1px solid ${T.danger}40`,
                  cursor: 'pointer',
                }}
              >
                Отмена
              </button>
            )}
          </div>
        </div>

        <div
          style={{
            flex: 1,
            display: 'grid',
            gridTemplateColumns: '1.4fr 1fr',
            gap: 24,
            padding: 28,
            minHeight: 0,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div
              style={{
                position: 'relative',
                flex: 1,
                background: '#000',
                borderRadius: 14,
                overflow: 'hidden',
                border: `1px solid ${T.border}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {done && job.outputFile ? (
                <img
                  src={`/api/jobs/${job.id}/file`}
                  alt="result"
                  style={{ maxWidth: '100%', maxHeight: '100%', display: 'block' }}
                />
              ) : (
                <div
                  style={{
                    width: 96,
                    height: 96,
                    borderRadius: 48,
                    border: `4px solid ${T.accent}30`,
                    borderTopColor: T.accent,
                    animation: 'spin 1.1s linear infinite',
                  }}
                />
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
              <div
                style={{
                  position: 'absolute',
                  bottom: 14,
                  left: 14,
                  fontFamily: T.mono,
                  fontSize: 11,
                  color: T.text,
                  padding: '4px 10px',
                  background: 'rgba(0,0,0,0.65)',
                  backdropFilter: 'blur(8px)',
                  borderRadius: 6,
                  display: 'flex',
                  gap: 6,
                  alignItems: 'center',
                }}
              >
                <div
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: 3,
                    background: done ? T.accent : T.warn,
                    animation: done ? undefined : 'pulse 1s ease-in-out infinite',
                  }}
                />
                {done ? 'ГОТОВО' : 'ИДЁТ КОДИРОВАНИЕ'} · {job.meta.width}×{job.meta.height} · {job.meta.fps}fps
              </div>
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
                  gap: 16,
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
                <div style={{ flex: 1 }}>
                  <div style={{ fontFamily: T.mono, fontSize: 14, fontWeight: 600 }}>{job.outputFile}</div>
                  <div style={{ fontSize: 11, color: T.muted, fontFamily: T.mono }}>
                    {fmtSize(job.outputSize || 0)} · {((job.finishedAt! - job.startedAt) / 1000).toFixed(2)}s
                  </div>
                </div>
                <a
                  href={`/api/jobs/${job.id}/file?download=1`}
                  style={{
                    height: 38,
                    padding: '0 14px',
                    borderRadius: 8,
                    background: T.accent,
                    color: T.accentInk,
                    fontSize: 13,
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    textDecoration: 'none',
                  }}
                >
                  <I.download s={14} />
                  Скачать
                </a>
                <Link
                  href="/library"
                  style={{
                    height: 38,
                    padding: '0 14px',
                    borderRadius: 8,
                    background: T.surface2,
                    color: T.text,
                    border: `1px solid ${T.border}`,
                    fontSize: 13,
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    textDecoration: 'none',
                  }}
                >
                  <I.grid s={14} />В каталог
                </Link>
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
                  fontSize: 13,
                }}
              >
                {job.error || 'Ошибка кодирования'}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div style={{ textAlign: 'center', padding: '28px 0' }}>
              <div
                style={{
                  fontFamily: T.mono,
                  fontSize: 88,
                  fontWeight: 700,
                  lineHeight: 1,
                  letterSpacing: -3,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {pct}
                <span style={{ color: T.muted, fontSize: 48, marginLeft: 6 }}>%</span>
              </div>
              <div style={{ fontSize: 14, color: T.textDim, marginTop: 8 }}>{job.stageLabel}</div>
              {!done && !error && (
                <div style={{ fontFamily: T.mono, fontSize: 12, color: T.accent, marginTop: 8 }}>
                  осталось {fmtETA(etaSec)}
                </div>
              )}
            </div>

            <div style={{ height: 8, background: T.surface3, borderRadius: 4, overflow: 'hidden' }}>
              <div
                style={{
                  width: `${pct}%`,
                  height: '100%',
                  background: `linear-gradient(90deg, ${T.accentDim}, ${T.accent})`,
                  transition: 'width .2s',
                }}
              />
            </div>

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                background: T.surface,
                border: `1px solid ${T.border}`,
                borderRadius: 14,
                overflow: 'hidden',
              }}
            >
              {stages.map(([label, sub, st], i) => (
                <div
                  key={i}
                  style={{
                    padding: '14px 16px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    borderBottom: i < stages.length - 1 ? `1px solid ${T.border}` : 'none',
                  }}
                >
                  <div
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 12,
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
          </div>
        </div>
      </div>
    </div>
  );
}
