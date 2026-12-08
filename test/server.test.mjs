import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { request } from 'node:http';

const root = await mkdtemp(path.join(tmpdir(), 'serve-'));
await mkdir(path.join(root, 'mediapipe'), { recursive: true });
await writeFile(path.join(root, 'index.html'), '<!doctype html><title>t</title><p>hello</p>');
await writeFile(path.join(root, 'mediapipe', 'hand_landmarker.task'), 'model');
const port = 8901 + Math.floor(Math.random() * 200);

const server = spawn(process.execPath, ['server.mjs'], {
  cwd: path.resolve(import.meta.dirname, '..'),
  env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', ROOT: root },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let stderr = '';
server.stderr.on('data', (chunk) => { stderr += chunk; });
await new Promise((resolve, reject) => {
  server.stdout.on('data', (chunk) => { if (String(chunk).includes('http://')) resolve(); });
  server.on('exit', (code) => reject(new Error(`server exited with ${code}: ${stderr}`)));
  setTimeout(() => reject(new Error(`server did not start: ${stderr}`)), 10000);
});
test.after(async () => {
  server.kill('SIGTERM');
  await rm(root, { recursive: true, force: true });
});

const get = (pathname, headers = {}) => new Promise((resolve, reject) => {
  const req = request({ host: '127.0.0.1', port, path: pathname, headers }, (res) => {
    const chunks = [];
    res.on('data', (chunk) => chunks.push(chunk));
    res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString() }));
  });
  req.on('error', reject);
  req.end();
});

test('serves the page with a restrictive policy', async () => {
  const res = await get('/');
  assert.equal(res.status, 200);
  assert.match(res.body, /hello/);
  assert.match(res.headers['content-security-policy'], /default-src 'self'/);
  assert.equal(res.headers['x-content-type-options'], 'nosniff');
});

test('answers /healthz with the running version', async () => {
  const res = await get('/healthz');
  assert.equal(res.status, 200);
  const body = JSON.parse(res.body);
  assert.equal(body.status, 'ok');
  assert.match(body.version, /^\d+\.\d+\.\d+$/);
  assert.equal(typeof body.uptimeSeconds, 'number');
});

test('serves the hand model with a binary content type', async () => {
  const res = await get('/mediapipe/hand_landmarker.task');
  assert.equal(res.status, 200);
  assert.equal(res.headers['content-type'], 'application/octet-stream');
});

test('gzip is used when the client asks for it', async () => {
  const res = await get('/', { 'accept-encoding': 'gzip' });
  assert.equal(res.headers['content-encoding'], 'gzip');
});

test('a path outside the root is not served', async () => {
  const res = await get('/../../etc/passwd');
  assert.equal(res.status, 404);
});

test('a missing file is a 404, not a crash', async () => {
  const res = await get('/nope.js');
  assert.equal(res.status, 404);
});

test('only GET and HEAD are allowed', async () => {
  const res = await new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, path: '/', method: 'POST' }, (r) => { r.resume(); resolve({ status: r.statusCode, headers: r.headers }); });
    req.on('error', reject);
    req.end();
  });
  assert.equal(res.status, 405);
  assert.equal(res.headers.allow, 'GET, HEAD');
});
