/**
 * Sample a quantized palette from a video element's current frame.
 *
 * Strategy: render a small thumbnail to canvas, then uniform-quantize the RGB
 * cube into N levels per channel, bucket the pixels, and return the top
 * `maxColors` buckets ranked by population.
 *
 * This intentionally mimics what GIF palettegen would produce — it's not the
 * real palette ffmpeg picks, but it's representative of the source video's
 * dominant colors and visibly changes with the `colors` count.
 */
export function samplePalette(video: HTMLVideoElement, maxColors: number): string[] {
  if (!video || video.readyState < 2 || video.videoWidth === 0) return [];
  const W = 160;
  const H = Math.max(1, Math.round((video.videoHeight / Math.max(1, video.videoWidth)) * W));
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];
  try {
    ctx.drawImage(video, 0, 0, W, H);
    const { data } = ctx.getImageData(0, 0, W, H);
    const levels = maxColors <= 16 ? 3 : maxColors <= 32 ? 4 : maxColors <= 64 ? 5 : maxColors <= 128 ? 6 : 8;
    const step = 256 / levels;
    type Bucket = { r: number; g: number; b: number; n: number };
    const buckets = new Map<number, Bucket>();
    for (let i = 0; i < data.length; i += 4) {
      const r = Math.min(levels - 1, Math.floor(data[i] / step));
      const g = Math.min(levels - 1, Math.floor(data[i + 1] / step));
      const b = Math.min(levels - 1, Math.floor(data[i + 2] / step));
      const key = (r * levels + g) * levels + b;
      const cur = buckets.get(key);
      if (cur) {
        cur.r += data[i];
        cur.g += data[i + 1];
        cur.b += data[i + 2];
        cur.n += 1;
      } else {
        buckets.set(key, { r: data[i], g: data[i + 1], b: data[i + 2], n: 1 });
      }
    }
    const sorted = Array.from(buckets.values()).sort((a, b) => b.n - a.n);
    const N = Math.min(maxColors, sorted.length);
    const out: string[] = [];
    for (let i = 0; i < N; i++) {
      const b = sorted[i];
      const r = Math.round(b.r / b.n);
      const g = Math.round(b.g / b.n);
      const bl = Math.round(b.b / b.n);
      out.push(`rgb(${r},${g},${bl})`);
    }
    return out;
  } catch {
    return [];
  }
}
