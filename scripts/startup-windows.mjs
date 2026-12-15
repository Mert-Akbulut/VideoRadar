#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const ROOT_DIR = path.resolve(__dirname, '..');
export const SERVER_ENTRY_PATH = path.join(ROOT_DIR, 'web', 'server.mjs');
export const SHORTCUT_FILENAME = 'VideoRadar.lnk';
export const RUN_REGISTRY_KEY = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run';
export const RUN_VALUE_NAME = 'VideoRadar';

export function resolveStartupDir(customDir = null) {
  if (customDir && String(customDir).trim()) {
    return path.resolve(String(customDir).trim());
  }
  const appData = process.env.APPDATA;
  if (!appData) {
    throw new Error('APPDATA ortam değişkeni bulunamadı; Windows Startup klasörü belirlenemedi.');
  }
  return path.join(appData, 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Startup');
}

export function resolveShortcutPath(customStartupDir = null) {
  return path.join(resolveStartupDir(customStartupDir), SHORTCUT_FILENAME);
}

function getConhostPath() {
  const sysRoot = process.env.SystemRoot || 'C:\\Windows';
  const full = path.join(sysRoot, 'System32', 'conhost.exe');
  return fs.existsSync(full) ? full : 'conhost.exe';
}

function getNodePath() {
  if (process.execPath && fs.existsSync(process.execPath)) {
    return process.execPath;
  }
  const std = 'C:\\Program Files\\nodejs\\node.exe';
  return fs.existsSync(std) ? std : 'node.exe';
}

export function buildSilentStartupCommand({ analysisMode = 'deep' } = {}) {
  const mode = analysisMode === 'fast' ? 'fast' : 'deep';
  const conhost = getConhostPath();
  const nodeExe = getNodePath();
  return `"${conhost}" --headless "${nodeExe}" "${SERVER_ENTRY_PATH}" --silent --mode ${mode}`;
}

function readRegistryRunValue() {
  if (process.platform !== 'win32') return null;
  try {
    // Use PowerShell Get-ItemProperty with UTF-8 output so Unicode paths (e.g. Masaüstü) round-trip losslessly
    const ps = [
      '[Console]::OutputEncoding = [System.Text.Encoding]::UTF8',
      '$item = Get-ItemProperty -Path "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run" -Name "VideoRadar" -ErrorAction SilentlyContinue',
      'if ($null -ne $item) { $item.VideoRadar }',
    ].join('; ');
    const out = execFileSync(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', ps],
      {
        encoding: 'utf8',
        windowsHide: true,
        timeout: 10000,
      }
    );
    const trimmed = String(out || '').trim();
    return trimmed || null;
  } catch {
    return null;
  }
}

function writeRegistryRunValue(commandString) {
  const ps = [
    '[Console]::OutputEncoding = [System.Text.Encoding]::UTF8',
    'New-Item -Path "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run" -Force | Out-Null',
    'Set-ItemProperty -Path "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run" -Name "VideoRadar" -Value $env:VR_RUN_CMD -Type String',
  ].join('; ');
  execFileSync(
    'powershell.exe',
    ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', ps],
    {
      env: { ...process.env, VR_RUN_CMD: commandString },
      encoding: 'utf8',
      windowsHide: true,
      timeout: 10000,
    }
  );
}

function removeRegistryRunValue() {
  const ps = [
    'Remove-ItemProperty -Path "HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run" -Name "VideoRadar" -ErrorAction SilentlyContinue',
  ].join('; ');
  execFileSync(
    'powershell.exe',
    ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', ps],
    {
      encoding: 'utf8',
      windowsHide: true,
      timeout: 10000,
    }
  );
}

export function getStartupStatus({ startupDir = null } = {}) {
  const expectedCommand = buildSilentStartupCommand({ analysisMode: 'deep' });
  const shortcutPath = resolveShortcutPath(startupDir);
  const legacyShortcutExists = fs.existsSync(shortcutPath);
  const currentCommand = process.platform === 'win32' ? readRegistryRunValue() : null;
  const installed = Boolean(currentCommand);
  const matchesLauncher = Boolean(
    currentCommand &&
      currentCommand.toLowerCase().includes(SERVER_ENTRY_PATH.toLowerCase()) &&
      currentCommand.toLowerCase().includes('--mode deep')
  );

  return {
    installed,
    method: 'registry-hkcu-run',
    registryKey: `${RUN_REGISTRY_KEY}\\${RUN_VALUE_NAME}`,
    shortcutPath,
    legacyShortcutExists,
    launcherPath: SERVER_ENTRY_PATH,
    launcherExists: fs.existsSync(SERVER_ENTRY_PATH),
    command: currentCommand,
    expectedCommand,
    analysisMode: currentCommand && /--mode\s+fast/i.test(currentCommand) ? 'fast' : 'deep',
    matchesLauncher,
    platform: process.platform,
  };
}

export function installStartupShortcut({ startupDir = null } = {}) {
  if (process.platform !== 'win32') {
    throw new Error('Windows açılış başlatması yalnızca Windows üzerinde yapılandırılabilir.');
  }
  if (!fs.existsSync(SERVER_ENTRY_PATH)) {
    throw new Error(`Sunucu giriş dosyası bulunamadı: ${SERVER_ENTRY_PATH}`);
  }

  // Clean up any legacy Startup .lnk if present to avoid duplicate launches
  try {
    const legacyShortcut = resolveShortcutPath(startupDir);
    if (fs.existsSync(legacyShortcut)) {
      fs.unlinkSync(legacyShortcut);
    }
  } catch {
    // ignore cleanup failure on legacy shortcut
  }

  const commandString = buildSilentStartupCommand({ analysisMode: 'deep' });
  writeRegistryRunValue(commandString);

  const status = getStartupStatus({ startupDir });
  return {
    ok: status.installed && status.matchesLauncher,
    action: 'install',
    ...status,
  };
}

export function uninstallStartupShortcut({ startupDir = null } = {}) {
  let removed = false;
  if (process.platform === 'win32') {
    const before = readRegistryRunValue();
    if (before) {
      removeRegistryRunValue();
      removed = true;
    }
  }

  try {
    const shortcutPath = resolveShortcutPath(startupDir);
    if (fs.existsSync(shortcutPath)) {
      fs.unlinkSync(shortcutPath);
      removed = true;
    }
  } catch {
    // ignore
  }

  const status = getStartupStatus({ startupDir });
  return {
    ok: !status.installed,
    action: 'uninstall',
    removed,
    ...status,
  };
}

function parseCliArgs(argv) {
  let command = null;
  let startupDir = null;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--startup-dir' && argv[i + 1]) {
      startupDir = argv[++i];
    } else if (!arg.startsWith('-') && !command) {
      command = arg.toLowerCase();
    }
  }
  return { command, startupDir };
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  const { command, startupDir } = parseCliArgs(process.argv.slice(2));
  try {
    if (command === 'status') {
      console.log(JSON.stringify(getStartupStatus({ startupDir }), null, 2));
    } else if (command === 'install') {
      console.log(JSON.stringify(installStartupShortcut({ startupDir }), null, 2));
    } else if (command === 'uninstall') {
      console.log(JSON.stringify(uninstallStartupShortcut({ startupDir }), null, 2));
    } else {
      console.error('Kullanım: node scripts/startup-windows.mjs <status | install | uninstall>');
      process.exit(1);
    }
  } catch (err) {
    console.error(JSON.stringify({ ok: false, error: err.message || String(err) }, null, 2));
    process.exit(1);
  }
}
