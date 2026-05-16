export function fmtSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

export function fmtTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  const cs = Math.floor((seconds - Math.floor(seconds)) * 100);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

export function fmtDuration(sec: number): string {
  if (sec < 60) return `${sec.toFixed(2)}s`;
  const m = Math.floor(sec / 60);
  const s = (sec % 60).toFixed(0);
  return `${m}:${s.padStart(2, '0')}`;
}

export function fmtETA(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '—';
  if (sec < 60) return `~${Math.max(1, Math.round(sec))} сек`;
  return `~${Math.round(sec / 60)} мин`;
}

export function estimateGifSize({
  w,
  h,
  fps,
  duration,
  colors,
  quality = 0.7,
}: {
  w: number;
  h: number;
  fps: number;
  duration: number;
  colors: number;
  quality?: number;
}): number {
  const frames = Math.max(1, Math.round(fps * duration));
  const bpp = Math.log2(Math.max(2, colors)) / 8;
  // Encoder behaviour: q≥0.85 → straight lanczos; 0.4..0.85 → smartblur;
  // q<0.4 → aggressive pixelize. Match that piecewise so the on-screen
  // estimate moves visibly with the slider.
  const q = Math.max(0, Math.min(1, quality));
  let compression: number;
  if (q < 0.4) {
    // pixelize zone: 0.0 → ~0.15 (heavy savings); 0.4 → ~0.32
    compression = 0.15 + (q / 0.4) * 0.17;
  } else if (q < 0.85) {
    // blur zone: 0.4 → 0.32; 0.85 → 0.5
    compression = 0.32 + ((q - 0.4) / 0.45) * 0.18;
  } else {
    // clean zone: 0.85 → 0.5; 1.0 → 0.6
    compression = 0.5 + ((q - 0.85) / 0.15) * 0.1;
  }
  return Math.max(20000, Math.round(w * h * frames * bpp * compression));
}
