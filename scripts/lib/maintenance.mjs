import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { runProcess } from './exec.mjs';
import { isSocketPermissionError, SOCKET_PERMISSION_BLOCKED_MESSAGE } from './media.mjs';
import {
  STANDARD_ITEM_TAGS,
  ACTION_TYPE_RANK,
  computeEffectiveStatus,
  normalizeItemFields,
} from './library-chat.mjs';
import { getStartupStatus } from '../startup-windows.mjs';

const SAFE_ID_RE = /^[a-z0-9_-]{1,80}$/i;
const COOKIES_STALE_DAYS = 21;
const YT_DLP_PROBE_TIMEOUT_MS = 8000;
const SCHTASKS_QUERY_TIMEOUT_MS = 3000;

const CLI_TOOLS_TO_SCAN = [
  { name: 'node', cmd: 'node', args: ['--version'], aliases: ['node.js', 'nodejs', 'node'] },
  { name: 'python', cmd: 'python', args: ['--version'], aliases: ['python', 'python3'] },
  { name: 'uv', cmd: 'uv', args: ['--version'], aliases: ['uv', 'uvx'] },
  { name: 'git', cmd: 'git', args: ['--version'], aliases: ['git'] },
  { name: 'docker', cmd: 'docker', args: ['--version'], aliases: ['docker'] },
  { name: 'gh', cmd: 'gh', args: ['--version'], aliases: ['gh', 'github cli'] },
  { name: 'yt-dlp', cmd: 'yt-dlp', args: ['--version'], aliases: ['yt-dlp', 'ytdlp'] },
  { name: 'ffmpeg', cmd: 'ffmpeg', args: ['-version'], aliases: ['ffmpeg'] },
  { name: 'agy', cmd: 'agy', args: ['--version'], aliases: ['agy', 'antigravity'] },
];

function safeReadJson(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

export function measureDirBytes(targetPath) {
  try {
    if (!targetPath || !fs.existsSync(targetPath)) return 0;
    const stat = fs.lstatSync(targetPath);
    if (stat.isFile() || stat.isSymbolicLink()) return stat.size || 0;
    if (!stat.isDirectory()) return 0;
    let total = 0;
    for (const entry of fs.readdirSync(targetPath, { withFileTypes: true })) {
      total += measureDirBytes(path.join(targetPath, entry.name));
    }
    return total;
  } catch {
    return 0;
  }
}

export function formatBytesLabel(bytes) {
  const n = Math.max(0, Number(bytes) || 0);
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  return `${(n / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function execFileSafe(binaryPath, args = [], timeoutMs = 4500) {
  return new Promise((resolve, reject) => {
    execFile(
      binaryPath,
      args,
      {
        shell: false,
        windowsHide: true,
        timeout: timeoutMs,
        maxBuffer: 512 * 1024,
      },
      (err, stdout, stderr) => {
        if (err) {
          if (typeof err.code === 'number') {
            resolve({
              code: err.code,
              stdout: String(stdout || ''),
              stderr: String(stderr || ''),
            });
            return;
          }
          reject(err);
          return;
        }
        resolve({
          code: 0,
          stdout: String(stdout || ''),
          stderr: String(stderr || ''),
        });
      }
    );
  });
}

async function probeBinaryAt(binaryPath, args, timeoutMs = 4500) {
  try {
    const res = await execFileSafe(binaryPath, args, timeoutMs);
    const combined = `${res.stdout || ''}\n${res.stderr || ''}`;
    if (/microsoft store|was not found|could not find the `uv` binary/i.test(combined)) {
      return { installed: false, version: null, rawLine: null };
    }
    const firstLine = combined
      .split(/\r?\n/)
      .map((l) => l.trim())
      .find(Boolean);
    if (res.code === 0) {
      return { installed: true, version: firstLine ? firstLine.slice(0, 120) : 'kurulu', rawLine: firstLine || '' };
    }
  } catch {
    // binary not executable or missing
  }
  return { installed: false, version: null, rawLine: null };
}

async function probeCliVersion(cmd, args, timeoutMs = 4500) {
  const candidates =
    process.platform === 'win32' && !/\.(?:exe|com)$/i.test(cmd)
      ? [cmd, `${cmd}.exe`]
      : [cmd];

  for (const bin of candidates) {
    const res = await probeBinaryAt(bin, args, timeoutMs);
    if (res.installed) {
      return { installed: true, version: res.version };
    }
  }
  return { installed: false, version: null };
}

function parseShortVersion(toolName, rawLine) {
  const clean = String(rawLine || '').trim();
  if (!clean) return null;
  if (toolName === 'ffmpeg') {
    const m = clean.match(/ffmpeg version\s+([^\s]+)/i);
    if (!m) return clean.slice(0, 48);
    const token = m[1].replace(/^n(?=\d+\.\d+)/i, '');
    const semver = token.match(/^(\d+\.\d+(?:\.\d+)?)/);
    return semver ? semver[1] : token.slice(0, 32);
  }
  if (toolName === 'yt-dlp') {
    return clean.split(/\s+/)[0] || clean;
  }
  const verMatch = clean.match(/\bv?\d+\.\d+(?:\.\d+)?[^\s,;]*/i);
  return verMatch ? verMatch[0] : clean.slice(0, 40);
}

function scoreParsedVersion(versionStr) {
  const m = String(versionStr || '').match(/^v?(\d+)\.(\d+)(?:\.(\d+))?/i);
  if (!m) return 0;
  return Number(m[1]) * 1_000_000 + Number(m[2]) * 1_000 + Number(m[3] || 0);
}

function findBinariesInDir(baseDir, fileNamesSet, { maxDepth = 4, nodeModulesFilterRe = null } = {}) {
  const matches = [];
  if (!baseDir || !fs.existsSync(baseDir)) return matches;

  const SKIP_DIRS = new Set(['.git', 'dist', 'build', 'src', 'public', '.cache', '.next', '__pycache__']);
  const stack = [{ dir: baseDir, depth: 0, inNodeModules: false }];

  while (stack.length > 0) {
    const { dir, depth, inNodeModules } = stack.pop();
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const ent of entries) {
      const fullPath = path.join(dir, ent.name);
      if (ent.isFile() || ent.isSymbolicLink()) {
        if (fileNamesSet.has(ent.name.toLowerCase())) {
          matches.push(fullPath);
        }
      } else if (ent.isDirectory() && depth < maxDepth) {
        const lowerName = ent.name.toLowerCase();
        if (SKIP_DIRS.has(lowerName)) continue;
        if (lowerName === 'node_modules') {
          if (nodeModulesFilterRe) {
            stack.push({ dir: fullPath, depth: depth + 1, inNodeModules: true });
          }
          continue;
        }
        if (inNodeModules && nodeModulesFilterRe) {
          // Inside node_modules, allow @scope directories or matching package names only
          const isScopeDir = ent.name.startsWith('@');
          if (!isScopeDir && !nodeModulesFilterRe.test(lowerName)) {
            continue;
          }
        }
        stack.push({ dir: fullPath, depth: depth + 1, inNodeModules: inNodeModules && ent.name.startsWith('@') });
      }
    }
  }
  return matches;
}

function classifyPathSource(binPath, rootDir) {
  const norm = String(binPath || '').toLowerCase();
  const toolsDir = rootDir ? path.join(rootDir, 'tools').toLowerCase() : '';
  if (toolsDir && norm.startsWith(toolsDir)) return 'yerel tools/';
  if (norm.includes('\\winget\\') || norm.includes('/winget/')) return 'WinGet';
  if (norm.includes('\\uv\\cache\\') || norm.includes('/uv/cache/')) return 'uv cache';
  if (norm.includes('\\.local\\bin') || norm.includes('/.local/bin')) return '~/.local/bin';
  if (norm.includes('\\scoop\\')) return 'Scoop';
  if (norm.includes('\\python')) return 'Python';
  return 'PATH';
}

function isFileOrSymlink(filePath) {
  try {
    const st = fs.statSync(filePath);
    if (st.isFile()) return true;
  } catch {
    // Fall back to lstat for symlinks / WinGet reparse points
  }
  try {
    const lst = fs.lstatSync(filePath);
    return lst.isFile() || lst.isSymbolicLink();
  } catch {
    return false;
  }
}

export function buildWindowsToolCandidates(
  toolKey,
  {
    rootDir = null,
    config = null,
    platform = process.platform,
    env = process.env,
    homeDir = os.homedir(),
  } = {}
) {
  const isWin = platform === 'win32';
  const pathDelimiter = path.delimiter;
  const exeNames =
    toolKey === 'yt-dlp'
      ? isWin ? ['yt-dlp.exe'] : ['yt-dlp']
      : toolKey === 'ffmpeg'
        ? isWin ? ['ffmpeg.exe'] : ['ffmpeg']
        : toolKey === 'gallery-dl'
          ? isWin ? ['gallery-dl.exe'] : ['gallery-dl']
          : toolKey === 'uvx'
            ? isWin ? ['uvx.exe'] : ['uvx']
            : [isWin ? `${toolKey}.exe` : toolKey];

  const fileNamesSet = new Set(exeNames.map((n) => n.toLowerCase()));
  const candidates = [];
  const seenPaths = new Set();

  const pushCandidate = (binPath, source) => {
    const clean = String(binPath || '').trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (seenPaths.has(key)) return;
    seenPaths.add(key);
    candidates.push({ binPath: clean, source });
  };

  // 1. Explicit path from videoradar.config.json
  const cfgPath =
    config?.tools?.[toolKey] ||
    config?.tools?.[toolKey.replace(/-/g, '')] ||
    config?.paths?.[toolKey] ||
    null;
  if (typeof cfgPath === 'string' && cfgPath.trim()) {
    const resolvedCfg = rootDir ? path.resolve(rootDir, cfgPath.trim()) : cfgPath.trim();
    if (fs.existsSync(resolvedCfg)) {
      pushCandidate(resolvedCfg, 'config');
    }
  }

  // 2. Project-local tools/ directory (including subdirectories)
  if (rootDir) {
    const toolsDir = path.join(rootDir, 'tools');
    const nmFilter =
      toolKey === 'ffmpeg'
        ? /ffmpeg|remotion|compositor/i
        : new RegExp(toolKey.replace(/[^a-z0-9]/gi, '.*'), 'i');
    const foundInTools = findBinariesInDir(toolsDir, fileNamesSet, {
      maxDepth: 5,
      nodeModulesFilterRe: nmFilter,
    });
    for (const p of foundInTools) {
      pushCandidate(p, 'yerel tools/');
    }
  }

  // 3. System PATH (check concrete files in PATH directories first, then bare name)
  const pathDirs = String(env?.PATH || env?.Path || '').split(pathDelimiter).filter(Boolean);
  for (const dir of pathDirs) {
    for (const exe of exeNames) {
      const full = path.join(dir, exe);
      try {
        if (isFileOrSymlink(full)) {
          pushCandidate(full, classifyPathSource(full, rootDir));
        }
      } catch {
        // skip unreadable dir
      }
    }
  }
  for (const exe of exeNames) {
    pushCandidate(exe, 'PATH');
  }

  // 4. Common Windows user installation locations
  if (isWin) {
    const home = homeDir || os.homedir();
    const localAppData = env?.LOCALAPPDATA || path.join(home, 'AppData', 'Local');
    const appData = env?.APPDATA || path.join(home, 'AppData', 'Roaming');

    const directDirs = [
      { dir: path.join(home, '.local', 'bin'), source: '~/.local/bin' },
      { dir: path.join(localAppData, 'Microsoft', 'WinGet', 'Links'), source: 'WinGet' },
      { dir: path.join(home, 'scoop', 'shims'), source: 'Scoop' },
      { dir: path.join(localAppData, 'Python', 'bin'), source: 'Python' },
      { dir: 'C:\\ffmpeg\\bin', source: 'yerel sistem' },
    ];
    for (const { dir, source } of directDirs) {
      for (const exe of exeNames) {
        const full = path.join(dir, exe);
        try {
          if (isFileOrSymlink(full)) {
            pushCandidate(full, source);
          }
        } catch {
          // ignore
        }
      }
    }

    // Targeted scan inside WinGet Packages (including %LOCALAPPDATA%\Microsoft\WinGet\Packages\yt-dlp*\yt-dlp.exe)
    const wingetPkgDir = path.join(localAppData, 'Microsoft', 'WinGet', 'Packages');
    if (fs.existsSync(wingetPkgDir)) {
      const pkgRe =
        toolKey === 'ffmpeg'
          ? /ffmpeg/i
          : toolKey === 'yt-dlp'
            ? /yt-?dlp/i
            : toolKey === 'gallery-dl'
              ? /gallery-?dl/i
              : /astral|uv/i;
      try {
        for (const ent of fs.readdirSync(wingetPkgDir, { withFileTypes: true })) {
          if (!ent.isDirectory() || !pkgRe.test(ent.name)) continue;
          const pkgPath = path.join(wingetPkgDir, ent.name);
          for (const exe of exeNames) {
            const directExe = path.join(pkgPath, exe);
            if (isFileOrSymlink(directExe)) {
              pushCandidate(directExe, 'WinGet');
            }
          }
          const matches = findBinariesInDir(pkgPath, fileNamesSet, { maxDepth: 3 });
          for (const m of matches) pushCandidate(m, 'WinGet');
        }
      } catch {
        // ignore
      }
    }

    // Python user Scripts directories
    for (const pyBase of [path.join(localAppData, 'Python'), path.join(appData, 'Python')]) {
      if (!fs.existsSync(pyBase)) continue;
      try {
        for (const ent of fs.readdirSync(pyBase, { withFileTypes: true })) {
          if (!ent.isDirectory()) continue;
          for (const exe of exeNames) {
            const full = path.join(pyBase, ent.name, 'Scripts', exe);
            if (isFileOrSymlink(full)) pushCandidate(full, 'Python');
          }
        }
      } catch {
        // ignore
      }
    }

    // uv cache (e.g. gallery-dl.exe or yt-dlp.exe cached by uvx)
    if (toolKey === 'gallery-dl' || toolKey === 'yt-dlp') {
      const uvArchiveDir = path.join(localAppData, 'uv', 'cache', 'archive-v0');
      if (fs.existsSync(uvArchiveDir)) {
        try {
          for (const ent of fs.readdirSync(uvArchiveDir, { withFileTypes: true })) {
            if (!ent.isDirectory()) continue;
            for (const exe of exeNames) {
              const full = path.join(uvArchiveDir, ent.name, 'Scripts', exe);
              if (isFileOrSymlink(full)) pushCandidate(full, 'uv cache');
            }
          }
        } catch {
          // ignore
        }
      }
    }
  }

  return candidates;
}

export async function resolveAndProbeTool(
  toolKey,
  args,
  {
    rootDir = null,
    config = null,
    timeoutMs = null,
    platform = process.platform,
    env = process.env,
    homeDir = os.homedir(),
    probeFn = probeBinaryAt,
  } = {}
) {
  const effectiveTimeoutMs =
    Number.isFinite(Number(timeoutMs)) && Number(timeoutMs) > 0
      ? Number(timeoutMs)
      : toolKey === 'yt-dlp'
        ? YT_DLP_PROBE_TIMEOUT_MS
        : 5000;
  const candidates = buildWindowsToolCandidates(toolKey, { rootDir, config, platform, env, homeDir });
  const toolsGroup = candidates.filter((c) => c.source === 'config' || c.source === 'yerel tools/');
  const restGroup = candidates.filter((c) => c.source !== 'config' && c.source !== 'yerel tools/');

  // If multiple binaries exist in project tools/ (e.g. legacy vs newer ffmpeg), pick the highest working version
  if (toolsGroup.length > 0) {
    let best = null;
    for (const cand of toolsGroup) {
      const probe = await probeFn(cand.binPath, args, effectiveTimeoutMs);
      if (!probe.installed) continue;
      const parsedVer = parseShortVersion(toolKey, probe.version);
      const rank = scoreParsedVersion(parsedVer);
      if (!best || rank > best.rank) {
        best = {
          installed: true,
          version: parsedVer,
          source: cand.source,
          path: cand.binPath,
          rank,
        };
      }
    }
    if (best) {
      const { rank: _r, ...clean } = best;
      return clean;
    }
  }

  for (const cand of restGroup) {
    const probe = await probeFn(cand.binPath, args, effectiveTimeoutMs);
    if (probe.installed) {
      return {
        installed: true,
        version: parseShortVersion(toolKey, probe.version),
        source: cand.source,
        path: cand.binPath,
      };
    }
  }

  return { installed: false, version: null, source: null, path: null };
}

export function parseScheduledTaskXml(xmlText) {
  const clean = String(xmlText || '').replace(/\u0000/g, '').trim();
  if (!clean || !/<Task\b/i.test(clean)) {
    return { valid: false, enabled: false, matchesLauncher: false };
  }

  // Windows Task Scheduler XML schema (mit/task): <Settings><Enabled> defaults to true when omitted.
  const settingsMatch = clean.match(/<Settings\b[^>]*>([\s\S]*?)<\/Settings>/i);
  let enabled = true;
  if (settingsMatch) {
    const enabledMatch = settingsMatch[1].match(/<Enabled\b[^>]*>\s*(true|false)\s*<\/Enabled>/i);
    if (enabledMatch) {
      enabled = enabledMatch[1].toLowerCase() === 'true';
    }
  } else {
    const enabledMatch = clean.match(/<Enabled\b[^>]*>\s*(true|false)\s*<\/Enabled>/i);
    if (enabledMatch) {
      enabled = enabledMatch[1].toLowerCase() === 'true';
    }
  }

  const actionsMatch = clean.match(/<Actions\b[^>]*>([\s\S]*?)<\/Actions>/i);
  const matchesLauncher = Boolean(actionsMatch && /web[\\/]+server\.mjs/i.test(actionsMatch[1]));

  return { valid: true, enabled, matchesLauncher };
}

export async function probeScheduledTaskStartup({
  taskName = 'VideoRadar',
  platform = process.platform,
  timeoutMs = SCHTASKS_QUERY_TIMEOUT_MS,
  execFn = execFileSafe,
} = {}) {
  const cleanTaskName = String(taskName || 'VideoRadar').trim() || 'VideoRadar';
  if (platform !== 'win32') {
    return { exists: false, enabled: false, matchesLauncher: false, taskName: cleanTaskName };
  }
  try {
    const res = await execFn('schtasks.exe', ['/Query', '/TN', cleanTaskName, '/XML'], timeoutMs);
    if (!res || res.code !== 0) {
      return { exists: false, enabled: false, matchesLauncher: false, taskName: cleanTaskName };
    }
    const parsed = parseScheduledTaskXml(res.stdout);
    if (!parsed.valid) {
      return { exists: false, enabled: false, matchesLauncher: false, taskName: cleanTaskName };
    }
    return {
      exists: true,
      enabled: parsed.enabled,
      matchesLauncher: parsed.matchesLauncher,
      taskName: cleanTaskName,
    };
  } catch {
    return { exists: false, enabled: false, matchesLauncher: false, taskName: cleanTaskName };
  }
}

export async function collectSystemHealth({
  rootDir,
  config = null,
  reportsDir,
  inboxDir,
  logsDir,
  cookiesFilePath,
  startupDir = null,
  platform = process.platform,
  env = process.env,
  homeDir = os.homedir(),
  probeFn = probeBinaryAt,
  startupStatusFn = getStartupStatus,
  scheduledTaskProbeFn = probeScheduledTaskStartup,
}) {
  const toolOpts = { rootDir, config, platform, env, homeDir, probeFn };
  const [ytDlpProbe, ffmpegProbe, galleryDlDirect, scheduledTask] = await Promise.all([
    resolveAndProbeTool('yt-dlp', ['--version'], { ...toolOpts, timeoutMs: YT_DLP_PROBE_TIMEOUT_MS }),
    resolveAndProbeTool('ffmpeg', ['-version'], { ...toolOpts, timeoutMs: 5000 }),
    resolveAndProbeTool('gallery-dl', ['--version'], { ...toolOpts, timeoutMs: 5000 }),
    Promise.resolve()
      .then(() => scheduledTaskProbeFn({ taskName: 'VideoRadar', platform }))
      .catch(() => ({ exists: false, enabled: false, matchesLauncher: false, taskName: 'VideoRadar' })),
  ]);

  let galleryDlResult;
  if (galleryDlDirect.installed) {
    galleryDlResult = {
      installed: true,
      label: 'gallery-dl',
      version: galleryDlDirect.version,
      source: galleryDlDirect.source,
      path: galleryDlDirect.path,
    };
  } else {
    const uvxProbe = await resolveAndProbeTool('uvx', ['--version'], { ...toolOpts, timeoutMs: 5000 });
    if (uvxProbe.installed) {
      galleryDlResult = {
        installed: true,
        label: 'uvx gallery-dl',
        version: uvxProbe.version,
        source: uvxProbe.source,
        path: uvxProbe.path,
      };
    } else {
      galleryDlResult = {
        installed: false,
        label: null,
        version: null,
        source: null,
        path: null,
      };
    }
  }

  let reportCount = 0;
  if (reportsDir && fs.existsSync(reportsDir)) {
    reportCount = fs
      .readdirSync(reportsDir)
      .filter((f) => f.endsWith('.json') && SAFE_ID_RE.test(f.slice(0, -5))).length;
  }

  const dataDir = path.join(rootDir, 'data');
  const reportsBytes = measureDirBytes(reportsDir);
  const inboxBytes = measureDirBytes(inboxDir);
  const logsBytes = measureDirBytes(logsDir);
  const totalDataBytes = measureDirBytes(dataDir);

  let cookies = {
    exists: false,
    sizeBytes: 0,
    updatedAt: null,
    ageDays: null,
    staleWarning: false,
    staleThresholdDays: COOKIES_STALE_DAYS,
    warningMessage: null,
  };
  if (cookiesFilePath && fs.existsSync(cookiesFilePath)) {
    try {
      const stat = fs.statSync(cookiesFilePath);
      const ageDays = Math.max(0, Math.floor((Date.now() - stat.mtimeMs) / (1000 * 60 * 60 * 24)));
      const staleWarning = ageDays > COOKIES_STALE_DAYS;
      cookies = {
        exists: true,
        sizeBytes: stat.size || 0,
        updatedAt: stat.mtime.toISOString(),
        ageDays,
        staleWarning,
        staleThresholdDays: COOKIES_STALE_DAYS,
        warningMessage: staleWarning
          ? `cookies.txt ${ageDays} gün önce güncellenmiş (21 gün sınırı aşıldı); Instagram/X oturumu için yenilemeniz önerilir.`
          : null,
      };
    } catch {
      // keep default
    }
  }

  let startup = { installed: false, platform, launcherExists: false };
  try {
    startup = startupStatusFn({ startupDir });
  } catch (err) {
    startup.error = err.message;
  }

  const registryEnabled = Boolean(startup.installed);
  const taskSchedulerEnabled = Boolean(scheduledTask?.enabled);
  const startupEnabled = registryEnabled || taskSchedulerEnabled;
  const startupMatchesLauncher = Boolean(
    startup.matchesLauncher || (taskSchedulerEnabled && scheduledTask?.matchesLauncher)
  );
  const startupMethod = taskSchedulerEnabled
    ? registryEnabled
      ? 'both'
      : 'task-scheduler'
    : registryEnabled
      ? 'registry'
      : 'none';

  return {
    checkedAt: new Date().toISOString(),
    tools: {
      ytDlp: {
        installed: ytDlpProbe.installed,
        version: ytDlpProbe.version,
        source: ytDlpProbe.source,
        path: ytDlpProbe.path,
      },
      galleryDl: galleryDlResult,
      ffmpeg: {
        installed: ffmpegProbe.installed,
        version: ffmpegProbe.version,
        source: ffmpegProbe.source,
        path: ffmpegProbe.path,
      },
    },
    storage: {
      reportCount,
      totalBytes: totalDataBytes,
      totalLabel: formatBytesLabel(totalDataBytes),
      reportsBytes,
      reportsLabel: formatBytesLabel(reportsBytes),
      inboxBytes,
      inboxLabel: formatBytesLabel(inboxBytes),
      logsBytes,
      logsLabel: formatBytesLabel(logsBytes),
    },
    cookies,
    startup: {
      enabled: startupEnabled,
      matchesLauncher: startupMatchesLauncher,
      launcherExists: Boolean(startup.launcherExists),
      shortcutPath: startup.shortcutPath || null,
      platform: startup.platform || platform,
      method: startupMethod,
      registryEnabled,
      taskScheduler: {
        exists: Boolean(scheduledTask?.exists),
        enabled: taskSchedulerEnabled,
        taskName: scheduledTask?.taskName || 'VideoRadar',
      },
    },
  };
}

export async function updateYtDlp({
  rootDir = null,
  config = null,
  platform = process.platform,
  env = process.env,
  homeDir = os.homedir(),
  probeFn = probeBinaryAt,
  execFn = execFileSafe,
} = {}) {
  const found = await resolveAndProbeTool('yt-dlp', ['--version'], {
    rootDir,
    config,
    timeoutMs: YT_DLP_PROBE_TIMEOUT_MS,
    platform,
    env,
    homeDir,
    probeFn,
  });
  if (!found.installed || !found.path) {
    return {
      ok: false,
      status: 'not_installed',
      message: 'yt-dlp bulunamadı. Kurmak için "winget install yt-dlp.yt-dlp" çalıştırabilirsiniz.',
      version: null,
      source: null,
      path: null,
      output: '',
    };
  }

  let res;
  try {
    res = await execFn(found.path, ['-U'], 45000);
  } catch (err) {
    return {
      ok: false,
      status: 'error',
      message: `yt-dlp güncelleme çalıştırılamadı: ${err.message || err}`,
      version: found.version,
      source: found.source,
      path: found.path,
      output: '',
    };
  }

  const combined = `${res.stdout || ''}\n${res.stderr || ''}`.trim();
  const tailOutput = combined.slice(-600);
  const currentProbe = await probeFn(found.path, ['--version'], YT_DLP_PROBE_TIMEOUT_MS);
  const currentVersion = parseShortVersion('yt-dlp', currentProbe.version) || found.version;

  if (isSocketPermissionError(combined)) {
    return {
      ok: false,
      status: 'blocked',
      message: SOCKET_PERMISSION_BLOCKED_MESSAGE,
      version: currentVersion,
      source: found.source,
      path: found.path,
      output: tailOutput,
    };
  }

  if (/up to date|already up-to-date/i.test(combined)) {
    return {
      ok: true,
      status: 'up_to_date',
      message: `yt-dlp zaten en güncel sürümde${currentVersion ? ` (${currentVersion})` : ''}.`,
      version: currentVersion,
      source: found.source,
      path: found.path,
      output: tailOutput,
    };
  }

  if (
    /installed.*(?:pip|winget|brew|scoop|apt|choco|package manager)|you installed yt-dlp with|use that to update|cannot update/i.test(
      combined
    )
  ) {
    const isPip = /\bpip\b|pipx|uv\b/i.test(combined);
    const hint = isPip
      ? 'pip install -U yt-dlp'
      : 'winget upgrade yt-dlp.yt-dlp';
    return {
      ok: true,
      status: 'managed_externally',
      message: `yt-dlp paket yöneticisi ile kurulmuş; kendi kendini güncelleyemez. Terminalde "${hint}" komutunu çalıştırın.`,
      version: currentVersion,
      source: found.source,
      path: found.path,
      output: tailOutput,
    };
  }

  if (
    (res.code === 0 || res.code === 100) &&
    (/updated yt-dlp|updating to|restarting/i.test(combined) ||
      (currentVersion && found.version && currentVersion !== found.version))
  ) {
    return {
      ok: true,
      status: 'updated',
      message: `yt-dlp güncellendi${currentVersion ? ` (${currentVersion})` : ''}.`,
      version: currentVersion,
      source: found.source,
      path: found.path,
      output: tailOutput,
    };
  }

  if (res.code === 100) {
    return {
      ok: true,
      status: 'updated',
      message: `yt-dlp güncellemesi uygulandı${currentVersion ? ` (${currentVersion})` : ''}.`,
      version: currentVersion,
      source: found.source,
      path: found.path,
      output: tailOutput,
    };
  }

  if (res.code === 0) {
    return {
      ok: true,
      status: 'ok',
      message: `yt-dlp güncelleme denetimi tamamlandı${currentVersion ? ` (${currentVersion})` : ''}.`,
      version: currentVersion,
      source: found.source,
      path: found.path,
      output: tailOutput,
    };
  }

  return {
    ok: false,
    status: 'error',
    message: `yt-dlp güncellenemedi (çıkış kodu ${res.code}). Paket yöneticisi kullanıyorsanız "winget upgrade yt-dlp.yt-dlp" veya "pip install -U yt-dlp" deneyin.`,
    version: currentVersion,
    source: found.source,
    path: found.path,
    output: tailOutput,
  };
}

function escapeRegExp(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isTokenMentionedInProfile(profileLower, candidates) {
  for (const raw of candidates) {
    const term = String(raw || '').trim().toLowerCase();
    if (!term) continue;
    const escaped = escapeRegExp(term);
    const re = new RegExp(`(^|[^a-z0-9_@/-])${escaped}(?=$|[^a-z0-9_/-])`, 'i');
    if (re.test(profileLower)) return true;
  }
  return false;
}

function listSubdirectoryNames(dirPath) {
  try {
    if (!dirPath || !fs.existsSync(dirPath)) return [];
    return fs
      .readdirSync(dirPath, { withFileTypes: true })
      .filter((d) => d.isDirectory() && !d.name.startsWith('.'))
      .map((d) => d.name)
      .sort((a, b) => a.localeCompare(b));
  } catch {
    return [];
  }
}

function readMcpServerNames(mcpConfigPath) {
  try {
    if (!mcpConfigPath || !fs.existsSync(mcpConfigPath)) {
      return { readable: false, names: [] };
    }
    const raw = JSON.parse(fs.readFileSync(mcpConfigPath, 'utf8'));
    const serverMap =
      (raw && typeof raw.mcpServers === 'object' && raw.mcpServers) ||
      (raw && typeof raw.servers === 'object' && raw.servers) ||
      null;
    if (!serverMap || Array.isArray(serverMap)) {
      return { readable: true, names: [] };
    }
    // Strictly extract ONLY server names (never read/expose env, headers, tokens, or args)
    const names = Object.entries(serverMap)
      .filter(([, cfg]) => !cfg || cfg.disabled !== true)
      .map(([name]) => String(name).trim())
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b));
    return { readable: true, names };
  } catch {
    return { readable: false, names: [] };
  }
}

function extractMentionedMcpNamesFromProfile(profileText) {
  const lines = String(profileText || '').split(/\r?\n/);
  const found = [];
  for (const line of lines) {
    if (!/aktif\s+mcp\s+sunucu|mcp\s+sunucular/i.test(line)) continue;
    // Remove parenthetical package aliases like (`@playwright/mcp`) before extracting backtick tokens
    const withoutParens = line.replace(/\([^)]*\)/g, ' ');
    const matches = withoutParens.matchAll(/`([a-z0-9][a-z0-9._-]{1,60})`/gi);
    for (const m of matches) {
      const token = m[1].trim();
      if (token && !found.includes(token)) found.push(token);
    }
  }
  return found;
}

export async function scanEnvironmentForProfile({
  profileContent = '',
  homeDir = os.homedir(),
  cliProbeFn = probeCliVersion,
} = {}) {
  const geminiConfigDir = path.join(homeDir, '.gemini', 'config');
  const mcpConfigPath = path.join(geminiConfigDir, 'mcp_config.json');
  const skillsDir = path.join(geminiConfigDir, 'skills');
  const pluginsDir = path.join(geminiConfigDir, 'plugins');

  const mcpScan = readMcpServerNames(mcpConfigPath);
  const skills = listSubdirectoryNames(skillsDir);
  const plugins = listSubdirectoryNames(pluginsDir);

  const cliResults = await Promise.all(
    CLI_TOOLS_TO_SCAN.map(async (tool) => {
      const probe = await cliProbeFn(tool.cmd, tool.args, 4000);
      return {
        name: tool.name,
        aliases: tool.aliases,
        installed: Boolean(probe.installed),
        version: probe.installed ? parseShortVersion(tool.name, probe.version) : null,
      };
    })
  );

  const profileLower = String(profileContent || '').toLowerCase();
  const detectedNew = [];
  const possiblyMissing = [];

  // 1. MCP Servers
  for (const name of mcpScan.names) {
    const spaced = name.replace(/[-_]+/g, ' ');
    if (!isTokenMentionedInProfile(profileLower, [name, spaced])) {
      detectedNew.push({
        name,
        category: 'mcp',
        categoryLabel: 'MCP Sunucusu',
        detail: '~/.gemini/config/mcp_config.json',
      });
    }
  }

  if (mcpScan.readable) {
    const activeLowerSet = new Set(mcpScan.names.map((n) => n.toLowerCase()));
    for (const mentioned of extractMentionedMcpNamesFromProfile(profileContent)) {
      if (!activeLowerSet.has(mentioned.toLowerCase())) {
        possiblyMissing.push({
          name: mentioned,
          category: 'mcp',
          categoryLabel: 'MCP Sunucusu',
          reason: 'Profilde yazılı ama aktif mcp_config.json listesinde bulunamadı.',
        });
      }
    }
  }

  // 2. Local Skills
  for (const name of skills) {
    const spaced = name.replace(/[-_]+/g, ' ');
    if (!isTokenMentionedInProfile(profileLower, [name, spaced])) {
      detectedNew.push({
        name,
        category: 'skill',
        categoryLabel: 'Yerel Beceri',
        detail: '~/.gemini/config/skills/',
      });
    }
  }

  // 3. Local Plugins
  for (const name of plugins) {
    const stripped = name.replace(/-plugin$/i, '');
    const spaced = stripped.replace(/[-_]+/g, ' ');
    if (!isTokenMentionedInProfile(profileLower, [name, stripped, spaced])) {
      detectedNew.push({
        name,
        category: 'plugin',
        categoryLabel: 'Eklenti',
        detail: '~/.gemini/config/plugins/',
      });
    }
  }

  // 4. Core CLI Tools
  for (const cli of cliResults) {
    const mentioned = isTokenMentionedInProfile(profileLower, cli.aliases);
    if (cli.installed && !mentioned) {
      detectedNew.push({
        name: cli.name,
        category: 'cli',
        categoryLabel: 'CLI Aracı',
        detail: cli.version ? `Sürüm: ${cli.version}` : 'PATH üzerinde kurulu',
      });
    } else if (!cli.installed && mentioned) {
      possiblyMissing.push({
        name: cli.name,
        category: 'cli',
        categoryLabel: 'CLI Aracı',
        reason: 'Profilde geçiyor ancak sistem PATH üzerinde bulunamadı.',
      });
    }
  }

  return {
    scannedAt: new Date().toISOString(),
    configReadable: {
      mcpConfig: mcpScan.readable,
      skillsDir: fs.existsSync(skillsDir),
      pluginsDir: fs.existsSync(pluginsDir),
    },
    summary: {
      mcpCount: mcpScan.names.length,
      skillCount: skills.length,
      pluginCount: plugins.length,
      cliInstalledCount: cliResults.filter((c) => c.installed).length,
      detectedNewCount: detectedNew.length,
      possiblyMissingCount: possiblyMissing.length,
    },
    detectedNew,
    possiblyMissing,
    cliTools: cliResults.map(({ aliases, ...rest }) => rest),
  };
}

function formatDateYmd(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export async function buildCleanBackupZip({
  rootDir,
  reportsDir,
  userNotesPath,
  profilePath,
}) {
  const stageRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'videoradar-backup-'));
  const stageDir = path.join(stageRoot, 'payload');
  const zipPath = path.join(stageRoot, 'backup.zip');
  fs.mkdirSync(stageDir, { recursive: true });

  const includedFiles = [];
  let reportCount = 0;

  try {
    // 1. Whitelist: data/reports/*.json ONLY
    if (reportsDir && fs.existsSync(reportsDir)) {
      const dstReportsDir = path.join(stageDir, 'data', 'reports');
      fs.mkdirSync(dstReportsDir, { recursive: true });
      const files = fs
        .readdirSync(reportsDir)
        .filter((f) => f.endsWith('.json') && SAFE_ID_RE.test(f.slice(0, -5)))
        .sort();
      for (const f of files) {
        fs.copyFileSync(path.join(reportsDir, f), path.join(dstReportsDir, f));
        includedFiles.push(`data/reports/${f}`);
        reportCount += 1;
      }
    }

    // 2. Whitelist: data/user-notes.json
    if (userNotesPath && fs.existsSync(userNotesPath)) {
      const dstDataDir = path.join(stageDir, 'data');
      fs.mkdirSync(dstDataDir, { recursive: true });
      fs.copyFileSync(userNotesPath, path.join(dstDataDir, 'user-notes.json'));
      includedFiles.push('data/user-notes.json');
    }

    // 3. Whitelist: videoradar.profile.md
    if (profilePath && fs.existsSync(profilePath)) {
      fs.copyFileSync(profilePath, path.join(stageDir, 'videoradar.profile.md'));
      includedFiles.push('videoradar.profile.md');
    }

    // 4. Whitelist: videoradar.config.json (optional)
    const configPath = path.join(rootDir, 'videoradar.config.json');
    if (fs.existsSync(configPath)) {
      fs.copyFileSync(configPath, path.join(stageDir, 'videoradar.config.json'));
      includedFiles.push('videoradar.config.json');
    }

    // Strictly ensure sensitive/heavy paths are never staged
    for (const forbidden of [
      path.join(stageDir, 'data', 'secrets.json'),
      path.join(stageDir, 'data', 'cookies.txt'),
      path.join(stageDir, 'data', 'inbox'),
      path.join(stageDir, 'data', 'logs'),
    ]) {
      if (fs.existsSync(forbidden)) {
        fs.rmSync(forbidden, { recursive: true, force: true });
      }
    }

    // Create ZIP via built-in tar (-a -c -f) first, falling back to PowerShell Compress-Archive
    let zipped = false;
    try {
      const tarRes = await runProcess('tar', ['-a', '-c', '-f', zipPath, '-C', stageDir, '.'], {
        timeoutMs: 30000,
      });
      if (tarRes.code === 0 && fs.existsSync(zipPath) && fs.statSync(zipPath).size > 20) {
        zipped = true;
      }
    } catch {
      // fall through to PowerShell Compress-Archive
    }

    if (!zipped && process.platform === 'win32') {
      const psCmd =
        'Compress-Archive -Path (Join-Path $env:VR_STAGE_DIR "*") -DestinationPath $env:VR_ZIP_PATH -Force';
      const psRes = await runProcess(
        'powershell.exe',
        ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', psCmd],
        {
          timeoutMs: 30000,
          env: { ...process.env, VR_STAGE_DIR: stageDir, VR_ZIP_PATH: zipPath },
        }
      );
      if (psRes.code === 0 && fs.existsSync(zipPath) && fs.statSync(zipPath).size > 20) {
        zipped = true;
      }
    }

    if (!zipped) {
      throw new Error('ZIP yedeği oluşturulamadı (tar ve PowerShell Compress-Archive başarısız oldu).');
    }

    const buffer = fs.readFileSync(zipPath);
    return {
      buffer,
      filename: `videoradar-backup-${formatDateYmd()}.zip`,
      stats: { reportCount, includedCount: includedFiles.length },
    };
  } finally {
    fs.rmSync(stageRoot, { recursive: true, force: true });
  }
}

const ACTION_TYPE_LABELS = {
  installable_tool: 'Kurulabilir Araç',
  project_practice: 'Pratik / Ayar',
  info_only: 'Bilgi / Haber',
};

const STATUS_LABELS = {
  saved: 'Bakacağım',
  installed: 'Kurulu / Kullanıyorum',
  'installed (oto)': 'Kurulu (Otomatik)',
  rejected: 'İşe Yaramadı',
};

function mdInline(str) {
  return String(str || '')
    .replace(/\r?\n+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildLibraryMarkdownExport({
  reportsDir,
  userNotes = {},
  minUsefulness = 6,
} = {}) {
  const threshold = Number.isFinite(Number(minUsefulness))
    ? Math.max(0, Math.min(10, Number(minUsefulness)))
    : 6;

  const catalogMap = new Map();

  if (reportsDir && fs.existsSync(reportsDir)) {
    const files = fs
      .readdirSync(reportsDir)
      .filter((f) => f.endsWith('.json') && SAFE_ID_RE.test(f.slice(0, -5)))
      .sort();

    for (const file of files) {
      const reportId = file.slice(0, -5);
      const report = safeReadJson(path.join(reportsDir, file));
      if (!report || !Array.isArray(report.items)) continue;

      const repCred = Number.isFinite(Number(report.credibilityScore)) ? Number(report.credibilityScore) : null;
      const repUseful =
        report.usefulnessScore != null && Number.isFinite(Number(report.usefulnessScore))
          ? Number(report.usefulnessScore)
          : null;
      const origUrl = report.video?.originalUrl || null;
      const reportTitle = report.displayTitle || report.video?.title || reportId;

      for (const rawItem of report.items) {
        if (!rawItem || typeof rawItem !== 'object') continue;
        const item = normalizeItemFields(rawItem);
        const key = String(item.canonicalId || '').trim();
        if (!key) continue;

        const cleanSummary = mdInline(item.summary || '');
        const cleanAgentNote = mdInline(item.agentNote || '');
        const itemLinks = [];
        for (const l of Array.isArray(item.links) ? item.links : []) {
          if (l?.url && /^https?:\/\//i.test(String(l.url))) {
            itemLinks.push({ label: mdInline(l.label || 'Bağlantı') || 'Bağlantı', url: String(l.url).trim() });
          }
        }
        if (origUrl && /^https?:\/\//i.test(String(origUrl))) {
          itemLinks.push({ label: `Kaynak (${mdInline(reportTitle).slice(0, 42)})`, url: String(origUrl).trim() });
        }

        if (!catalogMap.has(key)) {
          catalogMap.set(key, {
            canonicalId: key,
            name: mdInline(item.name || key),
            type: mdInline(item.type || ''),
            actionType: item.actionType,
            summary: cleanSummary,
            agentNote: cleanAgentNote,
            tags: [...item.tags],
            credibilityScore: repCred,
            usefulnessScore: repUseful,
            alreadyInstalled: Boolean(item.alreadyInstalled),
            links: itemLinks,
          });
        } else {
          const existing = catalogMap.get(key);
          if (cleanSummary.length > existing.summary.length) existing.summary = cleanSummary;
          if (cleanAgentNote.length > existing.agentNote.length) existing.agentNote = cleanAgentNote;
          if ((ACTION_TYPE_RANK[item.actionType] || 0) > (ACTION_TYPE_RANK[existing.actionType] || 0)) {
            existing.actionType = item.actionType;
          }
          if (repCred != null) {
            existing.credibilityScore =
              existing.credibilityScore != null ? Math.max(existing.credibilityScore, repCred) : repCred;
          }
          if (repUseful != null) {
            existing.usefulnessScore =
              existing.usefulnessScore != null ? Math.max(existing.usefulnessScore, repUseful) : repUseful;
          }
          if (item.alreadyInstalled) existing.alreadyInstalled = true;
          for (const t of item.tags) {
            if (!existing.tags.includes(t)) existing.tags.push(t);
          }
          for (const link of itemLinks) {
            if (!existing.links.some((x) => x.url === link.url)) {
              existing.links.push(link);
            }
          }
        }
      }
    }
  }

  // Filter: exclude rejected; always include manual saved/installed regardless of minUsefulness; otherwise usefulness >= threshold
  const filtered = [];
  for (const entry of catalogMap.values()) {
    const noteEntry = userNotes[entry.canonicalId] || null;
    const manualStatus = noteEntry?.status || null;
    const eff = computeEffectiveStatus(entry.alreadyInstalled, noteEntry);
    const effectiveStatus = eff.status ? (eff.isAuto ? 'installed (oto)' : eff.status) : null;

    if (effectiveStatus === 'rejected') continue;
    const forceKeep = manualStatus === 'saved' || manualStatus === 'installed';
    const meetsThreshold =
      entry.usefulnessScore != null && Number(entry.usefulnessScore) >= threshold;
    if (!forceKeep && !meetsThreshold) continue;

    filtered.push({
      ...entry,
      effectiveStatus,
      userNote: typeof noteEntry?.note === 'string' ? mdInline(noteEntry.note) : '',
    });
  }

  // Group by primary standard tag
  const grouped = new Map();
  for (const tag of STANDARD_ITEM_TAGS) {
    grouped.set(tag, []);
  }
  for (const item of filtered) {
    const primaryTag = STANDARD_ITEM_TAGS.includes(item.tags[0]) ? item.tags[0] : 'Diğer';
    grouped.get(primaryTag).push(item);
  }

  const nonEmptyGroups = [];
  for (const [tag, items] of grouped.entries()) {
    if (items.length === 0) continue;
    items.sort(
      (a, b) =>
        (Number(b.usefulnessScore) || 0) - (Number(a.usefulnessScore) || 0) ||
        (Number(b.credibilityScore) || 0) - (Number(a.credibilityScore) || 0) ||
        a.name.localeCompare(b.name, 'tr')
    );
    nonEmptyGroups.push({ tag, items });
  }

  const today = formatDateYmd();
  const lines = [
    '# VideoRadar Bilgi Bankası',
    '',
    `> Oluşturulma: **${today}** · Toplam **${filtered.length}** araç/yöntem · **${nonEmptyGroups.length}** konu · Eşik: **Fayda ${threshold}+** *(Bakacağım/Kurulu işaretliler dahil, İşe Yaramadı hariç)*`,
    '',
  ];

  if (nonEmptyGroups.length === 0) {
    lines.push('Seçilen fayda eşiği için dışa aktarılacak araç veya yöntem bulunamadı.');
    lines.push('');
  } else {
    for (const { tag, items } of nonEmptyGroups) {
      lines.push(`## ${tag} (${items.length})`);
      lines.push('');
      for (const item of items) {
        const typeLabel = ACTION_TYPE_LABELS[item.actionType] || item.type || 'Öğe';
        const credStr = item.credibilityScore != null ? `${item.credibilityScore}/10` : '—/10';
        const useStr = item.usefulnessScore != null ? `${item.usefulnessScore}/10` : '—/10';
        const statusStr = item.effectiveStatus ? STATUS_LABELS[item.effectiveStatus] || item.effectiveStatus : 'Belirtilmedi';

        lines.push(`### ${item.name}`);
        lines.push(`- **Tür:** ${typeLabel} · **Gerçeklik:** ${credStr} · **Fayda:** ${useStr} · **Kişisel Durum:** ${statusStr}`);
        if (item.summary) {
          lines.push(`- **Ne İşe Yarar:** ${item.summary}`);
        }
        if (item.agentNote) {
          lines.push(`- **AGY Notu:** ${item.agentNote}`);
        }
        if (item.userNote) {
          lines.push(`- **Senin Notun:** ${item.userNote}`);
        }
        if (item.links.length > 0) {
          const linkStr = item.links
            .slice(0, 4)
            .map((l) => `[${l.label.replace(/[\[\]]/g, '')}](${l.url})`)
            .join(' · ');
          lines.push(`- **Bağlantılar:** ${linkStr}`);
        }
        lines.push('');
      }
    }
  }

  return {
    markdown: `${lines.join('\n').trimEnd()}\n`,
    filename: `videoradar-kutuphane-${today}.md`,
    itemCount: filtered.length,
    groupCount: nonEmptyGroups.length,
    minUsefulness: threshold,
  };
}
