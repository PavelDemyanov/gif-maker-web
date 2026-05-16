import { promises as fs } from 'node:fs';
import { spawn } from 'node:child_process';
import path from 'node:path';

const RUNNING = new Map<string, Promise<void>>();

function runCapture(cmd: string, args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args);
    let stdout = '';
    let stderr = '';
    p.stdout.on('data', (d) => (stdout += d.toString()));
    p.stderr.on('data', (d) => (stderr += d.toString()));
    p.on('error', reject);
    p.on('close', (code) => {
      if (code === 0) resolve(stdout);
      else reject(new Error(`${cmd} exit ${code}: ${stderr.slice(-400)}`));
    });
  });
}

function runSilent(cmd: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stderr = '';
    p.stderr?.on('data', (d) => (stderr += d.toString()));
    p.on('error', reject);
    p.on('close', (code) =>
      code === 0 ? resolve() : reject(new Error(`${cmd} exit ${code}: ${stderr.slice(-300)}`)),
    );
  });
}

/**
 * Generate a tiny 3-frame thumbnail GIF (200×200 contain-cropped) from an
 * existing GIF or video file. Result is cached on disk under `dst`.
 * Concurrent requests for the same destination wait on a single in-flight job.
 */
export async function ensureThumb(src: string, dst: string, frames = 3, size = 240): Promise<void> {
  try {
    const s = await fs.stat(dst);
    if (s.size > 0) return; // cached
  } catch {
    // not yet generated
  }
  const pending = RUNNING.get(dst);
  if (pending) return pending;
  const task = generateThumb(src, dst, frames, size).finally(() => RUNNING.delete(dst));
  RUNNING.set(dst, task);
  return task;
}

async function generateThumb(src: string, dst: string, frames: number, size: number): Promise<void> {
  await fs.mkdir(path.dirname(dst), { recursive: true });

  // Probe total frame count so we can pick evenly spaced sample points.
  let totalFrames = 30;
  try {
    const probe = await runCapture('ffprobe', [
      '-v', 'error',
      '-select_streams', 'v:0',
      '-count_frames',
      '-show_entries', 'stream=nb_read_frames,nb_frames',
      '-of', 'csv=p=0',
      src,
    ]);
    const cleaned = probe
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => parseInt(l, 10))
      .find((n) => Number.isFinite(n) && n > 0);
    if (cleaned && cleaned > 0) totalFrames = cleaned;
  } catch {
    // fall back to assumption
  }

  const n = Math.max(1, frames);
  // Pick n evenly spaced frame indices: 0, mid, ..., last.
  const picks: number[] = [];
  for (let i = 0; i < n; i++) {
    const idx = Math.min(totalFrames - 1, Math.round(((totalFrames - 1) * i) / Math.max(1, n - 1)));
    if (!picks.includes(idx)) picks.push(idx);
  }
  // If video has fewer frames than requested, picks may dedupe to a single one — ok.
  const selectExpr = picks.map((i) => `eq(n\\,${i})`).join('+');
  // ~0.5s per frame; crop to a centred square at `size`.
  const vf = [
    `select='${selectExpr}'`,
    'setpts=N/TB',
    'fps=2',
    `scale=${size}:${size}:force_original_aspect_ratio=increase:flags=lanczos`,
    `crop=${size}:${size}`,
    // Build a small palette inline to keep thumb visually clean.
    'split[a][b]',
    '[b]palettegen=max_colors=128:stats_mode=full[p]',
    '[a][p]paletteuse=dither=bayer:bayer_scale=2',
  ].join(',');

  await runSilent('ffmpeg', [
    '-y',
    '-hide_banner',
    '-loglevel',
    'error',
    '-i',
    src,
    '-filter_complex',
    vf,
    '-loop',
    '0',
    dst,
  ]);
}
