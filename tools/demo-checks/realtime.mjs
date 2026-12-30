// Real servers for the claims of module 42b: a small WebSocket server and an SSE server, both on 127.0.0.1.
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
const J = JSON.stringify;
export async function realtime({ chrome, ok }) {
  const frame = (op, data) => Buffer.concat([Buffer.from([0x80 | op, data.length]), data]), text = (s) => frame(1, Buffer.from(s)), sse = []; // short frames only
  const srv = createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    if (u.pathname === '/sse') {
      sse.push(req.headers['last-event-id'] ?? null); if (sse.length > 2) { res.writeHead(204); return res.end(); } // 204: stop for ever
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' }); return res.end(sse.length === 1 ? 'retry: 50\n: comment\n\nid: 7\ndata: one\ndata: two\n\nevent: price\ndata: 5\n\ndata: unfinished' : 'data:again\n\n');
    }
    res.writeHead(200, { 'content-type': 'text/html' }); res.end('<!doctype html><title>x</title>');
  });
  srv.on('upgrade', (req, sock) => {
    sock.on('error', () => {}); if (req.url === '/refuse') return sock.end('HTTP/1.1 403 Forbidden\r\nContent-Length: 0\r\n\r\n');
    sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + createHash('sha1').update(req.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\r\n\r\n'); sock.write(text('welcome')); let buf = Buffer.alloc(0), closing = false;
    sock.on('data', (d) => { buf = Buffer.concat([buf, d]); while (buf.length >= 6) { const op = buf[0] & 15, n = buf[1] & 127; if (buf.length < 6 + n) return; const m = buf.subarray(2, 6), b = Buffer.from(buf.subarray(6, 6 + n)).map((x, i) => x ^ m[i & 3]); buf = buf.subarray(6 + n);
      if (op === 8) { if (!closing) sock.write(frame(8, b)); sock.end(); } else if (String(b) === 'drop') sock.destroy(); else if (String(b) === 'bye') { closing = true; sock.write(frame(8, Buffer.concat([Buffer.from([4001 >> 8, 4001 & 255]), Buffer.from('kicked')]))); } else sock.write(text('echo ' + b)); } });
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const at = `127.0.0.1:${srv.address().port}`, p = await chrome.page(`http://${at}/`);
  try {
    // the same client code with the real WebSocket and with the mock must write the same log
    const mock = /\/\/<socket>\n([\s\S]*?)\n\/\/<\/socket>/.exec(await readFile(new URL('../../engine/sandbox/common.js', import.meta.url), 'utf8'))[1];
    const client = (cls, last) => `(async()=>{const W=${cls},log=[],s=new W('ws://${at}/chat');log.push('state '+s.readyState);try{s.send('early')}catch(e){log.push(e.name)}s.addEventListener('open',()=>log.push('open '+s.readyState));s.addEventListener('message',(e)=>log.push('message '+e.data));s.addEventListener('error',()=>log.push('error'));const end=new Promise(r=>s.addEventListener('close',(e)=>{log.push('close '+[e.code,e.reason,e.wasClean,s.readyState]);r()}));await new Promise(r=>setTimeout(r,150));s.send('a');s.send('b');await new Promise(r=>setTimeout(r,150));${last};await end;s.send('late');return log})()`;
    const fake = `(${mock},mockWebSocket((peer)=>{peer.send('welcome');peer.onmessage=(d)=>d==='drop'?peer.close(1006):d==='bye'?peer.close(4001,'kicked'):peer.send('echo '+d)}))`.replace('(function', '(()=>{function').replace(/^\(\(\)=>\{function([\s\S]*)\n\},mockWebSocket\(/, '(()=>{function$1\n}return mockWebSocket(').replace(/\)$/, '})()');
    for (const last of [`s.close(1000,'done')`, `s.close(4000,'mine')`, `s.send('bye')`, `s.send('drop')`]) { const real = await p.eval(client('WebSocket', last)), model = await p.eval(client(fake, last)); ok(J(real) === J(model), `mockWebSocket, ${last}: real ${J(real)} but mock ${J(model)}`); }
    const refused = await p.eval(`new Promise(r=>{const l=[],s=new WebSocket('ws://${at}/refuse');s.onerror=()=>l.push('error');s.onopen=()=>l.push('open');s.onclose=(e)=>{l.push('close '+e.code);r(l)}})`); ok(J(refused) === '["error","close 1006"]', 'a refused WebSocket: ' + J(refused));
    const es = await p.eval(`(async()=>{const l=[],s=new EventSource('/sse');s.onmessage=(e)=>l.push([e.data,e.lastEventId]);s.addEventListener('price',(e)=>l.push(['price',e.data]));s.onerror=()=>l.push('error '+s.readyState);const t=Date.now();while(s.readyState!==2&&Date.now()-t<9000)await new Promise(r=>setTimeout(r,20));return l})()`);
    ok(J(es) === J([['one\ntwo', '7'], ['price', '5'], 'error 0', ['again', '7'], 'error 0', 'error 2']), 'EventSource: ' + J(es)); ok(J(sse) === '[null,"7","7"]', 'Last-Event-ID: ' + J(sse));
  } finally { await p.close(); srv.closeAllConnections(); srv.close(); }
}
