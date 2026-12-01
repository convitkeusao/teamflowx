import { createServer, request as requestHttp, STATUS_CODES, type OutgoingHttpHeaders } from 'node:http';
import { request as requestHttps } from 'node:https';
import { pipeline, type Duplex } from 'node:stream';

function rejectUpgrade(client: Duplex, status: number) {
  if (client.destroyed || client.writableEnded) return;
  client.end('HTTP/1.1 ' + status + ' ' + (STATUS_CODES[status] ?? 'Error') +
    '\r\nConnection: close\r\nContent-Length: 0\r\n\r\n');
}

export function createRealtimeProxy(endpoint: URL) {
  const connect = endpoint.protocol === 'https:' ? requestHttps : requestHttp;
  const server = createServer((_request, response) => {
    response.writeHead(426, { Upgrade: 'websocket', 'Cache-Control': 'no-store' }).end();
  });

  server.on('upgrade', (request, client, clientHead) => {
    client.on('error', () => client.destroy());
    const target = new URL(endpoint);
    const url = request.url ?? '';
    const queryAt = url.indexOf('?');
    if (queryAt >= 0) target.search = url.slice(queryAt);
    const origin = request.headers.origin;
    if (request.method !== 'GET' || request.headers.upgrade?.toLowerCase() !== 'websocket' ||
        target.searchParams.get('transport') !== 'websocket' || !origin) {
      rejectUpgrade(client, 400);
      return;
    }

    const headers: OutgoingHttpHeaders = { Origin: origin, Connection: 'Upgrade', Upgrade: 'websocket' };
    for (const name of ['sec-websocket-key', 'sec-websocket-version', 'sec-websocket-protocol', 'sec-websocket-extensions']) {
      if (request.headers[name]) headers[name] = request.headers[name];
    }
    // The gateway authenticates this cookie. Other cookies belong to the frontend host.
    const accessCookie = request.headers.cookie?.split(';').map(pair => pair.trim())
      .find(pair => pair.startsWith('access_token='));
    if (accessCookie) headers.Cookie = accessCookie;

    const upstream = connect(target, { headers, agent: false });
    const deadline = setTimeout(() => {
      rejectUpgrade(client, 504);
      upstream.destroy();
    }, 10_000).unref();
    const cancel = () => upstream.destroy();
    client.once('close', cancel);
    upstream.once('close', () => clearTimeout(deadline));
    upstream.on('error', () => rejectUpgrade(client, 502));
    upstream.once('response', response => {
      const status = response.statusCode ?? 502;
      rejectUpgrade(client, status >= 400 && status <= 599 ? status : 502);
      response.destroy();
    });
    upstream.once('upgrade', (response, remote, remoteHead) => {
      clearTimeout(deadline);
      client.removeListener('close', cancel);
      const accept = response.headers['sec-websocket-accept'];
      if (client.destroyed || client.writableEnded || response.statusCode !== 101 || !accept) {
        remote.destroy();
        rejectUpgrade(client, 502);
        return;
      }
      const reply = ['HTTP/1.1 101 Switching Protocols', 'Connection: Upgrade', 'Upgrade: websocket',
        'Sec-WebSocket-Accept: ' + accept];
      for (const name of ['sec-websocket-protocol', 'sec-websocket-extensions']) {
        if (response.headers[name]) reply.push(name + ': ' + response.headers[name]);
      }
      client.write(reply.join('\r\n') + '\r\n\r\n');
      if (remoteHead.length) client.write(remoteHead);
      if (clientHead.length) remote.write(clientHead);
      // Both sockets are duplex. Pipeline propagates backpressure, errors and closure to the other peer.
      pipeline(client, remote, client, () => {});
    });
    upstream.end();
  });
  return server;
}

export default createRealtimeProxy(new URL('https://teamflowx-api-production.up.railway.app/socket.io/'));
