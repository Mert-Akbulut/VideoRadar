import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  buildWindowsToolCandidates,
  collectSystemHealth,
  parseScheduledTaskXml,
  probeScheduledTaskStartup,
  resolveAndProbeTool,
  updateYtDlp,
} from '../scripts/lib/maintenance.mjs';

function makeTempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

test('buildWindowsToolCandidates discovers WinGet Links and Packages yt-dlp.exe via LOCALAPPDATA', () => {
  const tmpRoot = makeTempDir('videoradar-winget-');
  try {
    const fakeHome = path.join(tmpRoot, 'home');
    const fakeLocalAppData = path.join(tmpRoot, 'LocalAppData');
    const linksExe = path.join(fakeLocalAppData, 'Microsoft', 'WinGet', 'Links', 'yt-dlp.exe');
    const pkgExe = path.join(
      fakeLocalAppData,
      'Microsoft',
      'WinGet',
      'Packages',
      'yt-dlp.yt-dlp_Microsoft.Winget.Source_8wekyb3d8bbwe',
      'yt-dlp.exe'
    );

    fs.mkdirSync(path.dirname(linksExe), { recursive: true });
    fs.mkdirSync(path.dirname(pkgExe), { recursive: true });
    fs.writeFileSync(linksExe, '');
    fs.writeFileSync(pkgExe, '');

    const candidates = buildWindowsToolCandidates('yt-dlp', {
      rootDir: tmpRoot,
      platform: 'win32',
      env: { PATH: '', LOCALAPPDATA: fakeLocalAppData, APPDATA: path.join(tmpRoot, 'Roaming') },
      homeDir: fakeHome,
    });

    const paths = candidates.map((c) => c.binPath);
    const linksIdx = paths.indexOf(linksExe);
    const pkgIdx = paths.indexOf(pkgExe);

    assert.ok(linksIdx !== -1, 'Expected WinGet Links yt-dlp.exe candidate');
    assert.ok(pkgIdx !== -1, 'Expected WinGet Packages yt-dlp*\\yt-dlp.exe candidate');
    assert.ok(linksIdx < pkgIdx, 'Expected WinGet Links candidate before Packages candidate');
    assert.equal(candidates[linksIdx].source, 'WinGet');
    assert.equal(candidates[pkgIdx].source, 'WinGet');
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('resolveAndProbeTool and updateYtDlp use WinGet yt-dlp.exe fallback with cold-start timeout', async () => {
  const tmpRoot = makeTempDir('videoradar-ytdlp-update-');
  try {
    const fakeHome = path.join(tmpRoot, 'home');
    const fakeLocalAppData = path.join(tmpRoot, 'LocalAppData');
    const pkgExe = path.join(
      fakeLocalAppData,
      'Microsoft',
      'WinGet',
      'Packages',
      'yt-dlp.yt-dlp_Microsoft.Winget.Source_8wekyb3d8bbwe',
      'yt-dlp.exe'
    );
    fs.mkdirSync(path.dirname(pkgExe), { recursive: true });
    fs.writeFileSync(pkgExe, '');

    const env = { PATH: '', LOCALAPPDATA: fakeLocalAppData, APPDATA: path.join(tmpRoot, 'Roaming') };
    const probeCalls = [];
    const probeFn = async (binPath, args, timeoutMs) => {
      probeCalls.push({ binPath, args, timeoutMs });
      if (binPath === pkgExe) {
        return { installed: true, version: '2026.12.12', rawLine: '2026.12.12' };
      }
      return { installed: false, version: null, rawLine: null };
    };

    const resolved = await resolveAndProbeTool('yt-dlp', ['--version'], {
      rootDir: tmpRoot,
      platform: 'win32',
      env,
      homeDir: fakeHome,
      probeFn,
    });

    assert.equal(resolved.installed, true);
    assert.equal(resolved.version, '2026.12.12');
    assert.equal(resolved.source, 'WinGet');
    assert.equal(resolved.path, pkgExe);
    const pkgProbeCall = probeCalls.find((c) => c.binPath === pkgExe);
    assert.ok(pkgProbeCall && pkgProbeCall.timeoutMs >= 6000, 'Expected >= 6000ms cold-start timeout');

    const execCalls = [];
    const execFn = async (binPath, args, timeoutMs) => {
      execCalls.push({ binPath, args, timeoutMs });
      return {
        code: 0,
        stdout: 'Current version: stable@2026.12.12\nyt-dlp is up to date (stable@2026.12.12)\n',
        stderr: '',
      };
    };

    const updateRes = await updateYtDlp({
      rootDir: tmpRoot,
      platform: 'win32',
      env,
      homeDir: fakeHome,
      probeFn,
      execFn,
    });

    assert.equal(updateRes.ok, true);
    assert.equal(updateRes.status, 'up_to_date');
    assert.equal(updateRes.version, '2026.12.12');
    assert.equal(updateRes.source, 'WinGet');
    assert.equal(updateRes.path, pkgExe);
    assert.equal(execCalls.length, 1);
    assert.equal(execCalls[0].binPath, pkgExe);
    assert.deepEqual(execCalls[0].args, ['-U']);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('parseScheduledTaskXml handles explicit true, omitted default true, explicit false, and UTF-16 nulls', () => {
  // Real Windows Task Scheduler XML omits <Settings><Enabled> when enabled (schema default = true)
  const omittedEnabledXml = `<?xml version="1.0" encoding="UTF-16"?>
<Task version="1.4" xmlns="http://schemas.microsoft.com/windows/2004/02/mit/task">
  <Settings>
    <Hidden>true</Hidden>
  </Settings>
  <Triggers>
    <LogonTrigger><Delay>PT30S</Delay></LogonTrigger>
  </Triggers>
  <Actions Context="Author">
    <Exec>
      <Command>"node.exe"</Command>
      <Arguments>web/server.mjs --silent --mode deep</Arguments>
    </Exec>
  </Actions>
</Task>`;

  const parsedDefault = parseScheduledTaskXml(omittedEnabledXml);
  assert.deepEqual(parsedDefault, { valid: true, enabled: true, matchesLauncher: true });

  // Disabled task in <Settings> must report false even if a trigger contains <Enabled>true</Enabled>
  const disabledXml = `<?xml version="1.0" encoding="UTF-16"?>
<Task version="1.4" xmlns="http://schemas.microsoft.com/windows/2004/02/mit/task">
  <Triggers>
    <LogonTrigger><Enabled>true</Enabled></LogonTrigger>
  </Triggers>
  <Settings>
    <Enabled>false</Enabled>
  </Settings>
  <Actions Context="Author">
    <Exec><Arguments>web/server.mjs --silent</Arguments></Exec>
  </Actions>
</Task>`;

  const parsedDisabled = parseScheduledTaskXml(disabledXml);
  assert.equal(parsedDisabled.valid, true);
  assert.equal(parsedDisabled.enabled, false);

  // Explicit <Enabled>true</Enabled> with interleaved UTF-16LE null bytes
  const utf16Like = `<Task><Settings><Enabled>true</Enabled></Settings><Actions><Exec><Arguments>web\\server.mjs</Arguments></Exec></Actions></Task>`
    .split('')
    .join('\u0000');
  const parsedUtf16 = parseScheduledTaskXml(utf16Like);
  assert.deepEqual(parsedUtf16, { valid: true, enabled: true, matchesLauncher: true });

  // Invalid / non-XML text
  assert.deepEqual(parseScheduledTaskXml('HATA: Sistem belirtilen dosyayı bulamıyor.'), {
    valid: false,
    enabled: false,
    matchesLauncher: false,
  });
});

test('probeScheduledTaskStartup queries schtasks /Query /TN VideoRadar /XML without PowerShell and handles errors', async () => {
  const calls = [];
  const resActive = await probeScheduledTaskStartup({
    platform: 'win32',
    execFn: async (bin, args, timeoutMs) => {
      calls.push({ bin, args, timeoutMs });
      return {
        code: 0,
        stdout: '<Task><Settings><Hidden>true</Hidden></Settings><Actions><Exec><Arguments>web/server.mjs</Arguments></Exec></Actions></Task>',
        stderr: '',
      };
    },
  });

  assert.equal(calls.length, 1);
  assert.equal(calls[0].bin, 'schtasks.exe');
  assert.deepEqual(calls[0].args, ['/Query', '/TN', 'VideoRadar', '/XML']);
  assert.ok(calls[0].timeoutMs > 0 && calls[0].timeoutMs <= 5000);
  assert.deepEqual(resActive, {
    exists: true,
    enabled: true,
    matchesLauncher: true,
    taskName: 'VideoRadar',
  });

  const resMissing = await probeScheduledTaskStartup({
    platform: 'win32',
    execFn: async () => ({ code: 1, stdout: '', stderr: 'ERROR: The system cannot find the file specified.' }),
  });
  assert.deepEqual(resMissing, {
    exists: false,
    enabled: false,
    matchesLauncher: false,
    taskName: 'VideoRadar',
  });

  const resNonWin = await probeScheduledTaskStartup({
    platform: 'linux',
    execFn: async () => {
      throw new Error('Should not execute schtasks on non-Windows');
    },
  });
  assert.deepEqual(resNonWin, {
    exists: false,
    enabled: false,
    matchesLauncher: false,
    taskName: 'VideoRadar',
  });
});

test('collectSystemHealth preserves legacy schema keys and reports Task Scheduler startup + WinGet yt-dlp', async () => {
  const tmpRoot = makeTempDir('videoradar-health-');
  try {
    const fakeHome = path.join(tmpRoot, 'home');
    const fakeLocalAppData = path.join(tmpRoot, 'LocalAppData');
    const reportsDir = path.join(tmpRoot, 'data', 'reports');
    const inboxDir = path.join(tmpRoot, 'data', 'inbox');
    const logsDir = path.join(tmpRoot, 'data', 'logs');
    fs.mkdirSync(reportsDir, { recursive: true });
    fs.mkdirSync(inboxDir, { recursive: true });
    fs.mkdirSync(logsDir, { recursive: true });

    const wingetYtDlp = path.join(fakeLocalAppData, 'Microsoft', 'WinGet', 'Links', 'yt-dlp.exe');
    fs.mkdirSync(path.dirname(wingetYtDlp), { recursive: true });
    fs.writeFileSync(wingetYtDlp, '');

    const observedYtDlpTimeouts = [];
    const probeFn = async (binPath, args, timeoutMs) => {
      if (binPath === wingetYtDlp) {
        observedYtDlpTimeouts.push(timeoutMs);
        return { installed: true, version: '2026.12.12', rawLine: '2026.12.12' };
      }
      return { installed: false, version: null, rawLine: null };
    };

    const health = await collectSystemHealth({
      rootDir: tmpRoot,
      reportsDir,
      inboxDir,
      logsDir,
      cookiesFilePath: path.join(tmpRoot, 'data', 'cookies.txt'),
      platform: 'win32',
      env: { PATH: '', LOCALAPPDATA: fakeLocalAppData, APPDATA: path.join(tmpRoot, 'Roaming') },
      homeDir: fakeHome,
      probeFn,
      startupStatusFn: () => ({
        installed: false,
        matchesLauncher: false,
        launcherExists: true,
        shortcutPath: path.join(tmpRoot, 'Startup', 'VideoRadar.lnk'),
        platform: 'win32',
      }),
      scheduledTaskProbeFn: async () => ({
        exists: true,
        enabled: true,
        matchesLauncher: true,
        taskName: 'VideoRadar',
      }),
    });

    // Existing /api/system/health contract keys remain intact
    assert.equal(health.tools.ytDlp.installed, true);
    assert.equal(health.tools.ytDlp.version, '2026.12.12');
    assert.equal(health.tools.ytDlp.source, 'WinGet');
    assert.equal(health.tools.ytDlp.path, wingetYtDlp);
    assert.ok(observedYtDlpTimeouts.some((t) => t >= 6000), 'Expected >= 6000ms yt-dlp timeout in health check');

    assert.equal(health.startup.enabled, true);
    assert.equal(health.startup.matchesLauncher, true);
    assert.equal(health.startup.launcherExists, true);
    assert.equal(health.startup.shortcutPath, path.join(tmpRoot, 'Startup', 'VideoRadar.lnk'));
    assert.equal(health.startup.platform, 'win32');

    // Backwards-compatible additive fields
    assert.equal(health.startup.method, 'task-scheduler');
    assert.equal(health.startup.registryEnabled, false);
    assert.deepEqual(health.startup.taskScheduler, {
      exists: true,
      enabled: true,
      taskName: 'VideoRadar',
    });

    // Disabled Task Scheduler task + no Registry Run must report enabled: false
    const disabledHealth = await collectSystemHealth({
      rootDir: tmpRoot,
      reportsDir,
      inboxDir,
      logsDir,
      cookiesFilePath: path.join(tmpRoot, 'data', 'cookies.txt'),
      platform: 'win32',
      env: { PATH: '', LOCALAPPDATA: fakeLocalAppData, APPDATA: path.join(tmpRoot, 'Roaming') },
      homeDir: fakeHome,
      probeFn,
      startupStatusFn: () => ({
        installed: false,
        matchesLauncher: false,
        launcherExists: true,
        shortcutPath: path.join(tmpRoot, 'Startup', 'VideoRadar.lnk'),
        platform: 'win32',
      }),
      scheduledTaskProbeFn: async () => ({
        exists: true,
        enabled: false,
        matchesLauncher: true,
        taskName: 'VideoRadar',
      }),
    });

    assert.equal(disabledHealth.startup.enabled, false);
    assert.equal(disabledHealth.startup.method, 'none');
    assert.equal(disabledHealth.startup.taskScheduler.exists, true);
    assert.equal(disabledHealth.startup.taskScheduler.enabled, false);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
