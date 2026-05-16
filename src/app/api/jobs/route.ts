import { NextRequest, NextResponse } from 'next/server';
import { listJobs, startEncodeJob } from '@/lib/jobs';
import { uploadPath, resultPath } from '@/lib/storage';
import type { GifParams } from '@/lib/ffmpeg';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({ jobs: listJobs() });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    file: string;
    name?: string;
    sourceVideo?: string;
    duration: number;
    params: Omit<GifParams, 'inputPath' | 'outputPath'>;
    estimatedSize?: number;
  };
  if (!body.file) return NextResponse.json({ error: 'no file' }, { status: 400 });
  const input = await uploadPath(body.file);
  const out = await resultPath(`${body.name || 'gif'}.gif`); // placeholder; real name assigned in jobs.ts

  const params: GifParams = {
    inputPath: input,
    outputPath: out,
    ...body.params,
  };
  const job = await startEncodeJob({
    params,
    meta: {
      name: body.name || 'gif',
      sourceVideo: body.sourceVideo || body.file,
      width: params.width,
      height: params.height,
      fps: params.fps,
      colors: params.colors,
      duration: body.duration,
      quality: params.quality,
      dither: params.dither,
      reverse: params.reverse,
      boomerang: params.boomerang,
      loop: params.loop,
      estimatedSize: body.estimatedSize,
    },
  });
  return NextResponse.json({ ok: true, job });
}
