const http = require('http');
const port = process.env.PORT || 3000;
const INTERVAL_MS = 60 * 1000;
const TARGETS = [
  { name: 'Northflank', url: 'https://p01--xray-vless-ws--spgjj4tnjz2l.code.run/' },
  { name: 'Germany', url: 'https://yuhwsnode.mars.hosting2030.org/' },
  { name: 'Wasmer', url: 'https://python-yuh1287914134.wasmer.app/' },
  { name: 'Nanpod', url: 'https://nanpod-sg-ce6jpzm3.gcorecdn.com/' },
  { name: 'TurkeyCDN', url: 'https://hokas-tr-b904c6.gcorecdn.com/' },
  { name: 'Turkey2', url: 'https://hokas-tr2-ppb9ta7w.gcorecdn.com/' },
  { name: 'Kmer', url: 'https://77.216.160.185/' },
  { name: 'Finland', url: 'https://sputnt.4evr.sh/' },
  { name: 'Turkey', url: 'https://node-b904c6-13-143-223-132.sslip.io/health' },
  { name: 'Unbroker', url: 'https://ws-1vvz73h.apps.unbroker.cloud/' },
  { name: 'Lagos', url: 'https://lagos-node-kai.sites.naijabase.dev/' },
];
if (process.env.SELF_URL) TARGETS.push({ name: 'Self', url: process.env.SELF_URL });
process.on('unhandledRejection', (err) => console.error('[error] unhandledRejection:', err && err.message ? err.message : err));
process.on('uncaughtException', (err) => console.error('[error] uncaughtException:', err && err.message ? err.message : err));
async function pingOne(target) {
  const started = Date.now();
  try {
    const res = await fetch(target.url, { signal: AbortSignal.timeout(30000), redirect: 'follow' });
    try { await res.arrayBuffer(); } catch (_) {}
    console.log(`[ping] ${new Date().toISOString()} ${target.name} ${target.url} -> ${res.status} (${Date.now() - started}ms)`);
  } catch (err) {
    console.error(`[ping] ${new Date().toISOString()} ${target.name} ${target.url} -> ERROR ${err && err.message ? err.message : err} (${Date.now() - started}ms)`);
  }
}
async function pingAll() {
  try {
    await Promise.allSettled(TARGETS.map(pingOne));
  } catch (err) {
    console.error('[ping] cycle error:', err && err.message ? err.message : err);
  }
}
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('ok\n');
}).listen(port, () => {
  console.log(`[server] listening on ${port}; targets: ${TARGETS.map((t) => t.name).join(', ')} · interval ${INTERVAL_MS / 1000}s`);
  pingAll();
  setInterval(pingAll, INTERVAL_MS);
});
