'use client';
import React from 'react';
import Link from 'next/link';
import { T } from '@/lib/tokens';
import { I, type IconName } from '@/components/Icon';
import { useJobs } from '@/lib/jobsContext';
import { fmtETA, fmtSize } from '@/lib/format';
import { useRouter } from 'next/navigation';

export function DesktopSidebar({ active }: { active: 'converter' | 'catalog' | 'settings' }) {
  const { activeJobs, jobs, storage } = useJobs();
  const router = useRouter();
  const doneJobs = jobs
    .filter((j) => j.stage === 'done' && j.outputFile)
    .sort((a, b) => (b.finishedAt ?? 0) - (a.finishedAt ?? 0));
  const storageBytes = storage?.usedBytes ?? doneJobs.reduce((s, j) => s + (j.outputSize ?? 0), 0);
  const limitBytes = storage?.limitBytes ?? 5 * 1024 ** 3;
  const limitGB = limitBytes / 1024 ** 3;
  const over = storageBytes > limitBytes;
  const usedLabel =
    storageBytes >= 1024 ** 3 ? `${(storageBytes / 1024 ** 3).toFixed(2)} GB` : `${(storageBytes / 1024 / 1024).toFixed(0)} MB`;

  return (
    <div
      style={{
        width: 220,
        background: T.bg,
        borderRight: `1px solid ${T.border}`,
        display: 'flex',
        flexDirection: 'column',
        flexShrink: 0,
        height: '100vh',
        position: 'sticky',
        top: 0,
        overflow: 'auto',
      }}
    >
      <Link
        href="/"
        style={{
          padding: '18px 16px',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          borderBottom: `1px solid ${T.border}`,
          textDecoration: 'none',
          color: T.text,
        }}
      >
        <div
          style={{
            width: 30,
            height: 30,
            borderRadius: 8,
            background: T.accent,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: T.accentInk,
            fontWeight: 800,
            fontSize: 14,
            fontFamily: T.mono,
          }}
        >
          G
        </div>
        <div>
          <div style={{ fontSize: 14, fontWeight: 700, letterSpacing: -0.2 }}>GIF Maker</div>
          <div style={{ fontSize: 10, color: T.muted, fontFamily: T.mono, letterSpacing: 0.5 }}>v1.0.0 · ffmpeg</div>
        </div>
      </Link>

      <div style={{ padding: 8, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <NavItem icon="sparkle" label="Конвертер" id="converter" active={active === 'converter'} href="/" />
        <NavItem
          icon="grid"
          label="Мои GIF"
          id="catalog"
          active={active === 'catalog'}
          href="/library"
          badge={doneJobs.length > 0 ? String(doneJobs.length) : undefined}
        />
      </div>

      {activeJobs.length > 0 && (
        <div style={{ padding: '12px 12px 8px' }}>
          <div
            style={{
              fontSize: 10,
              color: T.accent,
              textTransform: 'uppercase',
              letterSpacing: 0.8,
              fontWeight: 700,
              padding: '0 4px 8px',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <div
              style={{
                width: 6,
                height: 6,
                borderRadius: 3,
                background: T.accent,
                animation: 'pulse 1s ease-in-out infinite',
              }}
            />
            В работе · {activeJobs.length}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {activeJobs.slice(0, 3).map((j) => {
              const elapsed = Date.now() - j.startedAt;
              const etaSec = j.pct > 5 ? ((elapsed / Math.max(1, j.pct)) * (100 - j.pct)) / 1000 : 0;
              return (
                <div
                  key={j.id}
                  onClick={() => router.push('/library')}
                  style={{
                    padding: 8,
                    borderRadius: 8,
                    background: T.surface,
                    border: `1px solid ${T.accent}33`,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: 5,
                        overflow: 'hidden',
                        flexShrink: 0,
                        border: `1px solid ${T.border}`,
                        position: 'relative',
                        background: T.surface3,
                      }}
                    >
                      <div
                        style={{
                          position: 'absolute',
                          inset: 0,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: T.accent,
                          fontSize: 10,
                          fontFamily: T.mono,
                          fontWeight: 700,
                        }}
                      >
                        {j.pct}%
                      </div>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          fontSize: 11,
                          color: T.text,
                          fontFamily: T.mono,
                          fontWeight: 600,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {j.meta.name}
                      </div>
                      <div
                        style={{
                          fontSize: 9,
                          color: T.muted,
                          fontFamily: T.mono,
                          fontVariantNumeric: 'tabular-nums',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {j.stageLabel} · {j.pct}%
                      </div>
                    </div>
                    <div
                      style={{
                        fontFamily: T.mono,
                        fontSize: 10,
                        color: T.accent,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {fmtETA(etaSec)}
                    </div>
                  </div>
                  <div style={{ height: 2, background: T.surface3, borderRadius: 1, overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${j.pct}%`,
                        height: '100%',
                        background: `linear-gradient(90deg, ${T.accentDim}, ${T.accent})`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div style={{ padding: '16px 12px 8px' }}>
        <div
          style={{
            fontSize: 10,
            color: T.muted,
            textTransform: 'uppercase',
            letterSpacing: 0.8,
            fontWeight: 700,
            padding: '0 4px 8px',
          }}
        >
          Недавние
        </div>
        {doneJobs.length === 0 ? (
          <div
            style={{
              padding: '14px 8px',
              fontSize: 11,
              color: T.muted,
              fontFamily: T.mono,
              lineHeight: 1.4,
            }}
          >
            Пусто. Первый созданный GIF появится здесь.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {doneJobs.slice(0, 5).map((j) => (
              <Link
                key={j.id}
                href="/library"
                style={{
                  padding: '6px 6px',
                  borderRadius: 8,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  textDecoration: 'none',
                  color: T.text,
                }}
              >
                <div
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: 6,
                    overflow: 'hidden',
                    flexShrink: 0,
                    border: `1px solid ${T.border}`,
                    background: '#000',
                  }}
                >
                  <img
                    src={`/api/jobs/${j.id}/thumb`}
                    alt={j.meta.name}
                    loading="lazy"
                    decoding="async"
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: 12,
                      fontFamily: T.mono,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {j.meta.name}
                  </div>
                  <div style={{ fontSize: 10, color: T.muted, fontFamily: T.mono }}>
                    {fmtSize(j.outputSize ?? 0)}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      <div style={{ flex: 1 }} />

      <div style={{ padding: 12, borderTop: `1px solid ${T.border}` }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
          <span style={{ fontSize: 11, color: T.muted, fontWeight: 600 }}>Использовано</span>
          <span style={{ fontSize: 11, color: over ? T.warn : T.text, fontFamily: T.mono, fontWeight: 600 }}>
            {usedLabel} / {limitGB.toFixed(1)} GB
          </span>
        </div>
        <div style={{ height: 4, background: T.surface3, borderRadius: 2, overflow: 'hidden' }}>
          <div
            style={{
              width: `${Math.min((storageBytes / limitBytes) * 100, 100)}%`,
              height: '100%',
              background: over ? T.warn : T.accent,
            }}
          />
        </div>
        {over && (
          <Link
            href="/library"
            style={{
              marginTop: 6,
              fontSize: 10,
              color: T.warn,
              fontFamily: T.mono,
              fontWeight: 600,
              textDecoration: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <I.warning s={12} /> лимит превышен · авто-очистка
          </Link>
        )}
      </div>
    </div>
  );
}

function NavItem({
  icon,
  label,
  id,
  active,
  href,
  badge,
}: {
  icon: IconName;
  label: string;
  id: string;
  active: boolean;
  href: string;
  badge?: string;
}) {
  const Ic = I[icon];
  return (
    <Link
      href={href}
      style={{
        height: 38,
        borderRadius: 10,
        padding: '0 10px',
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        background: active ? T.surface2 : 'transparent',
        color: active ? T.text : T.textDim,
        border: `1px solid ${active ? T.border : 'transparent'}`,
        cursor: 'pointer',
        fontSize: 13,
        fontWeight: 500,
        textDecoration: 'none',
      }}
    >
      <div style={{ color: active ? T.accent : T.muted }}>
        <Ic s={16} />
      </div>
      <span style={{ flex: 1 }}>{label}</span>
      {badge && (
        <span
          style={{
            fontSize: 11,
            color: T.muted,
            fontFamily: T.mono,
            padding: '1px 6px',
            borderRadius: 6,
            background: T.surface3,
          }}
        >
          {badge}
        </span>
      )}
    </Link>
  );
}
