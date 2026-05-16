import { getJob } from '@/lib/jobs';
import { resultPath } from '@/lib/storage';
import { promises as fs } from 'node:fs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request, ctx: { params: { id: string } }) {
  const j = getJob(ctx.params.id);
  if (!j || !j.outputFile) return new Response('not found', { status: 404 });
  const p = await resultPath(j.outputFile);
  const data = await fs.readFile(p);
  const url = new URL(req.url);
  const download = url.searchParams.get('download') === '1';
  return new Response(data, {
    headers: {
      'Content-Type': 'image/gif',
      'Content-Length': String(data.length),
      ...(download
        ? { 'Content-Disposition': `attachment; filename="${j.outputFile}"` }
        : {}),
      'Cache-Control': 'public, max-age=300',
    },
  });
}
