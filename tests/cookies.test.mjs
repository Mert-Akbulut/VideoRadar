import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  buildYtDlpCookieArgs,
  getCookiesFilePath,
  getCookieSettings,
  getSecretsPath,
  isWindowsCookieLockError,
  loadPlaywrightCookiesFromFile,
  maskBotToken,
  parseNetscapeCookiesForPlaywright,
  readSecrets,
  validateNetscapeCookiesText,
  writeSecrets,
} from '../scripts/lib/cookies.mjs';

function withTempRoot(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'videoradar-cookies-test-'));
  try {
    return fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

const SAMPLE_NETSCAPE_COOKIES = [
  '# Netscape HTTP Cookie File',
  '# This is a comment',
  '',
  '#HttpOnly_.instagram.com\tTRUE\t/\tTRUE\t1893456000\tsessionid\tabc\tdef',
  '.x.com\tTRUE\t/home\tFALSE\t0\tguest_id\tv1_12345',
  'evil-instagram.com\tFALSE\t/\tTRUE\t1893456000\tfake\t999',
  'broken_line_without_tabs',
  'example.org\tFALSE\t/\tFALSE\tnotanumber\t\tempty_name_skipped',
].join('\r\n');

test('maskBotToken masks Telegram and generic tokens safely without leaking middle secrets', () => {
  assert.equal(maskBotToken(''), '');
  assert.equal(maskBotToken('   '), '');
  assert.equal(maskBotToken('short'), '••••••••');
  assert.equal(maskBotToken('12345678'), '••••••••');
  assert.equal(maskBotToken('123456:ABCDEF123456XYZ'), '123456:ABC••••••XYZ');
  assert.equal(maskBotToken('abcdefghijklmno'), 'abcd••••••mno');
});

test('validateNetscapeCookiesText rejects empty, oversized, and malformed inputs and counts valid rows', () => {
  assert.equal(validateNetscapeCookiesText('').valid, false);
  assert.equal(validateNetscapeCookiesText('   \n  ').valid, false);
  assert.equal(validateNetscapeCookiesText(null).valid, false);

  const tooBig = 'a'.repeat(2 * 1024 * 1024 + 10);
  const bigRes = validateNetscapeCookiesText(tooBig);
  assert.equal(bigRes.valid, false);
  assert.match(bigRes.error, /2 MB/);

  const commentsOnly = validateNetscapeCookiesText('# Netscape HTTP Cookie File\n# no rows');
  assert.equal(commentsOnly.valid, false);
  assert.equal(commentsOnly.count, 0);

  const ok = validateNetscapeCookiesText(SAMPLE_NETSCAPE_COOKIES);
  assert.equal(ok.valid, true);
  assert.equal(ok.count, 3);
  assert.equal(ok.error, null);
});

test('parseNetscapeCookiesForPlaywright parses HttpOnly, secure, expires, embedded tabs, and strict domain filters', () => {
  const all = parseNetscapeCookiesForPlaywright(SAMPLE_NETSCAPE_COOKIES, []);
  assert.equal(all.length, 3);

  assert.deepEqual(all[0], {
    name: 'sessionid',
    value: 'abc\tdef',
    domain: '.instagram.com',
    path: '/',
    httpOnly: true,
    secure: true,
    expires: 1893456000,
  });

  // expires=0 should be omitted (session cookie)
  assert.deepEqual(all[1], {
    name: 'guest_id',
    value: 'v1_12345',
    domain: '.x.com',
    path: '/home',
    httpOnly: false,
    secure: false,
  });
  assert.equal('expires' in all[1], false);

  // Domain filter matches .instagram.com and rejects lookalike evil-instagram.com
  const igOnly = parseNetscapeCookiesForPlaywright(SAMPLE_NETSCAPE_COOKIES, ['instagram.com']);
  assert.equal(igOnly.length, 1);
  assert.equal(igOnly[0].name, 'sessionid');
});

test('readSecrets, writeSecrets, getCookieSettings, buildYtDlpCookieArgs, and loadPlaywrightCookiesFromFile work end-to-end in temp root', () => {
  withTempRoot((rootDir) => {
    // Missing secrets file -> defaults + config fallback
    const emptySecrets = readSecrets(rootDir);
    assert.deepEqual(emptySecrets, {
      telegram: { enabled: false, botToken: '', allowedChatId: '' },
      cookies: { mode: 'none', browser: 'brave' },
    });

    const fallbackSettings = getCookieSettings(rootDir, {
      cookies: { mode: 'browser', browser: 'firefox' },
    });
    assert.equal(fallbackSettings.mode, 'browser');
    assert.equal(fallbackSettings.browser, 'firefox');
    assert.deepEqual(buildYtDlpCookieArgs(rootDir, { cookies: { mode: 'browser', browser: 'firefox' } }), [
      '--cookies-from-browser',
      'firefox',
    ]);

    // Corrupted JSON -> falls back cleanly to defaults
    const secretsPath = getSecretsPath(rootDir);
    fs.mkdirSync(path.dirname(secretsPath), { recursive: true });
    fs.writeFileSync(secretsPath, '{not valid json', 'utf8');
    assert.equal(readSecrets(rootDir).cookies.mode, 'none');

    // writeSecrets sanitizes unknown mode/browser and trims fields
    const written = writeSecrets(
      {
        telegram: { enabled: 1, botToken: '  123:TOKEN  ', allowedChatId: 987654 },
        cookies: { mode: 'invalid-mode', browser: 'safari' },
      },
      rootDir
    );
    assert.deepEqual(written, {
      telegram: { enabled: true, botToken: '123:TOKEN', allowedChatId: '987654' },
      cookies: { mode: 'none', browser: 'brave' },
    });

    // Write valid cookies.txt while mode is still 'none'
    const cookiesPath = getCookiesFilePath(rootDir);
    fs.writeFileSync(cookiesPath, SAMPLE_NETSCAPE_COOKIES, 'utf8');
    assert.deepEqual(buildYtDlpCookieArgs(rootDir), []);
    assert.deepEqual(loadPlaywrightCookiesFromFile(['instagram.com'], rootDir), []);

    // ignoreMode: true still loads matching cookies from file
    const ignoredModeLoaded = loadPlaywrightCookiesFromFile(['instagram.com', 'x.com'], rootDir, null, {
      ignoreMode: true,
    });
    assert.equal(ignoredModeLoaded.length, 2);

    // Switch mode to 'file' -> buildYtDlpCookieArgs returns ['--cookies', path]
    writeSecrets({ cookies: { mode: 'file', browser: 'chrome' } }, rootDir);
    const fileSettings = getCookieSettings(rootDir);
    assert.equal(fileSettings.mode, 'file');
    assert.equal(fileSettings.hasCookiesFile, true);
    assert.ok(fileSettings.cookiesFileSize > 0);
    assert.deepEqual(buildYtDlpCookieArgs(rootDir), ['--cookies', cookiesPath]);
    assert.equal(loadPlaywrightCookiesFromFile(['instagram.com'], rootDir).length, 1);
  });
});

test('isWindowsCookieLockError matches DPAPI / cookie database lock errors and ignores unrelated stderr', () => {
  assert.equal(isWindowsCookieLockError('ERROR: Could not copy Chrome cookie database'), true);
  assert.equal(isWindowsCookieLockError('Failed to decrypt with DPAPI'), true);
  assert.equal(isWindowsCookieLockError('App-Bound Encryption key blocked'), true);
  assert.equal(isWindowsCookieLockError('Permission denied reading cookies'), true);
  assert.equal(isWindowsCookieLockError('HTTP Error 404: Not Found'), false);
  assert.equal(isWindowsCookieLockError(''), false);
});
