import { createServer, request } from 'node:http';
import { timingSafeEqual } from 'node:crypto';

const HOST = '127.0.0.1';
const ROUTE = '/dsh-collab/hint';
const BODY = '{"version":1}';
const MAX_BODY_BYTES = 128;

function checkToken(token) {
  // Provision a fresh high-entropy token out of band (for example randomBytes(32).toString('hex')).
  if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{32,256}$/.test(token)) {
    throw new TypeError('transport token must contain 32–256 ASCII letters, numbers, underscores or hyphens.');
  }
  return Buffer.from(`Bearer ${token}`);
}

function checkEndpoint(endpoint) {
  if (typeof endpoint !== 'string') throw new TypeError('transport endpoint must be a loopback HTTP URL.');
  const url = new URL(endpoint);
  if (url.protocol !== 'http:' || url.hostname !== HOST || !url.port || url.username || url.password
    || url.pathname !== ROUTE || url.search || url.hash || url.origin + ROUTE !== endpoint) {
    throw new TypeError('transport endpoint must be an explicit 127.0.0.1 HTTP port and the hint route.');
  }
  return url;
}

// This is an optional wake-up channel, not a message bus or authority boundary.
// Its only permitted effect is to request a fresh read of the durable TeamStore.
// It is deliberately not started by the Host plugin until endpoint discovery,
// token provisioning and migration lifecycle have an explicit product contract.
export async function createLoopbackHintReceiver({ token, onHint, report = () => {}, port = 0 }) {
  const authorization = checkToken(token);
  if (typeof onHint !== 'function' || typeof report !== 'function') throw new TypeError('onHint and report must be functions.');
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new TypeError('transport port must be 0–65535.');
  let endpoint;
  let closed = false;
  const safeReport = error => { try { report(error); } catch {} };
  const server = createServer({ maxHeaderSize: 4096, requestTimeout: 2000, headersTimeout: 2000 }, async (req, res) => {
    const reject = status => {
      res.writeHead(status, { Connection: 'close', 'Content-Length': '0' });
      res.end();
      req.resume();
    };
    if (closed) return reject(503);
    if (req.headers.host !== new URL(endpoint).host || req.headers.origin !== undefined) return reject(403);
    const supplied = Buffer.from(req.headers.authorization || '');
    if (supplied.length !== authorization.length || !timingSafeEqual(supplied, authorization)) return reject(401);
    if (req.method !== 'POST' || req.url !== ROUTE) return reject(404);
    if (req.headers['content-type'] !== 'application/json') return reject(415);
    if (Number(req.headers['content-length']) > MAX_BODY_BYTES) return reject(413);
    let size = 0;
    const chunks = [];
    try {
      for await (const chunk of req) {
        size += chunk.length;
        if (size > MAX_BODY_BYTES) return reject(413);
        chunks.push(chunk);
      }
      const value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      if (!value || Array.isArray(value) || Object.keys(value).length !== 1 || value.version !== 1) return reject(400);
    } catch {
      if (!res.destroyed) reject(400);
      return;
    }
    // Never await a scan or expose its result over HTTP. The receiver promises
    // only hint acceptance, not durable delivery or successful Agent execution.
    if (closed) return reject(503);
    try { Promise.resolve(onHint()).catch(safeReport); } catch (error) { safeReport(error); }
    res.writeHead(204, { 'Content-Length': '0' });
    res.end();
  });
  server.maxConnections = 32;
  server.maxRequestsPerSocket = 16;
  server.setTimeout(2000, socket => socket.destroy());
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, HOST, () => {
      endpoint = `http://${HOST}:${server.address().port}${ROUTE}`;
      server.removeListener('error', reject);
      resolve();
    });
  });
  server.on('error', safeReport);
  server.unref();
  let closing;
  return {
    endpoint,
    close() {
      if (!closing) {
        closed = true;
        closing = new Promise((resolve, reject) => {
          server.close(error => error ? reject(error) : resolve());
          server.closeAllConnections();
        });
      }
      return closing;
    }
  };
}

// Call only AFTER a durable transaction succeeds. false means use the existing
// watcher/poll path; never retry the durable write based on this result.
export function notifyLoopbackHint({ endpoint, token, timeoutMs = 500 }) {
  const url = checkEndpoint(endpoint);
  checkToken(token);
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 5000) throw new TypeError('transport timeout must be 1–5000ms.');
  return new Promise(resolve => {
    let finished = false;
    let deadline;
    const finish = success => {
      if (finished) return;
      finished = true;
      clearTimeout(deadline);
      resolve(success);
    };
    const req = request(url, {
      method: 'POST', agent: false,
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(BODY), Connection: 'close' }
    }, res => {
      finish(res.statusCode === 204);
      res.destroy();
    });
    req.on('error', () => finish(false));
    deadline = setTimeout(() => { finish(false); req.destroy(); }, timeoutMs);
    req.end(BODY);
  });
}
