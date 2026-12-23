const http = require('http');
const port = process.env.PORT || 3000;
http.createServer((req, res) => { res.writeHead(200, {'Content-Type':'text/plain'}); res.end('ok'); }).listen(port, () => console.log('ping keepalive listening on ' + port));
if (process.env.SELF_URL) setInterval(() => { fetch(process.env.SELF_URL).catch(() => {}); }, 300000);
