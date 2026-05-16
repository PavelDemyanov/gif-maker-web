import { NextResponse } from 'next/server';
import { getJob, deleteJob } from '@/lib/jobs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_req: Request, ctx: { params: { id: string } }) {
  const j = getJob(ctx.params.id);
  if (!j) return NextResponse.json({ error: 'not found' }, { status: 404 });
  return NextResponse.json({ job: j });
}

export async function DELETE(_req: Request, ctx: { params: { id: string } }) {
  deleteJob(ctx.params.id);
  return NextResponse.json({ ok: true });
}
