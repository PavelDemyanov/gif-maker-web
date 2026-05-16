import { spawn } from 'node:child_process';
import { promises as fs } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { randomBytes } from 'node:crypto';

export type VideoInfo = {
  durationSec: number;
  width: number;
  height: number;
  fps: number;
  codec: string;
  bitrate: number;
  sizeBytes: number;
};

export type AspectId = 'free' | '1:1' | '16:9' | '3:2' | '9:16';

export type GifParams = {
  inputPath: string;
  outputPath: string;
  width: number;
  height: number;
  fps: number;
  colors: number;
  startSec: number;
  endSec: number;
  quality: number; // 0..1
  dither: 'none' | 'bayer' | 'fs';
  reverse: boolean;
  boomerang: boolean;
  loop: boolean;
  /** Aspect-ratio preset — triggers a centered crop of the source before scale. */
  aspect?: AspectId;
  cropPct?: { x: number; y: number; w: number; h: number };
  frameLimit?: number;
};

export async function probeVideo(inputPath: string): Promise<VideoInfo> {
  const args = [
    '-v', 'error',
    '-select_streams', 'v:0',
    '-show_entries',
    'stream=width,height,r_frame_rate,codec_name,bit_rate:format=duration,size,bit_rate',
    '-of', 'json',
    inputPath,
  ];
  const out = await runCapture('ffprobe', args);
  const data = JSON.parse(out);
  const s = data.streams?.[0] ?? {};
  const f = data.format ?? {};
  const [num, den] = String(s.r_frame_rate || '0/1').split('/');
  const fps = Number(num) / (Number(den) || 1);
  const stat = await fs.stat(inputPath);
  return {
    durationSec: Number(f.duration) || 0,
    width: Number(s.width) || 0,
    height: Number(s.height) || 0,
    fps: Number.isFinite(fps) && fps > 0 ? fps : 0,
    codec: String(s.codec_name || ''),
    bitrate: Number(s.bit_rate || f.bit_rate || 0),
    sizeBytes: stat.size,
  };
}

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

const ASPECT_MAP: Record<Exclude<AspectId, 'free'>, [number, number]> = {
  '1:1': [1, 1],
  '16:9': [16, 9],
  '3:2': [3, 2],
  '9:16': [9, 16],
};

function buildVideoFilter(params: GifParams): string {
  const dur = Math.max(0.01, params.endSec - params.startSec);
  const filters: string[] = [];

  // Crop on the source as 0..1 fractions. The frontend converts aspect-ratio
  // presets ("1:1", "16:9", …) into a centred cropPct and shows the same rect
  // on the preview, so what you see is what ffmpeg encodes.
  if (params.cropPct) {
    const { x, y, w, h } = params.cropPct;
    filters.push(`crop=in_w*${w}:in_h*${h}:in_w*${x}:in_h*${y}`);
  }

  filters.push(`fps=${params.fps}`);

  // 3. Quality knob. GIF is lossless — there's no built-in "quality" — so we
  //    fake it by trading detail for compressibility ahead of palettegen:
  //      q >= 0.85  → straight lanczos scale, no extra filtering.
  //      0.40 ≤ q < 0.85 → lanczos + smartblur whose radius grows as q drops.
  //      q < 0.40 → downsample to a fraction of target, then nearest-upsample
  //                 back. That produces a chunky pixelized look but ~30-50%
  //                 smaller GIFs because runs of identical pixels compress
  //                 dramatically better under LZW.
  if (params.quality < 0.4) {
    const f = Math.max(0.35, params.quality + 0.35); // 0.0 → 0.35, 0.39 → 0.74
    const dw = Math.max(2, Math.round((params.width * f) / 2) * 2);
    const dh = Math.max(2, Math.round((params.height * f) / 2) * 2);
    filters.push(`scale=${dw}:${dh}:flags=lanczos`);
    filters.push(`scale=${params.width}:${params.height}:flags=neighbor`);
  } else {
    filters.push(`scale=${params.width}:${params.height}:flags=lanczos`);
    if (params.quality < 0.85) {
      const lr = Math.max(0.5, (0.85 - params.quality) * 4).toFixed(2);
      filters.push(`smartblur=lr=${lr}:ls=-0.30:lt=0`);
    }
  }

  if (params.reverse) filters.push('reverse');
  if (params.boomerang) filters.push('split[a][b];[b]reverse[c];[a][c]concat=n=2:v=1:a=0');
  void dur;
  return filters.join(',');
}

function ditherFlag(dither: GifParams['dither'], quality: number) {
  if (dither === 'none') return 'none';
  if (dither === 'bayer') {
    // bayer_scale: 0 = fine ordered pattern (best perceived, biggest file),
    // 5 = very coarse (smallest file). Quality maps inversely.
    const scale = Math.max(0, Math.min(5, Math.round((1 - quality) * 5)));
    return `bayer:bayer_scale=${scale}`;
  }
  return 'floyd_steinberg';
}

export type ProgressFn = (info: { stage: string; pct: number; fps?: number; etaSec?: number }) => void;

function parseFfmpegProgress(buf: string, totalFrames: number): { frame: number; fps: number; pct: number } | null {
  // ffmpeg -progress pipe:1 yields key=value lines.
  const obj: Record<string, string> = {};
  for (const line of buf.split(/\r?\n/)) {
    const eq = line.indexOf('=');
    if (eq > 0) obj[line.slice(0, eq)] = line.slice(eq + 1);
  }
  const f = Number(obj['frame']);
  if (!Number.isFinite(f)) return null;
  const fps = Number(obj['fps']) || 0;
  const pct = Math.min(100, Math.round((f / Math.max(1, totalFrames)) * 100));
  return { frame: f, fps, pct };
}

/**
 * Practical fps ceiling for GIF: the format stores frame delay in 1/100 s,
 * and viewers clamp sub-2 delays to ~10. Anything above 50 fps just plays
 * slower — so we cap here regardless of what the UI requests.
 */
const GIF_MAX_FPS = 50;

export async function encodeGif(params: GifParams, onProgress?: ProgressFn): Promise<{ sizeBytes: number; durationMs: number }> {
  const start = Date.now();
  // Clamp fps so the resulting GIF plays at the expected speed everywhere.
  params = { ...params, fps: Math.max(1, Math.min(GIF_MAX_FPS, params.fps)) };
  const dur = Math.max(0.01, params.endSec - params.startSec);
  const totalFrames = Math.max(1, Math.round(params.fps * dur));
  const outDir = path.dirname(params.outputPath);
  await fs.mkdir(outDir, { recursive: true });

  const vf = buildVideoFilter(params);
  const dither = ditherFlag(params.dither, params.quality);
  const looping = params.loop ? '0' : '-1';

  // Single-pass: feed the filtered stream through split → palettegen → paletteuse.
  // This yields a continuous `-progress pipe:2` stream that ramps from 0 to
  // `totalFrames` (a two-pass approach can't, because `palettegen -frames:v 1`
  // makes ffmpeg report frame=1 the entire time).
  const frameLimitClause = params.frameLimit
    ? `select='lte(n\\,${params.frameLimit - 1})',setpts=N/(${params.fps}*TB),`
    : '';
  const filterComplex =
    `${vf},${frameLimitClause}split[a][b];` +
    `[b]palettegen=max_colors=${params.colors}:stats_mode=diff[p];` +
    `[a][p]paletteuse=dither=${dither}`;

  onProgress?.({ stage: 'Извлечение кадров', pct: 0 });
  let lastPct = 0;
  await runFFmpegWithSocket(
    (sockPath) => [
      '-y', '-hide_banner',
      '-progress', `unix://${sockPath}`,
      '-stats_period', '0.1',
      '-ss', String(params.startSec.toFixed(3)),
      '-t', String(dur.toFixed(3)),
      '-i', params.inputPath,
      '-filter_complex', filterComplex,
      '-loop', looping,
      params.outputPath,
    ],
    totalFrames,
    (p) => {
      if (p.pct <= lastPct) return;
      lastPct = p.pct;
      const stage =
        p.pct < 30 ? 'Извлечение кадров' :
        p.pct < 60 ? 'Квантование палитры' :
        p.pct < 90 ? 'LZW кодирование' :
        'Финализация GIF';
      onProgress?.({ stage, pct: Math.min(99, p.pct), fps: p.fps });
    },
  );

  const stat = await fs.stat(params.outputPath);
  onProgress?.({ stage: 'Готово', pct: 100 });
  return { sizeBytes: stat.size, durationMs: Date.now() - start };
}

/**
 * Run ffmpeg, streaming progress over a UNIX socket. ffmpeg writes `-progress`
 * data unbuffered into the socket (line-by-line), so the UI sees every event
 * in real time — without resorting to script(1) / pty hacks.
 */
function runFFmpegWithSocket(
  argsBuilder: (sockPath: string) => string[],
  totalFrames: number,
  onProgress?: (p: { frame: number; fps: number; pct: number }) => void,
): Promise<void> {
  return new Promise(async (resolve, reject) => {
    const sockPath = path.join(tmpdir(), `gifmaker-${randomBytes(6).toString('hex')}.sock`);
    await fs.unlink(sockPath).catch(() => {});

    const server = net.createServer((socket) => {
      let buf = '';
      socket.on('data', (chunk) => {
        buf += chunk.toString();
        while (true) {
          const marker = buf.indexOf('progress=');
          if (marker === -1) break;
          const eol = buf.indexOf('\n', marker);
          if (eol === -1) break;
          const block = buf.slice(0, eol + 1);
          buf = buf.slice(eol + 1);
          const parsed = parseFfmpegProgress(block, totalFrames);
          if (parsed && onProgress) onProgress(parsed);
        }
      });
    });

    server.on('error', (err) => {
      cleanup();
      reject(err);
    });

    const cleanup = () => {
      server.close();
      fs.unlink(sockPath).catch(() => {});
    };

    server.listen(sockPath, () => {
      const args = argsBuilder(sockPath);
      const proc = spawn('ffmpeg', args, { stdio: ['ignore', 'ignore', 'pipe'] });
      // Keep last few lines of stderr for diagnostics on non-zero exits.
      let stderrTail = '';
      proc.stderr?.on('data', (d) => {
        stderrTail = (stderrTail + d.toString()).slice(-1200);
      });
      proc.on('error', (err) => {
        cleanup();
        reject(err);
      });
      proc.on('close', (code) => {
        cleanup();
        if (code === 0) resolve();
        else reject(new Error(`ffmpeg exited with ${code}: ${stderrTail.trim()}`));
      });
    });
  });
}
