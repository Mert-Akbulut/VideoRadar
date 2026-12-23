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

async function startIsolatedServer({ seedFn = null, extraEnv = {} } = {}) {
  const tempDataRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'videoradar-server-test-'));
  if (typeof seedFn === 'function') {
    seedFn(tempDataRoot);
  }
  const child = spawn(process.execPath, [SERVER_PATH], {
    cwd: ROOT_DIR,
    env: {
      ...process.env,
      HOST: '127.0.0.1',
      PORT: '0',
      VIDEORADAR_SILENT: '0',
      VIDEORADAR_DISABLE_TELEGRAM: '1',
      VIDEORADAR_DEMO_MODE: '0',
      VIDEORADAR_DATA_ROOT: tempDataRoot,
      ...extraEnv,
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
          child.stdout.on('data', (restChunk) => {
            stdout += restChunk.toString('utf8');
          });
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

  return {
    baseUrl,
    child,
    tempDataRoot,
    getStdout: () => stdout,
    stop,
  };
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
    assert.deepEqual(overview.demoMode, {
      enabled: false,
      usedScans: 0,
      maxScans: 5,
      remainingScans: 5,
    });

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

test('report read/unread API persists readAt cross-device, preserves user-notes Durum, and handles legacy reports', async () => {
  const legacyReportId = 'legacy_read_test_01';
  const srv = await startIsolatedServer({
    seedFn: (dataRoot) => {
      const reportsDir = path.join(dataRoot, 'data', 'reports');
      fs.mkdirSync(reportsDir, { recursive: true });
      // Legacy report JSON intentionally has NO readAt field
      fs.writeFileSync(
        path.join(reportsDir, `${legacyReportId}.json`),
        JSON.stringify(
          {
            videoId: legacyReportId,
            sourceType: 'video',
            analysisNumber: 7,
            displayTitle: 'Legacy Report Without ReadAt',
            category: 'tech_ai',
            credibilityScore: 8,
            usefulnessScore: 9,
            executiveSummary: 'Özet metin.',
            analyzedAt: '2026-12-10T10:00:00.000Z',
            items: [
              {
                name: 'SampleTool',
                canonicalId: 'sample-tool',
                actionType: 'installable_tool',
                summary: 'Kısa özet',
                agentNote: 'Uzun AGY değerlendirme notu.',
              },
            ],
            claims: [],
          },
          null,
          2
        ),
        'utf8'
      );
    },
  });

  try {
    // 1. Seed a personal Durum (saved / Bakacağım) so we can verify readAt never overwrites it
    const noteRes = await fetch(`${srv.baseUrl}/api/user-notes`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ canonicalId: 'sample-tool', status: 'saved', note: 'Sonra deneyeceğim' }),
    });
    assert.equal(noteRes.status, 200);

    // 2. Legacy report without readAt reports isRead: false, readAt: null on both overview & detail (read-only GET)
    const overviewBefore = await (await fetch(`${srv.baseUrl}/api/overview`)).json();
    const entryBefore = overviewBefore.entries.find((e) => e.videoId === legacyReportId);
    assert.ok(entryBefore);
    assert.equal(entryBefore.isRead, false);
    assert.equal(entryBefore.readAt, null);

    const detailBefore = await (await fetch(`${srv.baseUrl}/api/reports/${legacyReportId}`)).json();
    assert.equal(detailBefore.isRead, false);
    assert.equal(detailBefore.readAt, null);
    assert.equal(detailBefore.report.readAt, null);

    // 3. Mark read via PUT /api/reports/:id/read
    const markReadRes = await fetch(`${srv.baseUrl}/api/reports/${legacyReportId}/read`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ read: true }),
    });
    assert.equal(markReadRes.status, 200);
    const markReadBody = await markReadRes.json();
    assert.equal(markReadBody.ok, true);
    assert.equal(markReadBody.videoId, legacyReportId);
    assert.equal(markReadBody.isRead, true);
    assert.equal(typeof markReadBody.readAt, 'string');
    assert.ok(Number.isFinite(Date.parse(markReadBody.readAt)));

    // Idempotent second read preserves original readAt timestamp
    const markReadAgain = await (
      await fetch(`${srv.baseUrl}/api/reports/${legacyReportId}/read`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ read: true }),
      })
    ).json();
    assert.equal(markReadAgain.readAt, markReadBody.readAt);

    // 4. Fresh GET /api/overview and GET /api/reports/:id reflect persisted readAt (cross-device sync)
    //    AND personal Durum ('saved') in userNotes remains untouched
    const overviewAfterRead = await (await fetch(`${srv.baseUrl}/api/overview`)).json();
    const entryAfterRead = overviewAfterRead.entries.find((e) => e.videoId === legacyReportId);
    assert.equal(entryAfterRead.isRead, true);
    assert.equal(entryAfterRead.readAt, markReadBody.readAt);
    assert.equal(overviewAfterRead.userNotes['sample-tool']?.status, 'saved');
    assert.equal(overviewAfterRead.userNotes['sample-tool']?.note, 'Sonra deneyeceğim');

    const detailAfterRead = await (await fetch(`${srv.baseUrl}/api/reports/${legacyReportId}`)).json();
    assert.equal(detailAfterRead.isRead, true);
    assert.equal(detailAfterRead.readAt, markReadBody.readAt);

    // 5. Toggle back to unread via PUT /api/reports/:id/read { read: false }
    const markUnreadRes = await fetch(`${srv.baseUrl}/api/reports/${legacyReportId}/read`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ read: false }),
    });
    assert.equal(markUnreadRes.status, 200);
    const markUnreadBody = await markUnreadRes.json();
    assert.equal(markUnreadBody.ok, true);
    assert.equal(markUnreadBody.isRead, false);
    assert.equal(markUnreadBody.readAt, null);

    const overviewAfterUnread = await (await fetch(`${srv.baseUrl}/api/overview`)).json();
    const entryAfterUnread = overviewAfterUnread.entries.find((e) => e.videoId === legacyReportId);
    assert.equal(entryAfterUnread.isRead, false);
    assert.equal(entryAfterUnread.readAt, null);
    assert.equal(overviewAfterUnread.userNotes['sample-tool']?.status, 'saved');

    // 6. Validation & error handling (400 invalid payload/ID, 404 missing report)
    const badPayload = await fetch(`${srv.baseUrl}/api/reports/${legacyReportId}/read`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ read: 'yes' }),
    });
    assert.equal(badPayload.status, 400);

    const missingReport = await fetch(`${srv.baseUrl}/api/reports/does_not_exist_99/read`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ read: true }),
    });
    assert.equal(missingReport.status, 404);
  } finally {
    await srv.stop();
  }
});

test('tool-level read/unread API persists readAt, broadcasts SSE sync, preserves Durum/Not, and isolates report/sibling tools', async () => {
  const reportId = 'multi_tool_report_01';
  const srv = await startIsolatedServer({
    seedFn: (dataRoot) => {
      const dataDir = path.join(dataRoot, 'data');
      const reportsDir = path.join(dataDir, 'reports');
      fs.mkdirSync(reportsDir, { recursive: true });
      // Legacy user-notes.json entry intentionally omits readAt
      fs.writeFileSync(
        path.join(dataDir, 'user-notes.json'),
        JSON.stringify(
          {
            'tool-alpha': {
              status: 'saved',
              note: 'Öncelikli araç',
              manualClear: false,
              updatedAt: '2026-12-10T10:00:00.000Z',
            },
          },
          null,
          2
        ),
        'utf8'
      );
      fs.writeFileSync(
        path.join(reportsDir, `${reportId}.json`),
        JSON.stringify(
          {
            videoId: reportId,
            sourceType: 'video',
            analysisNumber: 8,
            displayTitle: 'Two Tools Report',
            category: 'tech_ai',
            credibilityScore: 9,
            usefulnessScore: 8,
            executiveSummary: 'İki araçlı rapor.',
            analyzedAt: '2026-12-11T10:00:00.000Z',
            items: [
              { name: 'Tool Alpha', canonicalId: 'tool-alpha', actionType: 'installable_tool', summary: 'A' },
              { name: 'Tool Beta', canonicalId: 'tool-beta', actionType: 'installable_tool', summary: 'B' },
            ],
            claims: [],
          },
          null,
          2
        ),
        'utf8'
      );
    },
  });

  const ac = new AbortController();
  let reader = null;
  try {
    // 1. Legacy user-notes entry without readAt loads cleanly as unread while keeping Durum/Not
    const ovInitial = await (await fetch(`${srv.baseUrl}/api/overview`)).json();
    assert.equal(ovInitial.userNotes['tool-alpha']?.status, 'saved');
    assert.equal(ovInitial.userNotes['tool-alpha']?.note, 'Öncelikli araç');
    assert.equal(ovInitial.userNotes['tool-alpha']?.readAt, null);
    assert.equal(ovInitial.userNotes['tool-beta'], undefined);

    // 2. Connect a second client (simulating phone/desktop SSE listener)
    const sseRes = await fetch(`${srv.baseUrl}/api/events`, { signal: ac.signal });
    assert.equal(sseRes.status, 200);
    reader = sseRes.body.getReader();
    const decoder = new TextDecoder();
    const firstChunk = await reader.read();
    assert.match(decoder.decode(firstChunk.value || new Uint8Array()), /event:\s*connected/);

    // 3. Mark tool-alpha as read -> persists readAt, broadcasts SSE tool-read, keeps Durum/Not, leaves tool-beta & report unread
    const readRes = await fetch(`${srv.baseUrl}/api/user-notes/read`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ canonicalId: 'tool-alpha', read: true }),
    });
    assert.equal(readRes.status, 200);
    const readBody = await readRes.json();
    assert.equal(readBody.ok, true);
    assert.equal(readBody.canonicalId, 'tool-alpha');
    assert.equal(readBody.isRead, true);
    assert.equal(typeof readBody.readAt, 'string');
    assert.equal(readBody.entry?.status, 'saved');
    assert.equal(readBody.entry?.note, 'Öncelikli araç');

    const sseChunk = await reader.read();
    const sseText = decoder.decode(sseChunk.value || new Uint8Array());
    assert.match(sseText, /event:\s*refresh/);
    assert.match(sseText, /"reason":"tool-read"/);
    assert.match(sseText, /"canonicalId":"tool-alpha"/);
    assert.match(sseText, /"isRead":true/);

    // Idempotent second read preserves original readAt timestamp
    const readAgain = await (
      await fetch(`${srv.baseUrl}/api/user-notes/read`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ canonicalId: 'tool-alpha', read: true }),
      })
    ).json();
    assert.equal(readAgain.readAt, readBody.readAt);

    // Sibling tool & source report remain unread
    const ovAfterRead = await (await fetch(`${srv.baseUrl}/api/overview`)).json();
    assert.equal(ovAfterRead.userNotes['tool-alpha']?.readAt, readBody.readAt);
    assert.equal(ovAfterRead.userNotes['tool-beta'], undefined);
    const reportEntry = ovAfterRead.entries.find((e) => e.videoId === reportId);
    assert.equal(reportEntry?.isRead, false);
    assert.equal(reportEntry?.readAt, null);

    // 4. Clearing Durum and Not via PUT /api/user-notes must preserve readAt
    const clearStatusRes = await fetch(`${srv.baseUrl}/api/user-notes`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ canonicalId: 'tool-alpha', status: null, note: '' }),
    });
    assert.equal(clearStatusRes.status, 200);
    const clearStatusBody = await clearStatusRes.json();
    assert.equal(clearStatusBody.deleted, false);
    assert.equal(clearStatusBody.entry?.readAt, readBody.readAt);
    assert.equal(clearStatusBody.entry?.status, null);

    // 5. Restore Durum + Not, then toggle tool-alpha back to unread -> preserves Durum + Not
    await fetch(`${srv.baseUrl}/api/user-notes`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ canonicalId: 'tool-alpha', status: 'installed', note: 'Kuruldu notu' }),
    });
    const unreadRes = await fetch(`${srv.baseUrl}/api/user-notes/read`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ canonicalId: 'tool-alpha', read: false }),
    });
    assert.equal(unreadRes.status, 200);
    const unreadBody = await unreadRes.json();
    assert.equal(unreadBody.isRead, false);
    assert.equal(unreadBody.readAt, null);
    assert.equal(unreadBody.entry?.status, 'installed');
    assert.equal(unreadBody.entry?.note, 'Kuruldu notu');

    // 6. Validation errors
    const badId = await fetch(`${srv.baseUrl}/api/user-notes/read`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ canonicalId: '../bad', read: true }),
    });
    assert.equal(badId.status, 400);

    const badBool = await fetch(`${srv.baseUrl}/api/user-notes/read`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ canonicalId: 'tool-alpha', read: 'true' }),
    });
    assert.equal(badBool.status, 400);
  } finally {
    ac.abort();
    if (reader) await reader.cancel().catch(() => {});
    await srv.stop();
  }
});

test('demo mode locks management/mutating routes with 403 while keeping read-only routes and SSE open', async () => {
  const reportId = 'demo_locked_report_01';
  const srv = await startIsolatedServer({
    extraEnv: {
      VIDEORADAR_DEMO_MODE: 'true',
      VIDEORADAR_DEMO_MAX_SCANS: '5',
      VIDEORADAR_DISABLE_TELEGRAM: '0',
    },
    seedFn: (dataRoot) => {
      const dataDir = path.join(dataRoot, 'data');
      const reportsDir = path.join(dataDir, 'reports');
      fs.mkdirSync(reportsDir, { recursive: true });
      fs.writeFileSync(
        path.join(dataDir, 'secrets.json'),
        JSON.stringify(
          {
            telegram: { enabled: true, botToken: '123456789:TEST_TOKEN_DO_NOT_START', allowedChatId: '999999' },
            cookies: { mode: 'none', browser: 'brave' },
          },
          null,
          2
        ),
        'utf8'
      );
      fs.writeFileSync(
        path.join(reportsDir, `${reportId}.json`),
        JSON.stringify(
          {
            videoId: reportId,
            sourceType: 'video',
            analysisNumber: 1,
            displayTitle: 'Demo Rapor',
            category: 'tech_ai',
            credibilityScore: 9,
            usefulnessScore: 8,
            executiveSummary: 'Salt-okunur demo özet.',
            analyzedAt: '2026-12-20T10:00:00.000Z',
            items: [{ name: 'DemoTool', canonicalId: 'demo-tool', actionType: 'installable_tool', summary: 'Test' }],
            claims: [],
          },
          null,
          2
        ),
        'utf8'
      );
    },
  });

  const ac = new AbortController();
  let reader = null;
  try {
    // 1. Read-only endpoints & SSE stay open
    const ovRes = await fetch(`${srv.baseUrl}/api/overview`);
    assert.equal(ovRes.status, 200);
    const ov = await ovRes.json();
    assert.deepEqual(ov.demoMode, {
      enabled: true,
      usedScans: 0,
      maxScans: 5,
      remainingScans: 5,
    });
    assert.equal(ov.entries.length, 1);

    // 2. Startup banner confirms demo mode & Telegram suppression (flushed by now)
    assert.match(srv.getStdout(), /Demo Modu:\s*AÇIK/);
    assert.match(srv.getStdout(), /Telegram kapalı/);

    const reportRes = await fetch(`${srv.baseUrl}/api/reports/${reportId}`);
    assert.equal(reportRes.status, 200);

    const mdRes = await fetch(`${srv.baseUrl}/api/export/markdown`);
    assert.equal(mdRes.status, 200);

    const chatsRes = await fetch(`${srv.baseUrl}/api/library/chats`);
    assert.equal(chatsRes.status, 200);
    const chatsData = await chatsRes.json();
    assert.ok(Array.isArray(chatsData.sessions) && chatsData.sessions.length === 1);
    assert.equal(fs.existsSync(path.join(srv.tempDataRoot, 'data', 'library-chats.json')), false);

    const sseRes = await fetch(`${srv.baseUrl}/api/events`, { signal: ac.signal });
    assert.equal(sseRes.status, 200);
    reader = sseRes.body.getReader();
    const firstChunk = await reader.read();
    assert.match(new TextDecoder().decode(firstChunk.value || new Uint8Array()), /event:\s*connected/);

    // 3. Management & persistent mutating endpoints must return 403 Forbidden
    const lockedCases = [
      ['GET', '/api/integrations'],
      ['PUT', '/api/integrations/telegram', { enabled: true }],
      ['PUT', '/api/integrations/cookies', { mode: 'none', browser: 'brave' }],
      ['GET', '/api/profile'],
      ['PUT', '/api/profile', { content: '# hacked' }],
      ['POST', '/api/profile/scan', {}],
      ['GET', '/api/system/health'],
      ['POST', '/api/system/startup', { enabled: true }],
      ['POST', '/api/system/update-ytdlp'],
      ['GET', '/api/export/backup.zip'],
      ['DELETE', `/api/reports/${reportId}`],
      ['POST', '/api/reports/bulk-delete', { reportIds: [reportId] }],
      ['PUT', `/api/reports/${reportId}/read`, { read: true }],
      ['PUT', '/api/user-notes', { canonicalId: 'demo-tool', status: 'saved', note: 'test' }],
      ['PUT', '/api/user-notes/read', { canonicalId: 'demo-tool', read: true }],
      ['POST', '/api/library/chats', { scope: 'all' }],
      ['PATCH', '/api/library/chats/chat_demo_1', { title: 'x' }],
      ['DELETE', '/api/library/chats/chat_demo_1'],
    ];

    for (const [method, endpoint, payload] of lockedCases) {
      const res = await fetch(`${srv.baseUrl}${endpoint}`, {
        method,
        headers: payload ? { 'Content-Type': 'application/json' } : undefined,
        body: payload ? JSON.stringify(payload) : undefined,
      });
      assert.equal(res.status, 403, `Expected 403 for ${method} ${endpoint}, got ${res.status}`);
      const body = await res.json();
      assert.equal(typeof body.error, 'string');
      assert.ok(body.error.length > 0);
    }

    // Seeded report was never deleted and user-notes.json was never written
    assert.equal(fs.existsSync(path.join(srv.tempDataRoot, 'data', 'reports', `${reportId}.json`)), true);
    assert.equal(fs.existsSync(path.join(srv.tempDataRoot, 'data', 'user-notes.json')), false);
  } finally {
    ac.abort();
    if (reader) await reader.cancel().catch(() => {});
    await srv.stop();
  }
});

test('demo mode enforces scan quota (429), max-2 concurrency limit, duplicate bypass, and invalid max-scans fallback', async () => {
  // Part A: Concurrency limit (max 2) + duplicate URL does not consume quota + invalid max-scans falls back to 5
  const srvA = await startIsolatedServer({
    extraEnv: {
      VIDEORADAR_DEMO_MODE: '1',
      VIDEORADAR_DEMO_MAX_SCANS: '-3',
    },
    seedFn: (dataRoot) => {
      const reportsDir = path.join(dataRoot, 'data', 'reports');
      fs.mkdirSync(reportsDir, { recursive: true });
      fs.writeFileSync(
        path.join(reportsDir, 'archived_demo_url.json'),
        JSON.stringify(
          {
            videoId: 'archived_demo_url',
            sourceType: 'article',
            analysisNumber: 1,
            displayTitle: 'Arşivli Bağlantı',
            video: { originalUrl: 'https://1.1.1.1/archived-demo' },
            credibilityScore: 8,
            usefulnessScore: 7,
            items: [],
            claims: [],
          },
          null,
          2
        ),
        'utf8'
      );
    },
  });

  try {
    const ovA = await (await fetch(`${srvA.baseUrl}/api/overview`)).json();
    assert.deepEqual(ovA.demoMode, {
      enabled: true,
      usedScans: 0,
      maxScans: 5,
      remainingScans: 5,
    });

    // Duplicate URL lookup does NOT consume demo scan quota
    const dupRes = await fetch(`${srvA.baseUrl}/api/extract/batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ urls: ['https://1.1.1.1/archived-demo'], force: false }),
    });
    assert.equal(dupRes.status, 202);
    const dupData = await dupRes.json();
    assert.equal(dupData.duplicates.length, 1);
    assert.equal(dupData.jobs.length, 0);
    assert.equal(dupData.demoMode.usedScans, 0);

    // Submitting 3 new URLs in a single batch exceeds max-2 concurrent demo job guard -> 429
    const burstRes = await fetch(`${srvA.baseUrl}/api/extract/batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        urls: ['https://1.1.1.1/demo-1', 'https://1.1.1.1/demo-2', 'https://1.1.1.1/demo-3'],
      }),
    });
    assert.equal(burstRes.status, 429);
    const burstData = await burstRes.json();
    assert.equal(burstData.code, 'DEMO_CONCURRENCY_LIMIT');
    assert.equal(burstData.demoMode.usedScans, 0);
  } finally {
    await srvA.stop();
  }

  // Part B: Exact 429 quota-exhausted behavior across all scan & library chat endpoints
  const srvB = await startIsolatedServer({
    extraEnv: {
      VIDEORADAR_DEMO_MODE: 'true',
      VIDEORADAR_DEMO_MAX_SCANS: '2',
    },
    seedFn: (dataRoot) => {
      for (const id of ['demo_q_1', 'demo_q_2', 'demo_q_3']) {
        const dir = path.join(dataRoot, 'data', 'inbox', id);
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(
          path.join(dir, 'meta.json'),
          JSON.stringify({ videoId: id, title: `Demo ${id}`, sourceType: 'video' }, null, 2),
          'utf8'
        );
      }
    },
  });

  try {
    const scan1 = await fetch(`${srvB.baseUrl}/api/analyze/demo_q_1`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ analysisMode: 'fast' }),
    });
    assert.equal(scan1.status, 202);
    const scan1Data = await scan1.json();
    assert.deepEqual(scan1Data.demoMode, {
      enabled: true,
      usedScans: 1,
      maxScans: 2,
      remainingScans: 1,
    });

    const scan2 = await fetch(`${srvB.baseUrl}/api/analyze/demo_q_2`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ analysisMode: 'fast' }),
    });
    assert.equal(scan2.status, 202);
    const scan2Data = await scan2.json();
    assert.deepEqual(scan2Data.demoMode, {
      enabled: true,
      usedScans: 2,
      maxScans: 2,
      remainingScans: 0,
    });

    const expectedQuotaMsg =
      'Canlı demo tarama kotası doldu (2/2). Mevcut arşiv ve raporları incelemeye devam edebilirsiniz.';

    // 3rd analyze -> 429
    const scan3 = await fetch(`${srvB.baseUrl}/api/analyze/demo_q_3`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ analysisMode: 'fast' }),
    });
    assert.equal(scan3.status, 429);
    const scan3Data = await scan3.json();
    assert.equal(scan3Data.error, expectedQuotaMsg);

    // POST /api/extract/batch -> 429
    const batchOver = await fetch(`${srvB.baseUrl}/api/extract/batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ urls: ['https://1.1.1.1/over-quota'] }),
    });
    assert.equal(batchOver.status, 429);
    assert.equal((await batchOver.json()).error, expectedQuotaMsg);

    // POST /api/extract/url -> 429
    const urlOver = await fetch(`${srvB.baseUrl}/api/extract/url`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: 'https://1.1.1.1/over-quota-single' }),
    });
    assert.equal(urlOver.status, 429);
    assert.equal((await urlOver.json()).error, expectedQuotaMsg);

    // POST /api/extract/upload -> 429 (rejected before writing upload file)
    const uploadOver = await fetch(`${srvB.baseUrl}/api/extract/upload`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/octet-stream', 'X-Filename': 'demo.mp4' },
      body: Buffer.from('tiny'),
    });
    assert.equal(uploadOver.status, 429);
    assert.equal((await uploadOver.json()).error, expectedQuotaMsg);

    // POST /api/library/chat -> 429
    const chatOver = await fetch(`${srvB.baseUrl}/api/library/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: [{ role: 'user', content: 'Hangi araçlar var?' }] }),
    });
    assert.equal(chatOver.status, 429);
    assert.equal((await chatOver.json()).error, expectedQuotaMsg);

    // Overview reflects exhausted quota accurately
    const ovB = await (await fetch(`${srvB.baseUrl}/api/overview`)).json();
    assert.deepEqual(ovB.demoMode, {
      enabled: true,
      usedScans: 2,
      maxScans: 2,
      remainingScans: 0,
    });
  } finally {
    await srvB.stop();
  }
});
