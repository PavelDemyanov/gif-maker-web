import { NextResponse } from 'next/server';
import { totalUsedBytes, planCleanup, performCleanup } from '@/lib/jobs';
import { STORAGE_LIMIT_BYTES } from '@/lib/storage-policy';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const used = totalUsedBytes();
  const plan = planCleanup();
  return NextResponse.json({
    usedBytes: used,
    limitBytes: STORAGE_LIMIT_BYTES,
    overage: Math.max(0, used - STORAGE_LIMIT_BYTES),
    cleanupCandidates: plan.map((c) => ({
      id: c.id,
      name: c.name,
      outputFile: c.outputFile,
      outputSize: c.outputSize,
      finishedAt: c.finishedAt,
    })),
  });
}

export async function POST() {
  const plan = planCleanup();
  const freed = await performCleanup(plan);
  return NextResponse.json({ ok: true, freedBytes: freed, removed: plan.length });
}
