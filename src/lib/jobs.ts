import { randomBytes } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { encodeGif, type GifParams } from './ffmpeg';
import { resultPath } from './storage';
import { STORAGE_LIMIT_BYTES, type DeletionCandidate } from './storage-policy';

export type JobStage = 'queued' | 'running' | 'done' | 'error';

export type JobMeta = {
  name: string;
  sourceVideo: string;
  width: number;
  height: number;
  fps: number;
  colors: number;
  duration: number;
  quality: number;
  dither: GifParams['dither'];
  reverse: boolean;
  boomerang: boolean;
  loop: boolean;
  estimatedSize?: number;
};

export type Job = {
  id: string;
  stage: JobStage;
  pct: number;
  stageLabel: string;
  startedAt: number;
  finishedAt?: number;
  outputFile?: string;
  outputSize?: number;
  error?: string;
  meta: JobMeta;
  preview?: string; // base64 first frame
};

type Store = { jobs: Map<string, Job>; emitter: EventEmitter; probeCounter: number };
const g = globalThis as unknown as { __gifMakerStore?: Store };
if (!g.__gifMakerStore) {
  const em = new EventEmitter();
  em.setMaxListeners(0);
  g.__gifMakerStore = { jobs: new Map<string, Job>(), emitter: em, probeCounter: 0 };
}
const jobs = g.__gifMakerStore.jobs;
const emitter = g.__gifMakerStore.emitter;

function makeId() {
  return randomBytes(6).toString('hex');
}

export function listJobs(): Job[] {
  return Array.from(jobs.values()).sort((a, b) => b.startedAt - a.startedAt);
}

export function getJob(id: string): Job | undefined {
  return jobs.get(id);
}

export function deleteJob(id: string) {
  jobs.delete(id);
  emitter.emit(`update:${id}`, { type: 'deleted' });
}

/**
 * Total disk usage across all completed jobs we know about.
 */
export function totalUsedBytes(): number {
  let total = 0;
  for (const j of jobs.values()) {
    if (j.stage === 'done' && j.outputSize) total += j.outputSize;
  }
  return total;
}

/**
 * Oldest-first list of completed jobs that would be removed to bring usage
 * back under the limit. Returns `[]` when there's no overage.
 */
export function planCleanup(extraBytes = 0): DeletionCandidate[] {
  const used = totalUsedBytes() + extraBytes;
  if (used <= STORAGE_LIMIT_BYTES) return [];
  const need = used - STORAGE_LIMIT_BYTES;
  const done = Array.from(jobs.values())
    .filter((j): j is Job & { outputFile: string; outputSize: number; finishedAt: number } =>
      j.stage === 'done' && !!j.outputFile && !!j.outputSize && !!j.finishedAt,
    )
    .sort((a, b) => a.finishedAt - b.finishedAt);
  const plan: DeletionCandidate[] = [];
  let freed = 0;
  for (const j of done) {
    if (freed >= need) break;
    plan.push({
      id: j.id,
      name: j.meta.name,
      outputFile: j.outputFile,
      outputSize: j.outputSize,
      finishedAt: j.finishedAt,
    });
    freed += j.outputSize;
  }
  return plan;
}

/**
 * Remove the files on disk and drop the job records. Used both by manual
 * "Освободить N GB" and automatic enforcement before a new encode starts.
 */
export async function performCleanup(plan: DeletionCandidate[]): Promise<number> {
  let freed = 0;
  for (const c of plan) {
    try {
      const full = await resultPath(c.outputFile);
      await fs.unlink(full).catch(() => {});
      // Also drop the thumb if it exists.
      const thumbName = c.outputFile.replace(/\.gif$/i, '') + '_thumb.gif';
      const thumb = await resultPath(thumbName);
      await fs.unlink(thumb).catch(() => {});
      jobs.delete(c.id);
      emitter.emit(`update:${c.id}`, { type: 'deleted' });
      freed += c.outputSize;
    } catch {
      // Best-effort cleanup.
    }
  }
  return freed;
}

export async function enforceStorageLimit(extraBytes = 0): Promise<number> {
  const plan = planCleanup(extraBytes);
  if (plan.length === 0) return 0;
  return performCleanup(plan);
}

export function subscribe(id: string, fn: (j: Job) => void) {
  const handler = () => {
    const j = jobs.get(id);
    if (j) fn(j);
  };
  emitter.on(`update:${id}`, handler);
  return () => emitter.off(`update:${id}`, handler);
}

function update(id: string, patch: Partial<Job>) {
  const cur = jobs.get(id);
  if (!cur) return;
  Object.assign(cur, patch);
  emitter.emit(`update:${id}`);
}

export async function startEncodeJob(opts: {
  params: GifParams;
  meta: JobMeta;
}): Promise<Job> {
  const id = makeId();
  const job: Job = {
    id,
    stage: 'queued',
    pct: 0,
    stageLabel: 'В очереди',
    startedAt: Date.now(),
    meta: opts.meta,
  };
  jobs.set(id, job);

  // Free space before we add a new file. Worst-case use the rough estimate
  // the UI computed; if missing, use 50 MB as a placeholder reserve.
  const reserve = opts.meta.estimatedSize ?? 50 * 1024 * 1024;
  await enforceStorageLimit(reserve).catch(() => 0);

  const baseName = `${opts.meta.name || 'gif'}_${id}.gif`;
  const outputPath = await resultPath(baseName);
  const params: GifParams = { ...opts.params, outputPath };

  (async () => {
    update(id, { stage: 'running', stageLabel: 'Извлечение кадров', pct: 0 });
    try {
      const r = await encodeGif(params, (info) => {
        update(id, { pct: info.pct, stageLabel: info.stage });
      });
      update(id, {
        stage: 'done',
        pct: 100,
        stageLabel: 'Готово',
        finishedAt: Date.now(),
        outputFile: path.basename(outputPath),
        outputSize: r.sizeBytes,
      });
      // If the real encoded size still pushes us past the limit, evict more.
      await enforceStorageLimit(0).catch(() => 0);
    } catch (e: unknown) {
      update(id, {
        stage: 'error',
        stageLabel: 'Ошибка',
        error: e instanceof Error ? e.message : String(e),
        finishedAt: Date.now(),
      });
    }
  })().catch(() => {});

  return job;
}

export type ProbeResult = {
  bytesPerFrame: number;
  framesUsed: number;
  estimatedFullSize: number;
  probeBytes: number;
  durationMs: number;
};

export async function runProbe(opts: {
  params: GifParams;
  totalFrames: number;
}): Promise<ProbeResult & { id: number }> {
  g.__gifMakerStore!.probeCounter += 1;
  const id = g.__gifMakerStore!.probeCounter;
  const probeOut = path.join(path.dirname(opts.params.outputPath || '.'), `probe_${id}_${Date.now()}.gif`);
  const frameLimit = Math.min(60, opts.totalFrames);
  const probeDur = frameLimit / opts.params.fps;

  const probeParams: GifParams = {
    ...opts.params,
    outputPath: probeOut,
    endSec: opts.params.startSec + probeDur,
    frameLimit,
    boomerang: false, // probe single direction for honest measurement
  };
  const start = Date.now();
  await encodeGif(probeParams);
  const stat = await fs.stat(probeOut);
  await fs.unlink(probeOut).catch(() => {});

  const bytesPerFrame = stat.size / frameLimit;
  const fullSize = bytesPerFrame * opts.totalFrames * (opts.params.boomerang ? 2 : 1);
  return {
    id,
    bytesPerFrame,
    framesUsed: frameLimit,
    estimatedFullSize: Math.round(fullSize),
    probeBytes: stat.size,
    durationMs: Date.now() - start,
  };
}
