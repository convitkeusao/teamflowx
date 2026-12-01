import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { createServer, request } from 'node:http';
import { createRealtimeProxy } from '../api/realtime.ts';
import { test } from './spec-runner.mjs';

async function listen(server) {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return 'http://127.0.0.1:' + server.address().port;
}

const origin = 'https://teamflowx.example';
const handshake = {
  origin, upgrade: 'websocket', connection: 'Upgrade',
  'sec-websocket-version': '13', 'sec-websocket-key': 'dGhlIHNhbXBsZSBub25jZQ==',
};
const query = '?EIO=4&transport=websocket';

test('same-host upgrade preserves the browser origin, only the access cookie and data in both directions', async (t) => {
  const backend = createServer();
  const backendUrl = await listen(backend);
  const proxy = createRealtimeProxy(new URL('/socket.io/', backendUrl));
  const frontendUrl = await listen(proxy);
  t.after(() => Promise.all([proxy[Symbol.asyncDispose](), backend[Symbol.asyncDispose]()]));

  let peer;
  const greeting = Buffer.from([0x81, 0x02, 0x6f, 0x6b]);
  backend.on('upgrade', (req, socket) => {
    assert.equal(req.url, '/socket.io/' + query);
    assert.equal(req.headers.origin, origin);
    assert.equal(req.headers.cookie, 'access_token=test-access');
    assert.equal(req.headers.authorization, undefined);
    peer = socket;
    const accept = createHash('sha1').update(req.headers['sec-websocket-key'] +
      '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
    socket.write(Buffer.concat([Buffer.from('HTTP/1.1 101 Switching Protocols\r\n' +
      'Connection: Upgrade\r\nUpgrade: websocket\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n'), greeting]));
    socket.on('end', () => socket.end());
  });
  const clientRequest = request(frontendUrl + '/api/socket.io' + query, { headers: {
    ...handshake, cookie: 'ui=theme; access_token=test-access; refresh_token=private; vercel=private',
    authorization: 'Bearer frontend-only',
  } });
  const upgraded = once(clientRequest, 'upgrade', { signal: AbortSignal.timeout(4000) });
  clientRequest.end();
  const [response, client, head] = await upgraded;
  try {
    assert.equal(response.statusCode, 101);
    assert.equal(response.headers['sec-websocket-accept'], 's3pPLMBiTxaQ9kYGzzhZRbK+xOo=');
    if (head.length) client.unshift(head);
    let bytes;
    while (!(bytes = client.read(greeting.length))) {
      await once(client, 'readable', { signal: AbortSignal.timeout(2000) });
    }
    assert.deepEqual(bytes, greeting);
    const packet = Buffer.from([0x81, 0x82, 1, 2, 3, 4, 0x6e, 0x69]);
    const received = once(peer, 'data', { signal: AbortSignal.timeout(2000) });
    client.write(packet);
    assert.deepEqual((await received)[0], packet);
  } finally {
    const closed = once(peer, 'close', { signal: AbortSignal.timeout(2000) });
    client.destroy();
    await closed;
  }
});

test('gateway origin rejections reach the browser and ordinary HTTP never opens a WebSocket', async (t) => {
  const backend = createServer();
  let attempts = 0;
  backend.on('upgrade', (req, socket) => {
    attempts++;
    assert.equal(req.headers.origin, 'https://another.example');
    socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\nContent-Length: 0\r\n\r\n');
  });
  const backendUrl = await listen(backend);
  const proxy = createRealtimeProxy(new URL('/socket.io/', backendUrl));
  const frontendUrl = await listen(proxy);
  t.after(() => Promise.all([proxy[Symbol.asyncDispose](), backend[Symbol.asyncDispose]()]));
  const ordinary = await fetch(frontendUrl + '/api/socket.io?EIO=4&transport=polling');
  assert.equal(ordinary.status, 426);
  const denied = request(frontendUrl + '/api/socket.io/' + query, {
    headers: { ...handshake, origin: 'https://another.example' },
  });
  const reply = once(denied, 'response', { signal: AbortSignal.timeout(4000) });
  denied.end();
  const [response] = await reply;
  response.resume();
  assert.equal(response.statusCode, 403);
  assert.equal(attempts, 1);
});
