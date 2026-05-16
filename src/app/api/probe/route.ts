import { NextRequest, NextResponse } from 'next/server';
import { runProbe } from '@/lib/jobs';
import { uploadPath, resultPath } from '@/lib/storage';
import type { GifParams } from '@/lib/ffmpeg';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const body = (await req.json()) as Partial<GifParams> & { file: string; totalFrames: number };
  if (!body.file) return NextResponse.json({ error: 'no file' }, { status: 400 });
  const input = await uploadPath(body.file);
  const dummyOut = await resultPath(`__probe.gif`);
  const params: GifParams = {
    inputPath: input,
    outputPath: dummyOut,
    width: body.width ?? 480,
    height: body.height ?? 360,
    fps: body.fps ?? 15,
    colors: body.colors ?? 128,
    startSec: body.startSec ?? 0,
    endSec: body.endSec ?? Math.min((body.startSec ?? 0) + 2, (body.startSec ?? 0) + (body.totalFrames / (body.fps ?? 15))),
    quality: body.quality ?? 0.7,
    dither: body.dither ?? 'bayer',
    reverse: body.reverse ?? false,
    boomerang: body.boomerang ?? false,
    loop: body.loop ?? true,
    aspect: body.aspect,
    cropPct: body.cropPct,
  };
  try {
    const r = await runProbe({ params, totalFrames: body.totalFrames ?? Math.round(params.fps * (params.endSec - params.startSec)) });
    return NextResponse.json({ ok: true, ...r });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'probe failed' }, { status: 500 });
  }
}
