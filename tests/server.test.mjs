import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const SERVER_PATH = path.join(ROOT_DIR, 'web', 'server.mjs');

function rawHttpGet(baseUrl, rawPath) {
  const url = new URL(baseUrl);
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: url.hostname,
        port: Number(url.port),
        method: 'GET',
        path: rawPath,
        headers: { Connection: 'close' },
      },
      (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            text: Buffer.concat(chunks).toString('utf8'),
          });
        });
      }
    );
    req.on('error', reject);
    req.end();
  });
}

async function startIsolatedServer() {
  const tempDataRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'videoradar-server-test-'));
  const child = spawn(process.execPath, [SERVER_PATH], {
    cwd: ROOT_DIR,
    env: {
      ...process.env,
      HOST: '127.0.0.1',
      PORT: '0',
      VIDEORADAR_SILENT: '0',
      VIDEORADAR_DISABLE_TELEGRAM: '1',
      VIDEORADAR_DATA_ROOT: tempDataRoot,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let stdout = '';
  let stderr = '';

  let baseUrl;
  try {
    baseUrl = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error(`Server startup timeout.\nstdout:\n${stdout}\nstderr:\n${stderr}`));
      }, 8000);

      const onStdout = (chunk) => {
        stdout += chunk.toString('utf8');
        const match = stdout.match(/http:\/\/127\.0\.0\.1:(\d+)/);
        if (match) {
          clearTimeout(timer);
          child.stdout.off('data', onStdout);
          child.off('exit', onEarlyExit);
          child.off('error', onError);
          resolve(match[0]);
        }
      };

      const onError = (err) => {
        clearTimeout(timer);
        reject(err);
      };

      const onEarlyExit = (code, signal) => {
        clearTimeout(timer);
        reject(
          new Error(`Server exited early (code=${code}, signal=${signal}).\nstdout:\n${stdout}\nstderr:\n${stderr}`)
        );
      };

      child.stdout.on('data', onStdout);
      child.stderr.on('data', (chunk) => {
        stderr += chunk.toString('utf8');
      });
      child.once('error', onError);
      child.once('exit', onEarlyExit);
    });
  } catch (err) {
    try {
      if (child.exitCode === null && !child.killed) child.kill('SIGKILL');
    } catch {
      // ignore
    }
    fs.rmSync(tempDataRoot, { recursive: true, force: true });
    throw err;
  }

  const stop = async () => {
    try {
      if (child.exitCode === null && !child.killed) {
        const exitPromise = new Promise((resolve) => child.once('exit', resolve));
        child.kill('SIGTERM');
        const forceKill = setTimeout(() => {
          if (child.exitCode === null) {
            try {
              child.kill('SIGKILL');
            } catch {
              // ignore
            }
          }
        }, 2000);
        forceKill.unref();
        await exitPromise;
        clearTimeout(forceKill);
      }
    } finally {
      fs.rmSync(tempDataRoot, { recursive: true, force: true });
    }
  };

  return { baseUrl, child, stop };
}

test('web/server.mjs HTTP static serving, path traversal guard, read-only GET APIs, error resilience, and SSE', async () => {
  const srv = await startIsolatedServer();
  try {
    // 1. Static files: /, /styles.css, /app.js
    const [indexRes, cssRes, jsRes] = await Promise.all([
      fetch(`${srv.baseUrl}/`),
      fetch(`${srv.baseUrl}/styles.css`),
      fetch(`${srv.baseUrl}/app.js`),
    ]);
    assert.equal(indexRes.status, 200);
    assert.match(indexRes.headers.get('content-type') || '', /text\/html/i);
    assert.match(await indexRes.text(), /VideoRadar/);

    assert.equal(cssRes.status, 200);
    assert.match(cssRes.headers.get('content-type') || '', /text\/css/i);
    assert.ok((await cssRes.text()).length > 100);

    assert.equal(jsRes.status, 200);
    assert.match(jsRes.headers.get('content-type') || '', /javascript/i);
    assert.ok((await jsRes.text()).length > 100);

    // 2. Path traversal protection (both raw /../ and URL-encoded traversal to real package.json)
    const encodedTraversal = await rawHttpGet(srv.baseUrl, '/..%2F..%2Fpackage.json');
    assert.ok([400, 403, 404].includes(encodedTraversal.status), `Unexpected status ${encodedTraversal.status}`);
    assert.doesNotMatch(encodedTraversal.text, /"name"\s*:\s*"videoradar"/);

    const plainTraversal = await rawHttpGet(srv.baseUrl, '/../package.json');
    assert.ok([400, 403, 404].includes(plainTraversal.status), `Unexpected status ${plainTraversal.status}`);
    assert.doesNotMatch(plainTraversal.text, /"name"\s*:\s*"videoradar"/);

    // 3. Read-only GET APIs (deterministic against isolated empty data root)
    const overviewRes = await fetch(`${srv.baseUrl}/api/overview`);
    assert.equal(overviewRes.status, 200);
    const overview = await overviewRes.json();
    assert.ok(Array.isArray(overview.entries));
    assert.ok(Array.isArray(overview.channels));
    assert.ok(overview.queueStats && typeof overview.queueStats === 'object');
    assert.ok(overview.asrConfig && typeof overview.asrConfig.provider === 'string');

    const healthRes = await fetch(`${srv.baseUrl}/api/system/health`);
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.equal(typeof health.checkedAt, 'string');
    assert.ok(health.tools && typeof health.tools === 'object');
    assert.ok(health.storage && typeof health.storage.reportCount === 'number');
    assert.ok(health.cookies && typeof health.cookies.exists === 'boolean');
    assert.ok(health.startup && typeof health.startup.enabled === 'boolean');

    const profileRes = await fetch(`${srv.baseUrl}/api/profile`);
    assert.equal(profileRes.status, 200);
    const profile = await profileRes.json();
    assert.equal(profile.path, 'videoradar.profile.md');
    assert.equal(typeof profile.content, 'string');

    const integrationsRes = await fetch(`${srv.baseUrl}/api/integrations`);
    assert.equal(integrationsRes.status, 200);
    const integrations = await integrationsRes.json();
    assert.ok(integrations.telegram && typeof integrations.telegram.enabled === 'boolean');
    assert.equal('botToken' in integrations.telegram, false);
    assert.ok(integrations.cookies && typeof integrations.cookies.mode === 'string');

    const chatsRes = await fetch(`${srv.baseUrl}/api/library/chats`);
    assert.equal(chatsRes.status, 200);
    const chats = await chatsRes.json();
    assert.ok(Array.isArray(chats.sessions));
    assert.ok(chats.sessions.length >= 1);
    assert.equal(typeof chats.activeSessionId, 'string');

    // 4. Unknown API route -> 404 & malformed JSON POST -> 400 without crashing server
    const notFoundGet = await fetch(`${srv.baseUrl}/api/does-not-exist`);
    assert.equal(notFoundGet.status, 404);
    await notFoundGet.text();

    const notFoundPost = await fetch(`${srv.baseUrl}/api/does-not-exist`, { method: 'POST' });
    assert.equal(notFoundPost.status, 404);
    await notFoundPost.text();

    const badJsonPost = await fetch(`${srv.baseUrl}/api/extract/url`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{invalid-json',
    });
    assert.ok([400, 404, 405].includes(badJsonPost.status), `Expected 400/404/405, got ${badJsonPost.status}`);
    assert.equal(badJsonPost.status, 400);
    const badJsonBody = await badJsonPost.json();
    assert.equal(typeof badJsonBody.error, 'string');

    // Confirm server stayed healthy after invalid request
    const postErrorOverview = await fetch(`${srv.baseUrl}/api/overview`);
    assert.equal(postErrorOverview.status, 200);
    await postErrorOverview.text();

    // 5. SSE stream (/api/events) + clean AbortController disconnect
    const ac = new AbortController();
    const sseRes = await fetch(`${srv.baseUrl}/api/events`, { signal: ac.signal });
    assert.equal(sseRes.status, 200);
    assert.match(sseRes.headers.get('content-type') || '', /text\/event-stream/i);

    const reader = sseRes.body.getReader();
    const firstChunk = await reader.read();
    const text = new TextDecoder().decode(firstChunk.value || new Uint8Array());
    assert.match(text, /event:\s*connected/);

    ac.abort();
    await reader.cancel().catch(() => {});
  } finally {
    await srv.stop();
  }
});
