import { record } from 'rrweb';

export type InitOptions = {
  projectKey: string;
  endpoint: string;
  companyName?: string;
  maskAllInputs?: boolean;
  blockSelector?: string;
  maskTextSelector?: string;
  checkoutEveryNth?: number;
  flushIntervalMs?: number;
  maxBatchBytes?: number;
  meta?: Record<string, string>;
};

export function initReplay(opts: InitOptions) {
  const sessionId = crypto.randomUUID();
  let q: any[] = [];
  let bytes = 0;
  let seq = 0;

  function toNDJSON(events: any[]) {
    const base = {
      projectKey: opts.projectKey,
      sessionId,
      ts: Date.now(),
      meta: { ...opts.meta, companyName: opts.companyName || '', url: location.href }
    };
    const lines = events.map((e, i) => JSON.stringify({ ...base, seq: seq + i, e }));
    return new TextEncoder().encode(lines.join('\n'));
  }

  async function compress(u8: Uint8Array) {
    if ('CompressionStream' in window) {
      const cs = (window as any).CompressionStream('br');
      const w = cs.writable.getWriter(); 
      await w.write(u8); 
      await w.close();
      const buf = await new Response(cs.readable).arrayBuffer();
      return { body: new Uint8Array(buf), encoding: 'br' as const };
    }
    return { body: u8, encoding: undefined };
  }

  async function flush() {
    if (!q.length) return;
    const events = q; q = [];
    seq += events.length;

    const ndjson = toNDJSON(events);
    const { body, encoding } = await compress(ndjson);
    const blob = new Blob([body as BlobPart], { type: 'application/x-ndjson' });
    const url = `${opts.endpoint}?v=1`;

    const ok = 'sendBeacon' in navigator && (navigator as any).sendBeacon(url, blob);
    if (!ok) {
      await fetch(url, {
        method: 'POST',
        body: blob,
        headers: encoding ? { 'Content-Encoding': encoding } : undefined,
        keepalive: true,
        mode: 'cors'
      });
    }
    bytes = 0;
  }

  const iv = setInterval(() => void flush(), opts.flushIntervalMs ?? 4000);
  addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') void flush(); });
  addEventListener('pagehide', () => void flush());

  record({
    emit(e) {
      const s = JSON.stringify(e);
      bytes += s.length;
      q.push(e);
      if (bytes > (opts.maxBatchBytes ?? 200_000)) void flush();
    },
    maskAllInputs: opts.maskAllInputs ?? true,
    blockSelector: opts.blockSelector,
    maskTextSelector: opts.maskTextSelector,
    checkoutEveryNth: opts.checkoutEveryNth ?? 1200
  });

  return { sessionId, stop(){ clearInterval(iv); void flush(); } };
}
