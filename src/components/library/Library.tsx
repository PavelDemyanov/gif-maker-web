'use client';
import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { T } from '@/lib/tokens';
import { I } from '@/components/Icon';
import { Chip, useIsDesktop } from '@/components/Primitives';
import type { Job } from '@/lib/jobs';
import { useJobs } from '@/lib/jobsContext';
import { DesktopSidebar } from '@/components/converter/DesktopSidebar';
import { fmtETA, fmtSize, fmtDuration } from '@/lib/format';
import { useRouter } from 'next/navigation';
import { MobStorageBanner, DeskStorageBanner } from './StorageBanner';

type Filter = 'all' | 'today' | 'week' | 'heavy' | 'fullColor' | 'square';
type Sort = 'date' | 'size-desc' | 'size-asc' | 'name';

const DAY = 86400_000;

function relDate(ts?: number): string {
  if (!ts) return '';
  const d = Date.now() - ts;
  if (d < 60_000) return 'только что';
  if (d < 3600_000) return `${Math.floor(d / 60_000)} мин назад`;
  if (d < DAY) return 'сегодня';
  if (d < 2 * DAY) return 'вчера';
  if (d < 7 * DAY) return `${Math.floor(d / DAY)} дн.`;
  if (d < 30 * DAY) return `${Math.floor(d / (7 * DAY))} нед.`;
  return new Date(ts).toLocaleDateString('ru-RU');
}

function applyFilter(items: Job[], filter: Filter, query: string): Job[] {
  let r = items;
  if (filter === 'today') r = r.filter((j) => (j.finishedAt ?? 0) >= Date.now() - DAY);
  else if (filter === 'week') r = r.filter((j) => (j.finishedAt ?? 0) >= Date.now() - 7 * DAY);
  else if (filter === 'heavy') r = r.filter((j) => (j.outputSize ?? 0) > 2 * 1024 * 1024);
  else if (filter === 'fullColor') r = r.filter((j) => j.meta.colors === 256);
  else if (filter === 'square') r = r.filter((j) => j.meta.width === j.meta.height);
  if (query.trim()) {
    const q = query.trim().toLowerCase();
    r = r.filter((j) => j.meta.name.toLowerCase().includes(q));
  }
  return r;
}

function applySort(items: Job[], sort: Sort): Job[] {
  const arr = [...items];
  if (sort === 'date') arr.sort((a, b) => (b.finishedAt ?? 0) - (a.finishedAt ?? 0));
  else if (sort === 'size-desc') arr.sort((a, b) => (b.outputSize ?? 0) - (a.outputSize ?? 0));
  else if (sort === 'size-asc') arr.sort((a, b) => (a.outputSize ?? 0) - (b.outputSize ?? 0));
  else if (sort === 'name') arr.sort((a, b) => a.meta.name.localeCompare(b.meta.name));
  return arr;
}

function counts(jobs: Job[]) {
  return {
    all: jobs.length,
    today: jobs.filter((j) => (j.finishedAt ?? 0) >= Date.now() - DAY).length,
    week: jobs.filter((j) => (j.finishedAt ?? 0) >= Date.now() - 7 * DAY).length,
    heavy: jobs.filter((j) => (j.outputSize ?? 0) > 2 * 1024 * 1024).length,
    fullColor: jobs.filter((j) => j.meta.colors === 256).length,
    square: jobs.filter((j) => j.meta.width === j.meta.height).length,
  };
}

export function Library() {
  const isDesktop = useIsDesktop();
  return isDesktop ? <DesktopLibrary /> : <MobileLibrary />;
}

// ──────────────────────────────────────────────────────────────────────────────
// Mobile
// ──────────────────────────────────────────────────────────────────────────────
function MobileLibrary() {
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const { activeJobs, jobs, storage } = useJobs();

  const doneJobs = useMemo(
    () =>
      jobs
        .filter((j) => j.stage === 'done' && j.outputFile)
        .sort((a, b) => (b.finishedAt ?? 0) - (a.finishedAt ?? 0)),
    [jobs],
  );
  const c = useMemo(() => counts(doneJobs), [doneJobs]);
  const items = useMemo(() => applyFilter(doneJobs, filter, query), [doneJobs, filter, query]);
  const totalBytes = doneJobs.reduce((s, j) => s + (j.outputSize ?? 0), 0);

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
          padding: 'max(20px, env(safe-area-inset-top)) 16px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Link href="/" style={{ textDecoration: 'none' }}>
            <MobBtn icon={<I.chevron s={18} style={{ transform: 'rotate(180deg)' }} />} />
          </Link>
          <div style={{ display: 'flex', gap: 6 }}>
            <MobBtn icon={<I.search s={18} />} onClick={() => setSearchOpen((v) => !v)} active={searchOpen} />
            <Link href="/" style={{ textDecoration: 'none' }}>
              <MobBtn active icon={<I.plus s={18} />} />
            </Link>
          </div>
        </div>
        <div>
          <div style={{ fontSize: 28, fontWeight: 700, letterSpacing: -0.6, lineHeight: 1.1 }}>Мои GIF</div>
          <div style={{ fontSize: 13, color: T.muted, marginTop: 4, fontFamily: T.mono }}>
            {doneJobs.length} файлов · {fmtSize(totalBytes)}
          </div>
        </div>
        {searchOpen && (
          <input
            autoFocus
            placeholder="Поиск по имени..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{
              height: 38,
              padding: '0 12px',
              background: T.surface2,
              border: `1px solid ${T.border}`,
              borderRadius: 10,
              color: T.text,
              fontFamily: T.mono,
              fontSize: 13,
              outline: 'none',
            }}
          />
        )}
      </div>

      <div style={{ display: 'flex', gap: 6, overflowX: 'auto', padding: '0 16px 16px' }}>
        <Chip active={filter === 'all'} size="sm" onClick={() => setFilter('all')}>
          Все · {c.all}
        </Chip>
        {c.today > 0 && (
          <Chip active={filter === 'today'} size="sm" onClick={() => setFilter('today')}>
            Сегодня · {c.today}
          </Chip>
        )}
        {c.heavy > 0 && (
          <Chip active={filter === 'heavy'} size="sm" onClick={() => setFilter('heavy')}>
            &gt; 2 MB · {c.heavy}
          </Chip>
        )}
        {c.fullColor > 0 && (
          <Chip active={filter === 'fullColor'} size="sm" onClick={() => setFilter('fullColor')}>
            256 цветов
          </Chip>
        )}
        {c.square > 0 && (
          <Chip active={filter === 'square'} size="sm" onClick={() => setFilter('square')}>
            Квадрат
          </Chip>
        )}
      </div>

      {storage && storage.overage > 0 && <MobStorageBanner storage={storage} />}

      <div style={{ flex: 1, padding: '0 16px 24px' }}>
        {doneJobs.length === 0 && activeJobs.length === 0 ? (
          <EmptyState />
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {activeJobs.map((j) => (
              <MobProcessingCard key={j.id} job={j} />
            ))}
            {items.map((j) => (
              <MobDoneCard key={j.id} job={j} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function MobBtn({
  icon,
  active,
  onClick,
}: {
  icon: React.ReactNode;
  active?: boolean;
  onClick?: () => void;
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
        cursor: 'pointer',
      }}
    >
      {icon}
    </button>
  );
}

function MobDoneCard({ job }: { job: Job }) {
  return (
    <div
      style={{
        background: T.surface,
        border: `1px solid ${T.border}`,
        borderRadius: 14,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <Link
        href={`/library/${job.id}`}
        style={{ position: 'relative', aspectRatio: '1/1', background: '#000', textDecoration: 'none' }}
      >
        <img
          src={`/api/jobs/${job.id}/file`}
          alt={job.meta.name}
          loading="lazy"
          decoding="async"
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
        <div
          style={{
            position: 'absolute',
            top: 8,
            left: 8,
            padding: '3px 7px',
            borderRadius: 5,
            background: 'rgba(0,0,0,0.65)',
            backdropFilter: 'blur(8px)',
            fontSize: 10,
            fontFamily: T.mono,
            fontWeight: 600,
            color: T.accent,
            letterSpacing: 0.5,
          }}
        >
          GIF
        </div>
        <div
          style={{
            position: 'absolute',
            top: 8,
            right: 8,
            padding: '3px 7px',
            borderRadius: 5,
            background: 'rgba(0,0,0,0.65)',
            backdropFilter: 'blur(8px)',
            fontSize: 10,
            fontFamily: T.mono,
            color: T.text,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {fmtSize(job.outputSize ?? 0)}
        </div>
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            background: 'linear-gradient(transparent, rgba(0,0,0,0.85))',
            padding: '20px 10px 8px',
            display: 'flex',
            justifyContent: 'space-between',
            fontFamily: T.mono,
            fontSize: 10,
            color: 'rgba(255,255,255,0.85)',
          }}
        >
          <span>
            {job.meta.width}×{job.meta.height}
          </span>
          <span>{job.meta.fps} fps</span>
        </div>
      </Link>
      <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div
          style={{
            fontSize: 13,
            fontWeight: 600,
            fontFamily: T.mono,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {job.meta.name}.gif
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: T.muted, fontFamily: T.mono }}>
          <span>
            {job.meta.colors} цв · {fmtDuration(job.meta.duration)}
          </span>
          <span>{relDate(job.finishedAt)}</span>
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          <a
            href={`/api/jobs/${job.id}/file?download=1`}
            style={{
              flex: 1,
              height: 28,
              borderRadius: 6,
              background: T.surface2,
              color: T.text,
              border: `1px solid ${T.border}`,
              fontSize: 11,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
              textDecoration: 'none',
            }}
          >
            <I.download s={12} />
            Сохранить
          </a>
        </div>
      </div>
    </div>
  );
}

function MobProcessingCard({ job }: { job: Job }) {
  const pct = job.pct;
  return (
    <div
      style={{
        background: T.surface,
        border: `1px solid ${T.accent}55`,
        borderRadius: 14,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: `0 0 0 1px ${T.accent}20`,
      }}
    >
      <div style={{ position: 'relative', aspectRatio: '1/1', background: 'linear-gradient(135deg, #1c1c1c, #0f0f0f)' }}>
        <div
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: `${pct}%`,
            width: 2,
            background: T.accent,
            boxShadow: `0 0 14px ${T.accent}`,
            transition: 'left .2s',
          }}
        />
        <div
          style={{
            position: 'absolute',
            top: 8,
            left: 8,
            padding: '3px 7px',
            borderRadius: 5,
            background: T.accent,
            color: T.accentInk,
            fontSize: 10,
            fontFamily: T.mono,
            fontWeight: 700,
            letterSpacing: 0.5,
            display: 'flex',
            alignItems: 'center',
            gap: 4,
          }}
        >
          <div
            style={{
              width: 6,
              height: 6,
              borderRadius: 3,
              background: T.accentInk,
              animation: 'pulse 1s ease-in-out infinite',
            }}
          />
          КОДИРОВАНИЕ
        </div>
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            fontFamily: T.mono,
            fontSize: 28,
            fontWeight: 700,
            color: '#fff',
            fontVariantNumeric: 'tabular-nums',
            textShadow: '0 2px 12px rgba(0,0,0,0.8)',
          }}
        >
          {pct}%
        </div>
      </div>
      <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div
          style={{
            fontSize: 13,
            fontWeight: 600,
            fontFamily: T.mono,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {job.meta.name}.gif
        </div>
        <div style={{ height: 3, background: T.surface3, borderRadius: 2, overflow: 'hidden' }}>
          <div
            style={{
              width: `${pct}%`,
              height: '100%',
              background: `linear-gradient(90deg, ${T.accentDim}, ${T.accent})`,
              transition: 'width .2s',
            }}
          />
        </div>
        <div style={{ fontSize: 10, color: T.muted, fontFamily: T.mono }}>{job.stageLabel}</div>
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div
      style={{
        padding: '36px 16px',
        textAlign: 'center',
        background: T.surface,
        border: `1px dashed ${T.border}`,
        borderRadius: 14,
        marginTop: 16,
      }}
    >
      <div
        style={{
          width: 56,
          height: 56,
          margin: '0 auto 12px',
          borderRadius: 14,
          background: `${T.accent}15`,
          border: `1px solid ${T.accent}40`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: T.accent,
        }}
      >
        <I.grid s={26} />
      </div>
      <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 6 }}>В каталоге пока пусто</div>
      <div style={{ fontSize: 12, color: T.muted, lineHeight: 1.5, marginBottom: 14 }}>
        Загрузите видео и создайте свой первый GIF —<br />он появится здесь.
      </div>
      <Link
        href="/"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          height: 38,
          padding: '0 16px',
          borderRadius: 10,
          background: T.accent,
          color: T.accentInk,
          fontWeight: 700,
          fontSize: 13,
          textDecoration: 'none',
        }}
      >
        <I.plus s={14} />
        Создать GIF
      </Link>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────────
// Desktop
// ──────────────────────────────────────────────────────────────────────────────
function DesktopLibrary() {
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<Sort>('date');
  const [query, setQuery] = useState('');
  const { activeJobs, jobs, storage } = useJobs();
  const router = useRouter();

  const doneJobs = useMemo(
    () =>
      jobs
        .filter((j) => j.stage === 'done' && j.outputFile)
        .sort((a, b) => (b.finishedAt ?? 0) - (a.finishedAt ?? 0)),
    [jobs],
  );
  const c = useMemo(() => counts(doneJobs), [doneJobs]);
  const items = useMemo(
    () => applySort(applyFilter(doneJobs, filter, query), sort),
    [doneJobs, filter, query, sort],
  );
  const totalBytes = doneJobs.reduce((s, j) => s + (j.outputSize ?? 0), 0);
  const biggest = doneJobs.length > 0 ? Math.max(...doneJobs.map((j) => j.outputSize ?? 0)) : 0;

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
      <DesktopSidebar active="catalog" />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <div
          style={{
            padding: '24px 28px 16px',
            borderBottom: `1px solid ${T.border}`,
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: 16,
          }}
        >
          <div>
            <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: -0.6 }}>Мои GIF</div>
            <div style={{ display: 'flex', gap: 14, marginTop: 6, fontSize: 12, color: T.muted, fontFamily: T.mono }}>
              <span>{doneJobs.length} файлов</span>
              {totalBytes > 0 && (
                <>
                  <span>·</span>
                  <span>{fmtSize(totalBytes)}</span>
                </>
              )}
              {biggest > 0 && (
                <>
                  <span>·</span>
                  <span>самый большой: {fmtSize(biggest)}</span>
                </>
              )}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <div
              style={{
                height: 34,
                padding: '0 12px',
                borderRadius: 8,
                background: T.surface,
                border: `1px solid ${T.border}`,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                width: 240,
              }}
            >
              <I.search s={14} />
              <input
                value={query}
                placeholder="Поиск по имени..."
                onChange={(e) => setQuery(e.target.value)}
                style={{
                  flex: 1,
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  color: T.text,
                  fontFamily: T.mono,
                  fontSize: 12,
                }}
              />
            </div>
            <Link
              href="/"
              style={{
                height: 34,
                padding: '0 12px',
                borderRadius: 8,
                background: T.accent,
                color: T.accentInk,
                border: 'none',
                fontSize: 12,
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                textDecoration: 'none',
              }}
            >
              <I.plus s={14} /> Новый GIF
            </Link>
          </div>
        </div>

        {doneJobs.length > 0 && (
          <div
            style={{
              padding: '14px 28px',
              borderBottom: `1px solid ${T.border}`,
              display: 'flex',
              gap: 8,
              alignItems: 'center',
              flexWrap: 'wrap',
            }}
          >
            <Chip active={filter === 'all'} size="sm" onClick={() => setFilter('all')}>
              Все · {c.all}
            </Chip>
            {c.today > 0 && (
              <Chip active={filter === 'today'} size="sm" onClick={() => setFilter('today')}>
                Сегодня · {c.today}
              </Chip>
            )}
            {c.week > 0 && (
              <Chip active={filter === 'week'} size="sm" onClick={() => setFilter('week')}>
                На этой неделе · {c.week}
              </Chip>
            )}
            {c.heavy > 0 && (
              <Chip active={filter === 'heavy'} size="sm" onClick={() => setFilter('heavy')}>
                &gt; 2 MB · {c.heavy}
              </Chip>
            )}
            {c.fullColor > 0 && (
              <Chip active={filter === 'fullColor'} size="sm" onClick={() => setFilter('fullColor')}>
                256 цветов · {c.fullColor}
              </Chip>
            )}
            {c.square > 0 && (
              <Chip active={filter === 'square'} size="sm" onClick={() => setFilter('square')}>
                Квадрат · {c.square}
              </Chip>
            )}
            <div style={{ flex: 1 }} />
            <span style={{ fontSize: 11, color: T.muted, fontFamily: T.mono }}>Сортировка</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              style={{
                height: 28,
                padding: '0 10px',
                borderRadius: 6,
                background: T.surface2,
                color: T.text,
                border: `1px solid ${T.border}`,
                fontFamily: T.mono,
                fontSize: 12,
              }}
            >
              <option value="date">по дате</option>
              <option value="size-desc">размер ↓</option>
              <option value="size-asc">размер ↑</option>
              <option value="name">имя</option>
            </select>
          </div>
        )}

        <div style={{ flex: 1, overflow: 'auto', padding: 28 }}>
          {storage && storage.overage > 0 && (
            <div style={{ marginBottom: 20 }}>
              <DeskStorageBanner storage={storage} />
            </div>
          )}
          {doneJobs.length === 0 && activeJobs.length === 0 ? (
            <EmptyState />
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 16 }}>
              {activeJobs.map((j) => (
                <DeskProcessingCard key={j.id} job={j} onOpen={() => router.refresh()} />
              ))}
              {items.map((j) => (
                <DeskDoneCard key={j.id} job={j} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function DeskProcessingCard({ job, onOpen }: { job: Job; onOpen?: () => void }) {
  const pct = job.pct;
  const elapsed = Date.now() - job.startedAt;
  const etaSec = pct > 5 ? ((elapsed / Math.max(1, pct)) * (100 - pct)) / 1000 : 0;
  return (
    <div
      style={{
        background: T.surface,
        border: `1px solid ${T.accent}55`,
        borderRadius: 12,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: `0 0 0 4px ${T.accent}08`,
      }}
    >
      <div style={{ position: 'relative', aspectRatio: '4/3', background: 'linear-gradient(135deg, #1c1c1c, #0f0f0f)' }}>
        <div
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            left: `${pct}%`,
            width: 2,
            background: T.accent,
            boxShadow: `0 0 16px ${T.accent}`,
            transition: 'left .2s',
          }}
        />
        <div
          style={{
            position: 'absolute',
            top: 10,
            left: 10,
            padding: '3px 8px',
            borderRadius: 5,
            fontSize: 10,
            fontFamily: T.mono,
            fontWeight: 700,
            background: T.accent,
            color: T.accentInk,
            letterSpacing: 0.8,
            display: 'flex',
            alignItems: 'center',
            gap: 5,
          }}
        >
          <div
            style={{
              width: 6,
              height: 6,
              borderRadius: 3,
              background: T.accentInk,
              animation: 'pulse 1s ease-in-out infinite',
            }}
          />
          ИДЁТ КОДИРОВАНИЕ
        </div>
        <div
          style={{
            position: 'absolute',
            top: 10,
            right: 10,
            padding: '3px 8px',
            borderRadius: 5,
            fontSize: 10,
            fontFamily: T.mono,
            background: 'rgba(0,0,0,0.65)',
            color: T.accent,
            backdropFilter: 'blur(8px)',
          }}
        >
          {fmtETA(etaSec)}
        </div>
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              fontFamily: T.mono,
              fontSize: 36,
              fontWeight: 700,
              color: '#fff',
              fontVariantNumeric: 'tabular-nums',
              textShadow: '0 2px 16px rgba(0,0,0,0.9)',
              lineHeight: 1,
            }}
          >
            {pct}
            <span style={{ fontSize: 22, opacity: 0.6 }}>%</span>
          </div>
          <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.8)', marginTop: 6 }}>{job.stageLabel}</div>
        </div>
      </div>
      <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div
          style={{
            fontSize: 13,
            fontWeight: 600,
            fontFamily: T.mono,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {job.meta.name}.gif
        </div>
        <div style={{ height: 3, background: T.surface3, borderRadius: 2, overflow: 'hidden' }}>
          <div
            style={{
              width: `${pct}%`,
              height: '100%',
              background: `linear-gradient(90deg, ${T.accentDim}, ${T.accent})`,
              transition: 'width .2s',
            }}
          />
        </div>
      </div>
    </div>
  );
}

function DeskDoneCard({ job }: { job: Job }) {
  return (
    <div
      style={{
        background: T.surface,
        border: `1px solid ${T.border}`,
        borderRadius: 12,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <Link
        href={`/library/${job.id}`}
        style={{ position: 'relative', aspectRatio: '4/3', background: '#000', textDecoration: 'none', display: 'block' }}
      >
        <img
          src={`/api/jobs/${job.id}/file`}
          alt={job.meta.name}
          loading="lazy"
          decoding="async"
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
        <div
          style={{
            position: 'absolute',
            top: 10,
            left: 10,
            padding: '3px 8px',
            borderRadius: 5,
            background: 'rgba(0,0,0,0.65)',
            backdropFilter: 'blur(8px)',
            fontSize: 10,
            fontFamily: T.mono,
            fontWeight: 700,
            color: T.accent,
            letterSpacing: 0.8,
          }}
        >
          GIF
        </div>
        <div
          style={{
            position: 'absolute',
            top: 10,
            right: 10,
            padding: '3px 8px',
            borderRadius: 5,
            background: 'rgba(0,0,0,0.65)',
            backdropFilter: 'blur(8px)',
            fontSize: 10,
            fontFamily: T.mono,
            color: T.text,
          }}
        >
          {fmtSize(job.outputSize ?? 0)}
        </div>
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            padding: '20px 12px 10px',
            background: 'linear-gradient(transparent, rgba(0,0,0,0.85))',
            display: 'flex',
            gap: 4,
            flexWrap: 'wrap',
          }}
        >
          {[`${job.meta.width}×${job.meta.height}`, `${job.meta.fps} fps`, `${job.meta.colors} цв`, fmtDuration(job.meta.duration)].map(
            (t, i) => (
              <div
                key={i}
                style={{
                  padding: '2px 6px',
                  borderRadius: 4,
                  fontSize: 10,
                  fontFamily: T.mono,
                  color: 'rgba(255,255,255,0.85)',
                  background: 'rgba(255,255,255,0.12)',
                  backdropFilter: 'blur(4px)',
                }}
              >
                {t}
              </div>
            ),
          )}
        </div>
      </Link>
      <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <div
            style={{
              fontSize: 13,
              fontWeight: 600,
              fontFamily: T.mono,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              flex: 1,
              minWidth: 0,
            }}
          >
            {job.meta.name}.gif
          </div>
          <div style={{ fontSize: 10, color: T.muted, fontFamily: T.mono, marginLeft: 8 }}>{relDate(job.finishedAt)}</div>
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          <Link
            href={`/library/${job.id}`}
            style={{
              flex: 1,
              height: 28,
              borderRadius: 6,
              background: T.surface2,
              color: T.text,
              border: `1px solid ${T.border}`,
              fontSize: 11,
              fontWeight: 500,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
              textDecoration: 'none',
            }}
          >
            <I.play s={11} /> Открыть
          </Link>
          <a
            href={`/api/jobs/${job.id}/file?download=1`}
            style={{
              width: 28,
              height: 28,
              borderRadius: 6,
              background: T.accent,
              color: T.accentInk,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              textDecoration: 'none',
            }}
            title="Скачать GIF"
          >
            <I.download s={12} />
          </a>
          <a
            href={`/api/jobs/${job.id}/file`}
            target="_blank"
            rel="noreferrer"
            style={{
              width: 28,
              height: 28,
              borderRadius: 6,
              background: T.surface2,
              color: T.textDim,
              border: `1px solid ${T.border}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              textDecoration: 'none',
            }}
            title="Открыть в новой вкладке"
          >
            <I.share s={12} />
          </a>
        </div>
      </div>
    </div>
  );
}
