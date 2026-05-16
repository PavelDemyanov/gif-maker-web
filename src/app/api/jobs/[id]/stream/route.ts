import { getJob, subscribe } from '@/lib/jobs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_req: Request, ctx: { params: { id: string } }) {
  const id = ctx.params.id;
  const job = getJob(id);
  if (!job) return new Response('not found', { status: 404 });

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const enc = new TextEncoder();
      const send = () => {
        const j = getJob(id);
        if (!j) return;
        controller.enqueue(enc.encode(`data: ${JSON.stringify(j)}\n\n`));
        if (j.stage === 'done' || j.stage === 'error') {
          unsub();
          controller.close();
        }
      };
      const unsub = subscribe(id, send);
      send(); // immediate
    },
    cancel() {
      // subscription is cleaned up in start via unsub closure
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}
