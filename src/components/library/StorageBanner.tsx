'use client';
import React from 'react';
import { T } from '@/lib/tokens';
import { I } from '@/components/Icon';
import { fmtSize } from '@/lib/format';
import { useJobs, type StorageInfo } from '@/lib/jobsContext';

function gb(b: number): string {
  if (b >= 1024 ** 3) return `${(b / 1024 ** 3).toFixed(2)} GB`;
  return `${(b / 1024 / 1024).toFixed(0)} MB`;
}

export function MobStorageBanner({ storage }: { storage: StorageInfo }) {
  const { runCleanup } = useJobs();
  const usedGB = storage.usedBytes / 1024 ** 3;
  const limitGB = storage.limitBytes / 1024 ** 3;
  const willFreeBytes = storage.cleanupCandidates.reduce((s, c) => s + c.outputSize, 0);
  const count = storage.cleanupCandidates.length;
  const limitPct = Math.max(0, Math.min(100, (storage.limitBytes / Math.max(1, storage.usedBytes)) * 100));
  const overPct = 100 - limitPct;

  return (
    <div
      style={{
        margin: '0 16px 16px',
        padding: '12px 14px',
        background: `linear-gradient(180deg, ${T.warn}12, ${T.warn}06)`,
        border: `1px solid ${T.warn}55`,
        borderRadius: 14,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
        <div
          style={{
            width: 32,
            height: 32,
            borderRadius: 8,
            flexShrink: 0,
            background: `${T.warn}22`,
            border: `1px solid ${T.warn}40`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: T.warn,
          }}
        >
          <I.warning s={18} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: T.text, marginBottom: 2 }}>Хранилище переполнено</div>
          <div style={{ fontSize: 11, color: T.textDim, lineHeight: 1.4 }}>
            <span style={{ fontFamily: T.mono, color: T.warn, fontWeight: 600 }}>{usedGB.toFixed(2)} GB</span>
            <span> из </span>
            <span style={{ fontFamily: T.mono, color: T.text }}>{limitGB.toFixed(1)} GB</span>
            {willFreeBytes > 0 && (
              <>
                <span> · авто-очистка освободит </span>
                <span style={{ fontFamily: T.mono, color: T.accent, fontWeight: 600 }}>{gb(willFreeBytes)}</span>
              </>
            )}
          </div>
        </div>
      </div>

      <div style={{ position: 'relative', height: 6, background: T.surface3, borderRadius: 3, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${limitPct}%`, background: T.warn }} />
        <div
          style={{
            position: 'absolute',
            left: `${limitPct}%`,
            top: 0,
            bottom: 0,
            width: `${overPct}%`,
            background: T.danger,
          }}
        />
      </div>
      <div style={{ position: 'relative', height: 12, marginTop: -2 }}>
        <div
          style={{
            position: 'absolute',
            left: `calc(${limitPct}% - 1px)`,
            top: -8,
            height: 12,
            width: 2,
            background: T.text,
            borderRadius: 1,
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: `calc(${limitPct}% - 14px)`,
            top: 2,
            fontSize: 9,
            fontFamily: T.mono,
            color: T.muted,
            whiteSpace: 'nowrap',
          }}
        >
          лимит {limitGB.toFixed(1)}
        </div>
      </div>

      {count > 0 && (
        <button
          onClick={runCleanup}
          style={{
            height: 36,
            borderRadius: 8,
            background: T.warn,
            color: '#1a1100',
            border: 'none',
            fontSize: 12,
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            marginTop: 4,
            cursor: 'pointer',
          }}
        >
          <I.trash s={14} />
          Освободить {gb(willFreeBytes)} · {count} GIF
        </button>
      )}
    </div>
  );
}

export function DeskStorageBanner({ storage }: { storage: StorageInfo }) {
  const { runCleanup, jobs } = useJobs();
  const usedGB = storage.usedBytes / 1024 ** 3;
  const limitGB = storage.limitBytes / 1024 ** 3;
  const willFreeBytes = storage.cleanupCandidates.reduce((s, c) => s + c.outputSize, 0);
  const count = storage.cleanupCandidates.length;
  const limitPct = Math.max(0, Math.min(100, (storage.limitBytes / Math.max(1, storage.usedBytes)) * 100));
  const overPct = 100 - limitPct;
  // Resolve thumbnails for the first few victims so the user sees what goes.
  const previewIds = storage.cleanupCandidates.slice(0, 5).map((c) => c.id);

  return (
    <div
      style={{
        padding: '16px 18px',
        background: `linear-gradient(180deg, ${T.warn}14, ${T.warn}06)`,
        border: `1px solid ${T.warn}55`,
        borderRadius: 12,
        display: 'flex',
        gap: 18,
        alignItems: 'flex-start',
      }}
    >
      <div
        style={{
          width: 38,
          height: 38,
          borderRadius: 9,
          flexShrink: 0,
          background: `${T.warn}22`,
          border: `1px solid ${T.warn}40`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: T.warn,
        }}
      >
        <I.warning s={20} />
      </div>

      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div>
          <div style={{ fontSize: 14, fontWeight: 700, color: T.text }}>
            Хранилище переполнено · превышен лимит {limitGB.toFixed(1)} GB
          </div>
          {count > 0 ? (
            <div style={{ fontSize: 12, color: T.textDim, marginTop: 4, lineHeight: 1.5 }}>
              При следующей конвертации будут{' '}
              <b style={{ color: T.warn }}>автоматически удалены</b> {count} самых старых GIF
              суммарным размером{' '}
              <span style={{ fontFamily: T.mono, color: T.accent, fontWeight: 600 }}>{gb(willFreeBytes)}</span>.
            </div>
          ) : (
            <div style={{ fontSize: 12, color: T.textDim, marginTop: 4 }}>Освободите файлы вручную или увеличьте лимит.</div>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ flex: 1, position: 'relative', height: 8, background: T.surface3, borderRadius: 4, overflow: 'visible' }}>
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                bottom: 0,
                width: `${limitPct}%`,
                background: T.warn,
                borderRadius: '4px 0 0 4px',
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: `${limitPct}%`,
                top: 0,
                bottom: 0,
                width: `${overPct}%`,
                background: T.danger,
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: `${limitPct}%`,
                top: -4,
                bottom: -4,
                width: 2,
                background: T.text,
                borderRadius: 1,
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  bottom: -18,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  fontSize: 9,
                  fontFamily: T.mono,
                  color: T.text,
                  whiteSpace: 'nowrap',
                  fontWeight: 600,
                }}
              >
                лимит {limitGB.toFixed(1)}
              </div>
            </div>
          </div>
          <div
            style={{
              fontFamily: T.mono,
              fontSize: 13,
              color: T.warn,
              fontWeight: 700,
              fontVariantNumeric: 'tabular-nums',
              minWidth: 110,
              textAlign: 'right',
            }}
          >
            {usedGB.toFixed(2)} / {limitGB.toFixed(1)} GB
          </div>
        </div>

        {count > 0 && (
          <div
            style={{
              display: 'flex',
              gap: 8,
              alignItems: 'center',
              padding: '8px 10px',
              borderRadius: 8,
              background: T.surface,
              border: `1px solid ${T.border}`,
            }}
          >
            <span
              style={{
                fontSize: 10,
                color: T.muted,
                fontWeight: 700,
                letterSpacing: 0.5,
                textTransform: 'uppercase',
              }}
            >
              К удалению
            </span>
            <div style={{ display: 'flex', gap: 4, flex: 1 }}>
              {previewIds.map((id) => (
                <div
                  key={id}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 5,
                    overflow: 'hidden',
                    border: `1px solid ${T.border}`,
                    flexShrink: 0,
                    position: 'relative',
                    background: '#000',
                  }}
                >
                  <img
                    src={`/api/jobs/${id}/thumb`}
                    alt=""
                    loading="lazy"
                    style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'brightness(0.6)' }}
                  />
                </div>
              ))}
              {count > previewIds.length && (
                <div
                  style={{
                    height: 28,
                    padding: '0 8px',
                    borderRadius: 5,
                    background: T.surface2,
                    border: `1px solid ${T.border}`,
                    display: 'flex',
                    alignItems: 'center',
                    fontSize: 11,
                    fontFamily: T.mono,
                    color: T.textDim,
                  }}
                >
                  +{count - previewIds.length}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {count > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flexShrink: 0 }}>
          <button
            onClick={runCleanup}
            style={{
              height: 34,
              padding: '0 14px',
              borderRadius: 8,
              background: T.warn,
              color: '#1a1100',
              border: 'none',
              fontSize: 12,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              cursor: 'pointer',
            }}
          >
            <I.trash s={14} />
            Освободить {gb(willFreeBytes)}
          </button>
        </div>
      )}
    </div>
  );
}
