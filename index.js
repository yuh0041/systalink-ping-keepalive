const http = require('http');
const net = require('net');

const port = process.env.PORT || 3000;
const ROLE = (process.env.ROLE || 'dakar').toLowerCase();const INTERVAL_MS = 60 * 1000;
const TARGETS = [
  { name: 'Northflank', url: 'https://p01--xray-vless-ws--spgjj4tnjz2l.code.run/' },
  { name: 'Germany', url: 'https://yuhwsnode.mars.hosting2030.org/' },
  { name: 'Wasmer', url: 'https://python-yuh1287914134.wasmer.app/' },
  { name: 'Nanpod', url: 'https://nanpod-sg-ce6jpzm3.gcorecdn.com/' },
  { name: 'TurkeyCDN', url: 'https://hokas-tr-b904c6.gcorecdn.com/' },
  { name: 'Turkey2', url: 'https://hokas-tr2-ppb9ta7w.gcorecdn.com/' },
  { name: 'Kmer', type: 'tcp', host: '77.216.160.185', port: 2269 },
  { name: 'Finland', url: 'https://sputnt.4evr.sh/' },
  { name: 'Turkey', url: 'https://node-b904c6-13-143-223-132.sslip.io/health' },
  { name: 'Unbroker', url: 'https://ws-1vvz73h.apps.unbroker.cloud/' },
  { name: 'Lagos', url: 'https://lagos-node-kai.sites.naijabase.dev/' },
];
if (process.env.SELF_URL) TARGETS.push({ name: 'Self', url: process.env.SELF_URL });
process.on('unhandledRejection', (err) => console.error('[error] unhandledRejection:', err && err.message ? err.message : err));
process.on('uncaughtException', (err) => console.error('[error] uncaughtException:', err && err.message ? err.message : err));
function pingTcp(target) {
  const started = Date.now();
  const dest = `tcp://${target.host}:${target.port}`;
  return new Promise((resolve) => {
    let done = false;
    const finish = () => { if (!done) { done = true; resolve(); } };
    const socket = net.connect({ host: target.host, port: target.port });
    socket.setTimeout(5000);
    socket.once('connect', () => {
      console.log(`[ping] ${new Date().toISOString()} ${target.name} ${dest} -> OPEN (${Date.now() - started}ms)`);
      socket.destroy();
      finish();
    });
    socket.once('timeout', () => {
      console.error(`[ping] ${new Date().toISOString()} ${target.name} ${dest} -> ERROR timeout after 5000ms (${Date.now() - started}ms)`);
      socket.destroy();
      finish();
    });
    socket.once('error', (err) => {
      if (!done) console.error(`[ping] ${new Date().toISOString()} ${target.name} ${dest} -> ERROR ${err && err.message ? err.message : err} (${Date.now() - started}ms)`);
      socket.destroy();
      finish();
    });
  });
}
async function pingOne(target) {
  if (target.type === 'tcp') return pingTcp(target);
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
  console.log(`[server] listening on ${port}; targets: ${TARGETS.map((t) => t.name).join(', ')} interval ${INTERVAL_MS / 1000}s`);
  if (ROLE === 'dakar') { console.log('[ws-only] dakar HTTP keepalive disabled; WS long connection only'); } else { pingAll(); setInterval(pingAll, INTERVAL_MS); } if (false)
  setInterval(pingAll, INTERVAL_MS);
});
require('./ws');
