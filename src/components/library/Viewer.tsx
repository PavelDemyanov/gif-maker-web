'use client';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { T } from '@/lib/tokens';
import { I } from '@/components/Icon';
import { useIsDesktop } from '@/components/Primitives';
import type { Job } from '@/lib/jobs';
import { useJobs } from '@/lib/jobsContext';
import { fmtDuration, fmtSize } from '@/lib/format';
import { DesktopSidebar } from '@/components/converter/DesktopSidebar';

export function Viewer({ id }: { id: string }) {
  const isDesktop = useIsDesktop();
  const { jobs } = useJobs();
  const [fallback, setFallback] = useState<Job | null>(null);
  const [notFound, setNotFound] = useState(false);

  // The context refresh fires on a 10-s interval. To open the viewer
  // immediately after creation we also hit `/api/jobs/[id]` directly.
  useEffect(() => {
    if (jobs.find((j) => j.id === id)) return;
    let cancel = false;
    (async () => {
      try {
        const r = await fetch(`/api/jobs/${id}`);
        if (cancel) return;
        if (r.status === 404) {
          setNotFound(true);
          return;
        }
        const data = await r.json();
        if (data.job) setFallback(data.job);
      } catch {
        // ignore
      }
    })();
    return () => {
      cancel = true;
    };
  }, [id, jobs]);

  const job = jobs.find((j) => j.id === id) ?? fallback;

  if (!job) {
    if (notFound) return <MissingViewer desktop={isDesktop} />;
    return (
      <div
        style={{
          minHeight: '100vh',
          background: T.bg,
          color: T.muted,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: T.mono,
          fontSize: 13,
        }}
      >
        Загрузка…
      </div>
    );
  }
  if (job.stage !== 'done' || !job.outputFile) {
    return <MissingViewer desktop={isDesktop} message="Этот GIF ещё не готов." />;
  }
  return isDesktop ? <DeskViewer job={job} /> : <MobViewer job={job} />;
}

function MissingViewer({ desktop, message = 'GIF не найден.' }: { desktop: boolean; message?: string }) {
  return (
    <div
      style={{
        minHeight: '100vh',
        background: T.bg,
        color: T.text,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: desktop ? 40 : 20,
        fontFamily: T.font,
      }}
    >
      <div
        style={{
          padding: 28,
          background: T.surface,
          border: `1px dashed ${T.border}`,
          borderRadius: 14,
          textAlign: 'center',
          maxWidth: 360,
        }}
      >
        <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 8 }}>{message}</div>
        <Link
          href="/library"
          style={{
            display: 'inline-flex',
            height: 34,
            padding: '0 14px',
            background: T.surface2,
            border: `1px solid ${T.border}`,
            borderRadius: 8,
            alignItems: 'center',
            color: T.text,
            fontSize: 12,
            textDecoration: 'none',
            gap: 6,
          }}
        >
          <I.chevron s={12} style={{ transform: 'rotate(180deg)' }} />В каталог
        </Link>
      </div>
    </div>
  );
}

const checkerStyle: React.CSSProperties = {
  backgroundImage: `linear-gradient(45deg, #18181b 25%, transparent 25%),
                    linear-gradient(-45deg, #18181b 25%, transparent 25%),
                    linear-gradient(45deg, transparent 75%, #18181b 75%),
                    linear-gradient(-45deg, transparent 75%, #18181b 75%)`,
  backgroundSize: '20px 20px',
  backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
  backgroundColor: '#0d0d0e',
};

const checkerStyleSm: React.CSSProperties = {
  ...checkerStyle,
  backgroundSize: '14px 14px',
  backgroundPosition: '0 0, 0 7px, 7px -7px, -7px 0px',
  backgroundColor: T.bg,
};

function ViewerRow({ label, value, last }: { label: string; value: string; last?: boolean }) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        padding: '12px 16px',
        borderBottom: last ? 'none' : `1px solid ${T.border}`,
      }}
    >
      <span style={{ fontSize: 13, color: T.textDim }}>{label}</span>
      <span
        style={{
          fontFamily: T.mono,
          fontSize: 14,
          color: T.text,
          fontWeight: 600,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {value}
      </span>
    </div>
  );
}

function MobViewer({ job }: { job: Job }) {
  const sizeMB = (job.outputSize ?? 0) / 1024 / 1024;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', background: T.bg, color: T.text, fontFamily: T.font }}>
      <div
        style={{
          padding: 'max(20px, env(safe-area-inset-top)) 16px 12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Link href="/library" style={{ textDecoration: 'none' }}>
          <button
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: T.surface2,
              border: `1px solid ${T.border}`,
              color: T.text,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <I.chevron s={18} style={{ transform: 'rotate(180deg)' }} />
          </button>
        </Link>
        <div style={{ display: 'flex', gap: 6 }}>
          <a
            href={`/api/jobs/${job.id}/file`}
            target="_blank"
            rel="noreferrer"
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: T.surface2,
              border: `1px solid ${T.border}`,
              color: T.text,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <I.share s={18} />
          </a>
        </div>
      </div>

      <div style={{ flex: 1, overflow: 'auto', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '0 20px 16px' }}>
          <div
            style={{
              fontFamily: T.mono,
              fontSize: 17,
              fontWeight: 600,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {job.meta.name}.gif
          </div>
          <div style={{ fontSize: 11, color: T.muted, marginTop: 4, fontFamily: T.mono }}>
            {sizeMB.toFixed(2)} MB · {new Date(job.finishedAt ?? job.startedAt).toLocaleString('ru-RU')}
          </div>
        </div>

        <div
          style={{
            margin: '0 16px',
            borderRadius: 18,
            overflow: 'hidden',
            border: `1px solid ${T.border}`,
            ...checkerStyleSm,
            padding: 8,
          }}
        >
          <div style={{ position: 'relative', borderRadius: 10, overflow: 'hidden' }}>
            <img
              src={`/api/jobs/${job.id}/file`}
              alt={job.meta.name}
              style={{ width: '100%', display: 'block', background: '#000' }}
            />
            <div
              style={{
                position: 'absolute',
                top: 12,
                left: 12,
                padding: '4px 9px',
                borderRadius: 5,
                background: 'rgba(0,0,0,0.55)',
                backdropFilter: 'blur(8px)',
                color: T.accent,
                fontSize: 10,
                fontFamily: T.mono,
                fontWeight: 700,
                letterSpacing: 0.8,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <div
                style={{
                  width: 5,
                  height: 5,
                  borderRadius: 3,
                  background: T.accent,
                  animation: 'pulse 1.4s ease-in-out infinite',
                }}
              />
              GIF
            </div>
          </div>
        </div>

        <div style={{ padding: '20px 16px 0' }}>
          <div style={{ background: T.surface, borderRadius: 14, border: `1px solid ${T.border}`, overflow: 'hidden' }}>
            <ViewerRow label="Разрешение" value={`${job.meta.width} × ${job.meta.height}`} />
            <ViewerRow label="Частота кадров" value={`${job.meta.fps} fps`} />
            <ViewerRow label="Длительность" value={fmtDuration(job.meta.duration)} />
            <ViewerRow label="Палитра" value={`${job.meta.colors} цветов`} />
            <ViewerRow label="Размер файла" value={fmtSize(job.outputSize ?? 0)} last />
          </div>
        </div>

        <div style={{ height: 16 }} />
      </div>

      <div
        style={{
          background: T.surface,
          borderTop: `1px solid ${T.border}`,
          padding: '12px 16px max(22px, env(safe-area-inset-bottom))',
        }}
      >
        <a
          href={`/api/jobs/${job.id}/file?download=1`}
          style={{
            width: '100%',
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
            textDecoration: 'none',
          }}
        >
          <I.download s={18} />
          Скачать · {fmtSize(job.outputSize ?? 0)}
        </a>
      </div>
    </div>
  );
}

function DeskViewer({ job }: { job: Job }) {
  return (
    <div style={{ display: 'flex', width: '100%', minHeight: '100vh', background: T.bg, color: T.text, fontFamily: T.font }}>
      <DesktopSidebar active="catalog" />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <div
          style={{
            height: 56,
            borderBottom: `1px solid ${T.border}`,
            padding: '0 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: T.textDim }}>
            <Link
              href="/library"
              style={{
                width: 30,
                height: 30,
                borderRadius: 7,
                background: T.surface,
                border: `1px solid ${T.border}`,
                color: T.text,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                textDecoration: 'none',
              }}
            >
              <I.chevron s={14} style={{ transform: 'rotate(180deg)' }} />
            </Link>
            <span style={{ color: T.muted }}>Мои GIF</span>
            <span style={{ color: T.faint }}>/</span>
            <span style={{ fontFamily: T.mono, color: T.text, fontWeight: 500 }}>{job.meta.name}.gif</span>
          </div>
          <a
            href={`/api/jobs/${job.id}/file?download=1`}
            style={{
              height: 36,
              padding: '0 18px',
              borderRadius: 8,
              background: T.accent,
              color: T.accentInk,
              border: 'none',
              fontSize: 13,
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              boxShadow: `0 4px 12px ${T.accent}33`,
              textDecoration: 'none',
            }}
          >
            <I.download s={15} />
            Скачать · {fmtSize(job.outputSize ?? 0)}
          </a>
        </div>

        <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
          <div
            style={{
              flex: 1,
              padding: 28,
              minWidth: 0,
              ...checkerStyle,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <div
              style={{
                position: 'relative',
                maxWidth: 'min(640px, 100%)',
                maxHeight: '100%',
                boxShadow: '0 20px 60px rgba(0,0,0,0.55)',
                borderRadius: 8,
                overflow: 'hidden',
                background: '#000',
              }}
            >
              <img
                src={`/api/jobs/${job.id}/file`}
                alt={job.meta.name}
                style={{ maxWidth: '100%', maxHeight: '70vh', display: 'block' }}
              />
              <div
                style={{
                  position: 'absolute',
                  top: 14,
                  left: 14,
                  padding: '5px 10px',
                  borderRadius: 5,
                  background: 'rgba(0,0,0,0.55)',
                  backdropFilter: 'blur(8px)',
                  color: T.accent,
                  fontSize: 11,
                  fontFamily: T.mono,
                  fontWeight: 700,
                  letterSpacing: 0.8,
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
                    animation: 'pulse 1.4s ease-in-out infinite',
                  }}
                />
                GIF
              </div>
            </div>
          </div>

          <div
            style={{
              width: 300,
              background: T.surface,
              borderLeft: `1px solid ${T.border}`,
              display: 'flex',
              flexDirection: 'column',
              flexShrink: 0,
            }}
          >
            <div style={{ padding: '20px 20px 16px', borderBottom: `1px solid ${T.border}` }}>
              <div
                style={{
                  fontFamily: T.mono,
                  fontSize: 15,
                  fontWeight: 600,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {job.meta.name}.gif
              </div>
              <div style={{ fontSize: 11, color: T.muted, marginTop: 4, fontFamily: T.mono }}>
                создан {new Date(job.finishedAt ?? job.startedAt).toLocaleString('ru-RU')}
              </div>
            </div>

            <div>
              <ViewerRow label="Разрешение" value={`${job.meta.width} × ${job.meta.height}`} />
              <ViewerRow label="Частота кадров" value={`${job.meta.fps} fps`} />
              <ViewerRow label="Длительность" value={fmtDuration(job.meta.duration)} />
              <ViewerRow label="Палитра" value={`${job.meta.colors} цветов`} />
              <ViewerRow label="Размер файла" value={fmtSize(job.outputSize ?? 0)} />
              {job.meta.dither && (
                <ViewerRow
                  label="Дизеринг"
                  value={job.meta.dither === 'none' ? 'Нет' : job.meta.dither === 'bayer' ? 'Bayer' : 'F-S'}
                />
              )}
              <ViewerRow
                label="Эффекты"
                value={[job.meta.reverse && 'реверс', job.meta.boomerang && 'boomerang', job.meta.loop && 'loop']
                  .filter(Boolean)
                  .join(', ') || '—'}
                last
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
