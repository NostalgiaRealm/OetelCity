// Every file the game downloads comes in through here, in the page as well as in the world worker (each thread has its own gate).
// A busy host (429, 502, 503, 504), a broken line or an answer that stops too early closes the gate: all downloads of the thread wait together and then ask again, past the browser's own copy, because that can be the short one.
// An error page is never used as data, and a file that does not exist (404) fails at once.
const DRUK = [429, 502, 503, 504], STAP = [1, 2, 4, 8, 16, 30, 30, 30]; // seconds between two tries, unless the host says how long (Retry-After)
let open = 0; // time at which the gate opens again
/** wacht(ms) is called when the downloads have to wait, so that the player can be told. */
export const poort = { wacht: null };
const slaap = (ms, signal) => new Promise((ok, no) => { const t = setTimeout(ok, ms); signal?.addEventListener('abort', () => { clearTimeout(t); no(signal.reason); }, { once: true }); });
const doorlaten = async (signal) => { for (let t; (t = open - performance.now()) > 0;) await slaap(Math.min(t, 1000) + Math.random() * 120, signal); };
const dicht = (ms) => { open = Math.max(open, performance.now() + ms); poort.wacht?.(ms); };
globalThis.addEventListener?.('online', () => { open = 0; }); // the internet is back: do not wait any longer
const hoelang = (r) => { const v = r.headers.get('retry-after'), s = +v; return !v ? 0 : 1000 * Math.min(120, Math.max(0, Number.isFinite(s) ? s : (Date.parse(v) - Date.now()) / 1000 || 0)); };
const uitpakken = async (b) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());

/** Downloads a file. Without lees it gives the bytes, otherwise lees(bytes); when that fails, the answer was damaged and the file is asked for again. Files packed with gzip arrive unpacked (some servers already do that on the way). */
export async function haal(url, { signal, cache, lees } = {}) {
  for (let i = 0, kapot = 0; ; i++) {
    await doorlaten(signal); let fout, ms = 1000 * STAP[i];
    try {
      const r = await fetch(url, { signal, cache: i ? 'reload' : cache });
      if (r.ok) {
        if (/text\/html/.test(r.headers.get('content-type') ?? '')) throw Object.assign(new Error(`the server does not know ${url} and sent a web page`), { vast: true }); // dev servers do this for a missing file
        const b = new Uint8Array(await r.arrayBuffer()), n = r.headers.get('content-encoding') ? 0 : +(r.headers.get('content-length') ?? 0); if (b.length < n) throw new Error(`${url} stopped after ${b.length} of ${n} bytes`); signal?.throwIfAborted();
        try { const u = b[0] === 31 && b[1] === 139 ? await uitpakken(b) : b; return lees ? await lees(u) : u; } catch (e) { throw Object.assign(new Error(`${url} arrived damaged: ${e?.message ?? e}`), { vast: ++kapot > 3 }); }
      }
      fout = Object.assign(new Error(`${r.status} ${url}`), { vast: !DRUK.includes(r.status) }); ms = Math.max(ms, hoelang(r));
    } catch (e) { fout = e; }
    if (signal?.aborted || fout.vast || i >= STAP.length) throw fout; dicht(ms);
  }
}
/** The same for a JSON file. */
export const haalJson = (url, o) => haal(url, { ...o, lees: (b) => JSON.parse(new TextDecoder().decode(b)) });
/** For code that downloads by itself: runs f() again behind the same gate when it fails. */
export async function volhouden(f, keer = 5) { for (let i = 0; ; i++) { await doorlaten(); try { return await f(); } catch (e) { if (i >= keer) throw e; dicht(1000 * STAP[i]); } } }
