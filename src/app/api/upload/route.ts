import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'node:fs';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { paths, uploadPath } from '@/lib/storage';
import { probeVideo } from '@/lib/ffmpeg';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const form = await req.formData();
  const file = form.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'No file' }, { status: 400 });
  }
  const ext = path.extname(file.name).toLowerCase() || '.mp4';
  const id = randomBytes(8).toString('hex');
  const safeBase = path
    .basename(file.name, ext)
    .replace(/[^a-zA-Zа-яА-Я0-9_-]/g, '_')
    .slice(0, 40) || 'video';
  const filename = `${safeBase}_${id}${ext}`;
  const dest = await uploadPath(filename);
  const buf = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(dest, buf);

  try {
    const info = await probeVideo(dest);
    return NextResponse.json({
      ok: true,
      file: filename,
      displayName: file.name,
      sizeBytes: buf.byteLength,
      info,
    });
  } catch (e) {
    await fs.unlink(dest).catch(() => {});
    return NextResponse.json({ error: e instanceof Error ? e.message : 'probe failed' }, { status: 400 });
  }
}

export async function GET() {
  const p = await paths();
  return NextResponse.json({ uploadsDir: p.UPLOADS });
}
