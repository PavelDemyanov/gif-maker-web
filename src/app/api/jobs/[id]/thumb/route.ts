import { getJob } from '@/lib/jobs';
import { resultPath } from '@/lib/storage';
import { ensureThumb } from '@/lib/thumb';
import { promises as fs } from 'node:fs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Lightweight 3-frame thumbnail of a completed job's GIF.
 * Generated lazily and cached on disk next to the result.
 */
export async function GET(_req: Request, ctx: { params: { id: string } }) {
  const job = getJob(ctx.params.id);
  if (!job || !job.outputFile) return new Response('not found', { status: 404 });
  const source = await resultPath(job.outputFile);
  const thumbName = job.outputFile.replace(/\.gif$/i, '') + '_thumb.gif';
  const thumb = await resultPath(thumbName);
  try {
    await ensureThumb(source, thumb, 3, 240);
  } catch (e) {
    return new Response(`thumb error: ${e instanceof Error ? e.message : 'unknown'}`, { status: 500 });
  }
  let data: Buffer;
  try {
    data = await fs.readFile(thumb);
  } catch {
    return new Response('thumb missing', { status: 500 });
  }
  return new Response(data, {
    headers: {
      'Content-Type': 'image/gif',
      'Content-Length': String(data.length),
      'Cache-Control': 'public, max-age=86400, immutable',
    },
  });
}
