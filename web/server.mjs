#!/usr/bin/env node
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadConfig } from '../scripts/lib/config.mjs';
import {
  collectLinks,
  isSocketPermissionError,
  isUrl,
  sanitizeId,
  SOCKET_PERMISSION_BLOCKED_MESSAGE,
} from '../scripts/lib/media.mjs';
import { detectSourceType } from '../scripts/extract.mjs';
import { buildArticleId } from '../scripts/lib/article.mjs';
import {
  ALLOWED_COOKIE_BROWSERS,
  ALLOWED_COOKIE_MODES,
  WINDOWS_COOKIE_LOCK_MESSAGE,
  getCookieSettings,
  getCookiesFilePath,
  isWindowsCookieLockError,
  maskBotToken,
  readSecrets,
  validateNetscapeCookiesText,
  writeSecrets,
} from '../scripts/lib/cookies.mjs';
import { TelegramBotController } from '../scripts/lib/telegram-bot.mjs';
import {
  INSTAGRAM_CAROUSEL_LOGIN_WALL_MESSAGE,
  organizeSlidesToFrames,
} from '../scripts/lib/instagram-carousel.mjs';
import { buildContactSheet } from '../scripts/lib/keyframes.mjs';
import {
  ALLOWED_CHAT_SCOPES,
  askLibraryChat,
  computeEffectiveStatus,
  normalizeChatScope,
  normalizeItemFields,
} from '../scripts/lib/library-chat.mjs';
import {
  buildCleanBackupZip,
  buildLibraryMarkdownExport,
  collectSystemHealth,
  probeScheduledTaskStartup,
  scanEnvironmentForProfile,
  updateYtDlp,
} from '../scripts/lib/maintenance.mjs';
import {
  installStartupShortcut,
  uninstallStartupShortcut,
} from '../scripts/startup-windows.mjs';
import {
  assertPublicHttpUrl,
  UrlSafetyError,
  validatePublicHttpUrlSync,
} from '../scripts/lib/url-safety.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.join(__dirname, 'public');

const config = loadConfig();
const ROOT_DIR = config.resolvedPaths.rootDir;
const DATA_ROOT_DIR = process.env.VIDEORADAR_DATA_ROOT
  ? path.resolve(process.env.VIDEORADAR_DATA_ROOT)
  : ROOT_DIR;
const INBOX_DIR =
  DATA_ROOT_DIR === ROOT_DIR
    ? config.resolvedPaths.inboxDir
    : path.join(DATA_ROOT_DIR, 'data', 'inbox');
const REPORTS_DIR =
  DATA_ROOT_DIR === ROOT_DIR
    ? config.resolvedPaths.reportsDir
    : path.join(DATA_ROOT_DIR, 'data', 'reports');
const UPLOADS_DIR = path.join(INBOX_DIR, '_uploads');
const LOGS_DIR = path.join(DATA_ROOT_DIR, 'data', 'logs');
const SERVER_LOG_PATH = path.join(LOGS_DIR, 'server.log');
const MAX_SERVER_LOG_BYTES = 2 * 1024 * 1024;
const PROFILE_PATH = path.join(ROOT_DIR, 'videoradar.profile.md');
const USER_NOTES_PATH = path.join(DATA_ROOT_DIR, 'data', 'user-notes.json');
const LIBRARY_CHATS_PATH = path.join(DATA_ROOT_DIR, 'data', 'library-chats.json');
const ANALYSIS_COUNTER_PATH = path.join(DATA_ROOT_DIR, 'data', 'analysis-counter.json');
const DISABLE_TELEGRAM =
  process.env.VIDEORADAR_DISABLE_TELEGRAM === '1' ||
  process.env.VIDEORADAR_DISABLE_TELEGRAM === 'true';

function parseEnvBool(raw) {
  const normalized = String(raw || '').trim().toLowerCase();
  return normalized === '1' || normalized === 'true';
}

function parsePositiveInt(raw, fallback) {
  const text = String(raw ?? '').trim();
  if (!/^\d+$/.test(text)) return fallback;
  const num = Number(text);
  if (!Number.isSafeInteger(num) || num < 1) return fallback;
  return num;
}

const DEMO_MODE = parseEnvBool(process.env.VIDEORADAR_DEMO_MODE);
const DEMO_MAX_SCANS = parsePositiveInt(process.env.VIDEORADAR_DEMO_MAX_SCANS, 5);
const DEMO_MAX_CONCURRENT_JOBS = 2;
let demoUsedScans = 0;
let demoInFlightChats = 0;

function getDemoModeState() {
  if (!DEMO_MODE) {
    return {
      enabled: false,
      usedScans: 0,
      maxScans: DEMO_MAX_SCANS,
      remainingScans: DEMO_MAX_SCANS,
    };
  }
  return {
    enabled: true,
    usedScans: demoUsedScans,
    maxScans: DEMO_MAX_SCANS,
    remainingScans: Math.max(0, DEMO_MAX_SCANS - demoUsedScans),
  };
}

function getDemoActiveJobCount() {
  let count = demoInFlightChats;
  for (const job of activeJobs.values()) {
    if (job.stage !== 'done' && job.stage !== 'error') {
      count++;
    }
  }
  return count;
}

function buildDemoQuotaExceededMessage() {
  return `Canlı demo tarama kotası doldu (${demoUsedScans}/${DEMO_MAX_SCANS}). Mevcut arşiv ve raporları incelemeye devam edebilirsiniz.`;
}

function checkDemoScanCapacity(requestedCount = 1) {
  if (!DEMO_MODE) return { allowed: true };
  const count = Math.max(1, Number(requestedCount) || 1);
  const remaining = Math.max(0, DEMO_MAX_SCANS - demoUsedScans);
  if (remaining <= 0) {
    return {
      allowed: false,
      status: 429,
      code: 'DEMO_QUOTA_EXCEEDED',
      error: buildDemoQuotaExceededMessage(),
    };
  }
  if (count > remaining) {
    return {
      allowed: false,
      status: 429,
      code: 'DEMO_QUOTA_INSUFFICIENT',
      error: `Canlı demo tarama kotası yetersiz (kalan: ${remaining}/${DEMO_MAX_SCANS}). Tek seferde en fazla ${remaining} içerik gönderebilirsiniz.`,
    };
  }
  const inFlight = getDemoActiveJobCount();
  if (inFlight + count > DEMO_MAX_CONCURRENT_JOBS) {
    return {
      allowed: false,
      status: 429,
      code: 'DEMO_CONCURRENCY_LIMIT',
      error: `Demo modunda aynı anda en fazla ${DEMO_MAX_CONCURRENT_JOBS} canlı analiz işlenebilir. Mevcut işlerin tamamlanmasını bekleyin.`,
    };
  }
  return { allowed: true };
}

function consumeDemoScanQuota(count = 1) {
  if (!DEMO_MODE) return;
  demoUsedScans += Math.max(1, Number(count) || 1);
  broadcast('demo', getDemoModeState());
}

function sendDemoForbidden(res, error = 'Bu işlem demo modunda devre dışıdır.') {
  return sendJson(res, 403, {
    error,
    demoMode: getDemoModeState(),
  });
}

function sendDemoQuotaError(res, checkResult) {
  return sendJson(res, checkResult.status || 429, {
    error: checkResult.error,
    code: checkResult.code,
    demoMode: getDemoModeState(),
  });
}

fs.mkdirSync(INBOX_DIR, { recursive: true });
fs.mkdirSync(REPORTS_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });
fs.mkdirSync(LOGS_DIR, { recursive: true });

try {
  if (process.cwd() !== ROOT_DIR) {
    process.chdir(ROOT_DIR);
  }
} catch {
  // ignore chdir failure
}

function parseServerCliOptions(argv) {
  let silent = process.env.VIDEORADAR_SILENT === '1' || process.env.VIDEORADAR_SILENT === 'true';
  let mode = process.env.VIDEORADAR_DEFAULT_ANALYSIS_MODE || 'deep';
  for (let i = 0; i < argv.length; i++) {
    const arg = String(argv[i] || '').trim();
    if (arg === '--silent' || arg === '--log-file') {
      silent = true;
    } else if (arg === '--mode' && argv[i + 1]) {
      mode = String(argv[++i]).trim().toLowerCase();
    } else if (arg.startsWith('--mode=')) {
      mode = arg.slice('--mode='.length).trim().toLowerCase();
    }
  }
  return {
    silent,
    defaultAnalysisMode: mode === 'fast' ? 'fast' : 'deep',
  };
}

const SERVER_CLI = parseServerCliOptions(process.argv.slice(2));
const DEFAULT_ANALYSIS_MODE = SERVER_CLI.defaultAnalysisMode;

function resolveAnalysisMode(rawMode) {
  if (rawMode === 'fast') return 'fast';
  if (rawMode === 'deep') return 'deep';
  return DEFAULT_ANALYSIS_MODE;
}

const PORT =
  process.env.PORT !== undefined && process.env.PORT !== '' ? Number(process.env.PORT) : 3050;
const HOST = process.env.HOST || '127.0.0.1';
const AGY_TIMEOUT_SECONDS = Number(process.env.VIDEORADAR_AGY_TIMEOUT_SEC || 300);

const SAFE_ID_RE = /^[a-z0-9_-]{1,80}$/i;
const SAFE_CANONICAL_ID_RE = /^@?[a-z0-9][a-z0-9._/@:-]{0,119}$/i;
const FORBIDDEN_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const ALLOWED_USER_NOTE_STATUSES = new Set(['saved', 'installed', 'rejected']);
const USER_NOTE_MAX_LENGTH = 280;
const ALLOWED_VIDEO_EXTS = new Set(['.mp4', '.mov', '.mkv', '.webm', '.m4v', '.avi']);
const ALLOWED_IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif']);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
};

const activeJobs = new Map();
const sseClients = new Set();

// Sequential agy execution queue (max 1 concurrent agy process)
const agyQueue = [];
let activeAgyTask = null;

function broadcast(event, data) {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(payload);
    } catch {
      sseClients.delete(res);
    }
  }
}

function safeReadJson(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

function writeFileSafe(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      fs.writeFileSync(filePath, content, 'utf8');
      return;
    } catch (err) {
      if ((err?.code === 'EPERM' || err?.code === 'EBUSY') && attempt < 3) {
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 40 * (attempt + 1));
        continue;
      }
      throw err;
    }
  }
}

function writeFileAtomicSafe(filePath, content) {
  const dir = path.dirname(filePath);
  fs.mkdirSync(dir, { recursive: true });
  const tmpPath = path.join(
    dir,
    `.${path.basename(filePath)}.${process.pid}.${Date.now()}.${crypto.randomBytes(4).toString('hex')}.tmp`
  );
  try {
    fs.writeFileSync(tmpPath, content, 'utf8');
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        fs.renameSync(tmpPath, filePath);
        return;
      } catch (err) {
        if ((err?.code === 'EPERM' || err?.code === 'EBUSY' || err?.code === 'EACCES') && attempt < 4) {
          Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50 * (attempt + 1));
          continue;
        }
        throw err;
      }
    }
  } catch (err) {
    try {
      fs.rmSync(tmpPath, { force: true });
    } catch {
      // ignore temp cleanup failure
    }
    throw err;
  }
}

function isValidCanonicalId(value) {
  if (typeof value !== 'string') return false;
  const id = value.trim();
  if (!id || id.length > 120) return false;
  if (FORBIDDEN_OBJECT_KEYS.has(id)) return false;
  if (id.includes('..') || id.includes('//') || id.endsWith('/')) return false;
  return SAFE_CANONICAL_ID_RE.test(id);
}

function parseValidAnalysisNumber(value) {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : null;
}

function normalizeReadAt(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Date.parse(trimmed);
  return Number.isFinite(parsed) ? trimmed : null;
}

let reportReadWriteQueue = Promise.resolve();

function updateReportReadStateSerialized(videoId, read) {
  const task = reportReadWriteQueue.then(() => {
    const reportPath = path.join(REPORTS_DIR, `${videoId}.json`);
    const report = safeReadJson(reportPath);
    if (!report || typeof report !== 'object' || Array.isArray(report)) {
      return { found: false, videoId, isRead: false, readAt: null, changed: false };
    }

    const existingReadAt = normalizeReadAt(report.readAt);
    let nextReadAt = existingReadAt;
    let changed = false;

    if (read) {
      if (!existingReadAt) {
        nextReadAt = new Date().toISOString();
        const updated = { ...report, readAt: nextReadAt };
        writeFileAtomicSafe(reportPath, `${JSON.stringify(updated, null, 2)}\n`);
        changed = true;
      }
    } else if (existingReadAt || Object.prototype.hasOwnProperty.call(report, 'readAt')) {
      const updated = { ...report };
      delete updated.readAt;
      writeFileAtomicSafe(reportPath, `${JSON.stringify(updated, null, 2)}\n`);
      nextReadAt = null;
      changed = true;
    } else {
      nextReadAt = null;
    }

    return {
      found: true,
      videoId,
      isRead: Boolean(nextReadAt),
      readAt: nextReadAt,
      changed,
    };
  });
  reportReadWriteQueue = task.catch(() => {});
  return task;
}

function getReportCreatedMs(report, filePath) {
  const rawDate = report?.createdAt || report?.analyzedAt || '';
  const parsed = rawDate ? Date.parse(rawDate) : Number.NaN;
  if (Number.isFinite(parsed)) return parsed;
  try {
    const st = fs.statSync(filePath);
    return st.birthtimeMs || st.mtimeMs || 0;
  } catch {
    return 0;
  }
}

function readAnalysisCounter() {
  const raw = safeReadJson(ANALYSIS_COUNTER_PATH);
  return parseValidAnalysisNumber(raw?.lastAnalysisNumber) || 0;
}

function writeAnalysisCounter(lastAnalysisNumber) {
  const valid = parseValidAnalysisNumber(lastAnalysisNumber);
  if (!valid) return;
  writeFileAtomicSafe(
    ANALYSIS_COUNTER_PATH,
    `${JSON.stringify({ lastAnalysisNumber: valid, updatedAt: new Date().toISOString() }, null, 2)}\n`
  );
}

function scanMaxReportAnalysisNumber() {
  if (!fs.existsSync(REPORTS_DIR)) return 0;
  let maxNum = 0;
  for (const file of fs.readdirSync(REPORTS_DIR)) {
    if (!file.endsWith('.json')) continue;
    const videoId = file.slice(0, -5);
    if (!SAFE_ID_RE.test(videoId)) continue;
    const report = safeReadJson(path.join(REPORTS_DIR, file));
    const n = parseValidAnalysisNumber(report?.analysisNumber);
    if (n && n > maxNum) maxNum = n;
  }
  return maxNum;
}

function allocateNextAnalysisNumber() {
  const next = Math.max(readAnalysisCounter(), scanMaxReportAnalysisNumber()) + 1;
  writeAnalysisCounter(next);
  return next;
}

function persistReportAnalysisNumber(reportPath, report, preferredNumber = null) {
  if (!report || typeof report !== 'object') return report;
  const existing = parseValidAnalysisNumber(report.analysisNumber);
  if (existing) {
    if (existing > readAnalysisCounter()) {
      writeAnalysisCounter(existing);
    }
    return report;
  }

  const assigned = parseValidAnalysisNumber(preferredNumber) || allocateNextAnalysisNumber();
  const updated = { ...report, analysisNumber: assigned };
  try {
    writeFileAtomicSafe(reportPath, `${JSON.stringify(updated, null, 2)}\n`);
  } catch (err) {
    console.warn(`[ANALYSIS_NUM_WARN] ${path.basename(reportPath)}: ${err.message}`);
  }
  if (assigned > readAnalysisCounter()) {
    writeAnalysisCounter(assigned);
  }
  return updated;
}

function backfillMissingAnalysisNumbers() {
  if (!fs.existsSync(REPORTS_DIR)) return { assignedCount: 0, lastAnalysisNumber: readAnalysisCounter() };
  let maxExisting = readAnalysisCounter();
  const missing = [];

  for (const file of fs.readdirSync(REPORTS_DIR)) {
    if (!file.endsWith('.json')) continue;
    const videoId = file.slice(0, -5);
    if (!SAFE_ID_RE.test(videoId)) continue;
    const filePath = path.join(REPORTS_DIR, file);
    const report = safeReadJson(filePath);
    if (!report || typeof report !== 'object') continue;
    const num = parseValidAnalysisNumber(report.analysisNumber);
    if (num) {
      if (num > maxExisting) maxExisting = num;
    } else {
      let birthMs = 0;
      try {
        birthMs = fs.statSync(filePath).birthtimeMs || 0;
      } catch {
        birthMs = 0;
      }
      missing.push({
        file,
        filePath,
        report,
        createdMs: getReportCreatedMs(report, filePath),
        birthMs,
      });
    }
  }

  missing.sort(
    (a, b) =>
      a.createdMs - b.createdMs ||
      a.birthMs - b.birthMs ||
      a.file.localeCompare(b.file)
  );

  let assignedCount = 0;
  for (const entry of missing) {
    maxExisting += 1;
    const updated = { ...entry.report, analysisNumber: maxExisting };
    writeFileAtomicSafe(entry.filePath, `${JSON.stringify(updated, null, 2)}\n`);
    assignedCount += 1;
  }

  if (maxExisting > 0 && (assignedCount > 0 || !fs.existsSync(ANALYSIS_COUNTER_PATH) || readAnalysisCounter() < maxExisting)) {
    writeAnalysisCounter(maxExisting);
  }

  return { assignedCount, lastAnalysisNumber: maxExisting };
}

function readUserNotes() {
  const raw = safeReadJson(USER_NOTES_PATH);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }
  const clean = {};
  for (const [key, val] of Object.entries(raw)) {
    if (!isValidCanonicalId(key) || !val || typeof val !== 'object' || Array.isArray(val)) continue;
    const status =
      typeof val.status === 'string' && ALLOWED_USER_NOTE_STATUSES.has(val.status) ? val.status : null;
    const note =
      typeof val.note === 'string'
        ? val.note.replace(/[\r\n]+/g, ' ').trim().slice(0, USER_NOTE_MAX_LENGTH)
        : '';
    const manualClear = status !== null ? false : Boolean(val.manualClear);
    const readAt = normalizeReadAt(val.readAt);
    if (status === null && note === '' && !manualClear && !readAt) continue;
    clean[key] = {
      status,
      note,
      manualClear,
      readAt,
      updatedAt: typeof val.updatedAt === 'string' && val.updatedAt ? val.updatedAt : null,
    };
  }
  return clean;
}

let userNotesWriteQueue = Promise.resolve();

function updateUserNoteSerialized({ canonicalId, status, note, manualClear = false }) {
  const task = userNotesWriteQueue.then(() => {
    const notes = readUserNotes();
    const existingReadAt = normalizeReadAt(notes[canonicalId]?.readAt);
    const effectiveManualClear = status !== null ? false : Boolean(manualClear);
    if (status === null && note === '' && !effectiveManualClear && !existingReadAt) {
      delete notes[canonicalId];
      writeFileAtomicSafe(USER_NOTES_PATH, `${JSON.stringify(notes, null, 2)}\n`);
      return { canonicalId, entry: null, deleted: true, userNotes: notes };
    }
    const entry = {
      status,
      note,
      manualClear: effectiveManualClear,
      readAt: existingReadAt,
      updatedAt: new Date().toISOString(),
    };
    notes[canonicalId] = entry;
    writeFileAtomicSafe(USER_NOTES_PATH, `${JSON.stringify(notes, null, 2)}\n`);
    return { canonicalId, entry, deleted: false, userNotes: notes };
  });
  userNotesWriteQueue = task.catch(() => {});
  return task;
}

function updateToolReadStateSerialized({ canonicalId, read }) {
  const task = userNotesWriteQueue.then(() => {
    const notes = readUserNotes();
    const prev = notes[canonicalId] || {
      status: null,
      note: '',
      manualClear: false,
      readAt: null,
      updatedAt: null,
    };
    const existingReadAt = normalizeReadAt(prev.readAt);
    let nextReadAt = existingReadAt;
    let changed = false;

    if (read) {
      if (!existingReadAt) {
        nextReadAt = new Date().toISOString();
        notes[canonicalId] = {
          status: prev.status,
          note: prev.note,
          manualClear: prev.manualClear,
          readAt: nextReadAt,
          updatedAt: prev.updatedAt,
        };
        writeFileAtomicSafe(USER_NOTES_PATH, `${JSON.stringify(notes, null, 2)}\n`);
        changed = true;
      }
    } else if (existingReadAt) {
      nextReadAt = null;
      if (prev.status === null && prev.note === '' && !prev.manualClear) {
        delete notes[canonicalId];
      } else {
        notes[canonicalId] = {
          status: prev.status,
          note: prev.note,
          manualClear: prev.manualClear,
          readAt: null,
          updatedAt: prev.updatedAt,
        };
      }
      writeFileAtomicSafe(USER_NOTES_PATH, `${JSON.stringify(notes, null, 2)}\n`);
      changed = true;
    } else {
      nextReadAt = null;
    }

    return {
      canonicalId,
      isRead: Boolean(nextReadAt),
      readAt: nextReadAt,
      entry: notes[canonicalId] || null,
      userNotes: notes,
      changed,
    };
  });
  userNotesWriteQueue = task.catch(() => {});
  return task;
}

const MAX_CHAT_SESSIONS = 50;
const MAX_MESSAGES_PER_SESSION = 100;
const DEFAULT_CHAT_TITLE = 'Yeni Sohbet';

function createEmptyChatSession(scope = 'all') {
  const now = new Date().toISOString();
  return {
    id: `chat-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    title: DEFAULT_CHAT_TITLE,
    createdAt: now,
    updatedAt: now,
    scope: normalizeChatScope(scope),
    messages: [],
  };
}

function deriveChatTitleFromQuestion(text) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return DEFAULT_CHAT_TITLE;
  return clean.length <= 52 ? clean : `${clean.slice(0, 51).trim()}…`;
}

function sanitizeStoredChatMessage(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const role = raw.role === 'assistant' ? 'assistant' : raw.role === 'user' ? 'user' : null;
  const content = String(raw.content || '').trim().slice(0, 12000);
  if (!role || !content) return null;

  const msg = {
    id:
      typeof raw.id === 'string' && SAFE_ID_RE.test(raw.id)
        ? raw.id
        : `msg-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    role,
    content,
    createdAt: typeof raw.createdAt === 'string' && raw.createdAt ? raw.createdAt : new Date().toISOString(),
  };

  if (role === 'assistant') {
    msg.referencedItems = Array.isArray(raw.referencedItems)
      ? raw.referencedItems
          .filter((r) => r && typeof r === 'object' && isValidCanonicalId(r.canonicalId))
          .slice(0, 20)
          .map((r) => ({
            canonicalId: String(r.canonicalId).trim(),
            name: String(r.name || r.canonicalId).trim().slice(0, 120),
            reportId: typeof r.reportId === 'string' && SAFE_ID_RE.test(r.reportId) ? r.reportId : '',
          }))
      : [];
    msg.scannedTools = Array.isArray(raw.scannedTools)
      ? raw.scannedTools
          .filter((t) => t && typeof t === 'object' && isValidCanonicalId(t.canonicalId))
          .slice(0, 200)
          .map((t) => ({
            canonicalId: String(t.canonicalId).trim(),
            name: String(t.name || t.canonicalId).trim().slice(0, 120),
            status: typeof t.status === 'string' ? t.status.slice(0, 24) : 'yeni',
          }))
      : [];
    msg.scannedCount = Number.isFinite(Number(raw.scannedCount))
      ? Math.max(0, Math.round(Number(raw.scannedCount)))
      : msg.scannedTools.length;
    if (typeof raw.scope === 'string' && ALLOWED_CHAT_SCOPES.has(raw.scope)) {
      msg.scope = raw.scope;
    }
  } else if (raw.focusedTool && typeof raw.focusedTool === 'object' && isValidCanonicalId(raw.focusedTool.canonicalId)) {
    msg.focusedTool = {
      canonicalId: String(raw.focusedTool.canonicalId).trim(),
      name: String(raw.focusedTool.name || raw.focusedTool.canonicalId).trim().slice(0, 120),
    };
  }

  return msg;
}

function sanitizeStoredChatSession(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const id = typeof raw.id === 'string' && SAFE_ID_RE.test(raw.id) ? raw.id : null;
  if (!id || FORBIDDEN_OBJECT_KEYS.has(id)) return null;
  const now = new Date().toISOString();
  const messages = Array.isArray(raw.messages)
    ? raw.messages.map(sanitizeStoredChatMessage).filter(Boolean).slice(-MAX_MESSAGES_PER_SESSION)
    : [];
  const rawTitle = typeof raw.title === 'string' ? raw.title.replace(/\s+/g, ' ').trim().slice(0, 80) : '';
  const firstUserMsg = messages.find((m) => m.role === 'user');
  const title = rawTitle || (firstUserMsg ? deriveChatTitleFromQuestion(firstUserMsg.content) : DEFAULT_CHAT_TITLE);

  return {
    id,
    title,
    createdAt: typeof raw.createdAt === 'string' && raw.createdAt ? raw.createdAt : now,
    updatedAt: typeof raw.updatedAt === 'string' && raw.updatedAt ? raw.updatedAt : now,
    scope: normalizeChatScope(raw.scope),
    messages,
  };
}

function readLibraryChatStore() {
  const raw = safeReadJson(LIBRARY_CHATS_PATH);
  const rawSessions = Array.isArray(raw?.sessions) ? raw.sessions : [];
  const sessions = [];
  const seen = new Set();
  for (const s of rawSessions) {
    const clean = sanitizeStoredChatSession(s);
    if (!clean || seen.has(clean.id)) continue;
    seen.add(clean.id);
    sessions.push(clean);
  }
  sessions.sort((a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime());
  const trimmed = sessions.slice(0, MAX_CHAT_SESSIONS);
  const activeSessionId =
    typeof raw?.activeSessionId === 'string' && trimmed.some((s) => s.id === raw.activeSessionId)
      ? raw.activeSessionId
      : trimmed[0]?.id || null;
  return { activeSessionId, sessions: trimmed };
}

let libraryChatsWriteQueue = Promise.resolve();

function mutateLibraryChatStore(mutator) {
  const task = libraryChatsWriteQueue.then(() => {
    const store = readLibraryChatStore();
    const result = mutator(store) || {};
    store.sessions.sort((a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime());
    store.sessions = store.sessions.slice(0, MAX_CHAT_SESSIONS);
    if (!store.activeSessionId || !store.sessions.some((s) => s.id === store.activeSessionId)) {
      store.activeSessionId = store.sessions[0]?.id || null;
    }
    writeFileAtomicSafe(LIBRARY_CHATS_PATH, `${JSON.stringify(store, null, 2)}\n`);
    return { store, ...result };
  });
  libraryChatsWriteQueue = task.catch(() => {});
  return task;
}

function normalizeSourceType(meta, report) {
  const candidate = report?.sourceType || meta?.sourceType;
  if (candidate === 'article') return 'article';
  if (candidate === 'carousel') return 'carousel';
  return 'video';
}

function summarizeUserError(rawError, code = null) {
  const raw = String(rawError || '').replace(/^\[HATA\]\s*/m, '').trim();
  if (isWindowsCookieLockError(raw) || raw.includes('çerez kilidi')) {
    return WINDOWS_COOKIE_LOCK_MESSAGE;
  }
  if (isSocketPermissionError(raw)) {
    return SOCKET_PERMISSION_BLOCKED_MESSAGE;
  }
  if (raw.includes('kaydırmalı gönderi için oturum istiyor') || raw.includes(INSTAGRAM_CAROUSEL_LOGIN_WALL_MESSAGE)) {
    return INSTAGRAM_CAROUSEL_LOGIN_WALL_MESSAGE;
  }
  if (/no video formats found|there is no video in this post/i.test(raw)) {
    return 'Bu bağlantı video içermiyor ve görsel slayt olarak da alınamadı.';
  }
  if (/gizli hesaba ait|oturum gerektirdiği|login required|private|sign in|cookies|http error 403|404|not found|unavailable/i.test(raw)) {
    return 'Bu bağlantı gizli hesaba ait, silinmiş veya erişime kapalı.';
  }
  if (/could not resolve host|enotfound|fetch failed|econnrefused|\bnetwork\b/i.test(raw)) {
    return 'Bağlantıya ulaşılamadı; internet bağlantısını veya URL adresini kontrol edin.';
  }
  if (/zaman aşımı|timed out|timeout/i.test(raw)) {
    return 'İşlem zaman aşımına uğradı; biraz sonra tekrar deneyebilirsiniz.';
  }
  if (/captcha|verify you are human|ödeme duvarı/i.test(raw)) {
    return 'Sayfa doğrulama (CAPTCHA) veya ödeme duvarı arkasında olduğu için otomatik çekilemedi.';
  }
  // Extract first clean human-readable line if already Turkish
  const firstLine = raw.split(/\r?\n/).map((l) => l.trim()).find((l) => l && !l.startsWith('at ') && !l.startsWith('ERROR:'));
  if (firstLine && firstLine.length <= 200) {
    return firstLine;
  }
  return code != null
    ? `İçerik işlenirken teknik bir hata oluştu (çıkış kodu: ${code}).`
    : 'İçerik işlenirken beklenmeyen bir hata oluştu.';
}

function normalizeUrlForDedup(raw) {
  try {
    const u = new URL(String(raw || '').trim());
    const host = u.hostname.toLowerCase().replace(/^(?:www\.|m\.)/, '');

    // Normalize YouTube watch/shorts/youtu.be to canonical yt:<id>
    if (host === 'youtu.be') {
      const id = u.pathname.replace(/^\/+/, '').split('/')[0];
      if (id) return `youtube:${id}`;
    }
    if (host === 'youtube.com') {
      if (u.pathname === '/watch' && u.searchParams.get('v')) {
        return `youtube:${u.searchParams.get('v')}`;
      }
      const shortsMatch = u.pathname.match(/^\/shorts\/([^/?#]+)/);
      if (shortsMatch) return `youtube:${shortsMatch[1]}`;
    }

    // Normalize Instagram /p/<id> and /reel/<id>
    if (host === 'instagram.com') {
      const igMatch = u.pathname.match(/^\/(?:p|reel|reels)\/([^/?#]+)/i);
      if (igMatch) return `instagram:${igMatch[1]}`;
    }

    // Strip common tracking parameters
    const cleanParams = new URLSearchParams();
    for (const [k, v] of u.searchParams.entries()) {
      if (/^(?:utm_|fbclid|gclid|igsh|igshid|si|ref|feature|t$)/i.test(k)) continue;
      cleanParams.append(k, v);
    }
    cleanParams.sort();
    const qs = cleanParams.toString();
    const pathname = u.pathname.replace(/\/+$/, '') || '/';
    return `${host}${pathname}${qs ? `?${qs}` : ''}`;
  } catch {
    return String(raw || '').trim().toLowerCase();
  }
}

function sendJson(res, statusCode, body) {
  const data = JSON.stringify(body);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(data);
}

function readJsonBody(req, maxBytes = 1024 * 128) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(Object.assign(new Error('İstek gövdesi izin verilen sınırı aşıyor.'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8').trim();
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(Object.assign(new Error('Geçersiz JSON gövdesi.'), { statusCode: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function pushLog(job, label, tool = null, level = 'info') {
  const elapsedSec = Math.max(0, Math.round((Date.now() - new Date(job.startedAt).getTime()) / 1000));
  if (!Array.isArray(job.logs)) job.logs = [];
  const last = job.logs[job.logs.length - 1];
  if (last && last.label === label && last.tool === tool) return;
  job.logs.push({
    at: new Date().toISOString(),
    elapsedSec,
    tool,
    label,
    level,
  });
  if (job.logs.length > 25) {
    job.logs = job.logs.slice(-25);
  }
}

function describeAgyToolStep(toolName, params = {}) {
  const p = params || {};
  const filePath = p.Path || p.path || p.TargetFile || p.AbsolutePath || '';
  const base = filePath ? path.basename(String(filePath)) : '';

  if (toolName === 'read_file' || toolName === 'view_file') {
    if (String(filePath).includes('rubrics')) return { tool: 'rubric', label: `Rubrik yükleniyor: ${base}` };
    if (base === 'videoradar.profile.md') return { tool: 'profile', label: 'Kişisel profil okunuyor' };
    if (base === 'user-notes.json') return { tool: 'notes', label: 'Kişisel durum & notlar okunuyor' };
    if (base === 'mcp_config.json') return { tool: 'config', label: '~/.gemini/config/ çakışma kontrolü' };
    if (base === 'contact_sheet.jpg' || base.startsWith('frame_') || base.startsWith('slide_')) {
      return { tool: 'vision', label: `Görsel inceleniyor: ${base}` };
    }
    if (base) return { tool: 'read', label: `Okunuyor: ${base}` };
    return { tool: 'read', label: 'Dosya okunuyor' };
  }
  if (toolName === 'search_web') {
    const q = String(p.query || '').slice(0, 68);
    return { tool: 'search_web', label: q ? `Canlı doğrulama: "${q}"` : 'Canlı web doğrulaması' };
  }
  if (toolName === 'call_mcp_tool') {
    const server = p.ServerName || 'mcp';
    const url = p.Arguments?.url ? String(p.Arguments.url).slice(0, 68) : '';
    return { tool: server, label: url ? `Canlı kaynak (${server}): ${url}` : `Araç: ${server}` };
  }
  if (toolName === 'write_file' || toolName === 'write_to_file' || toolName === 'edit_file') {
    return { tool: 'write', label: base ? `Kaydediliyor: ${base}` : 'Rapor yazılıyor' };
  }
  if (toolName === 'run_command') {
    return { tool: 'cmd', label: p.toolSummary || 'Komut çalıştırılıyor' };
  }
  return { tool: toolName || 'agy', label: `Araç çalışıyor: ${toolName || 'agy'}` };
}

function resolvePreviewImagePath(videoId, dir, meta) {
  const candidates = [
    meta?.keyframes?.frames?.[0]?.file,
    meta?.files?.coverImage,
    meta?.keyframes?.contactSheet,
  ].filter(Boolean);
  for (const rel of candidates) {
    const cleanRel = String(rel).replace(/\\/g, '/').replace(/^\/+/, '');
    if (!cleanRel || cleanRel.includes('..')) continue;
    const abs = path.join(dir, cleanRel);
    if (fs.existsSync(abs)) {
      return `/api/media/${encodeURIComponent(videoId)}/${cleanRel}`;
    }
  }
  return null;
}

function buildOverviewData() {
  const entriesMap = new Map();

  // 1. Read inbox items
  if (fs.existsSync(INBOX_DIR)) {
    for (const dirent of fs.readdirSync(INBOX_DIR, { withFileTypes: true })) {
      if (!dirent.isDirectory() || dirent.name.startsWith('_') || dirent.name.startsWith('.')) continue;
      const videoId = dirent.name;
      if (!SAFE_ID_RE.test(videoId)) continue;
      const dir = path.join(INBOX_DIR, videoId);
      const meta = safeReadJson(path.join(dir, 'meta.json'));
      const status = safeReadJson(path.join(dir, 'status.json'));
      const sourceType = normalizeSourceType(meta, null);
      entriesMap.set(videoId, {
        videoId,
        sourceType,
        displayTitle: meta?.title || status?.source || videoId,
        rawTitle: meta?.title || videoId,
        channel: meta?.channel || meta?.siteName || null,
        platform: meta?.platform || (sourceType === 'article' ? 'Web' : 'Video'),
        originalUrl: meta?.originalUrl || null,
        normalizedUrl: meta?.originalUrl ? normalizeUrlForDedup(meta.originalUrl) : null,
        durationSec: meta?.durationSec ?? null,
        stage: status?.stage || (meta ? 'ready' : 'unknown'),
        progress: status?.progress ?? (meta ? 100 : 0),
        transcriptionEngine: meta?.transcription?.engine || null,
        totalDurationMs: meta?.processing?.totalDurationMs ?? null,
        frameCount: meta?.keyframes?.count ?? 0,
        previewImage: resolvePreviewImagePath(videoId, dir, meta),
        hasReport: false,
        analysisNumber: null,
        category: null,
        secondaryCategory: null,
        credibilityScore: null,
        usefulnessScore: null,
        usefulnessLabel: null,
        usefulnessReason: null,
        hypeLevel: null,
        executiveSummary: null,
        claimsCount: 0,
        itemsCount: 0,
        items: [],
        previouslyReviewed: [],
        readAt: null,
        isRead: false,
        analyzedAt: null,
        updatedAt: meta?.processing?.completedAt || status?.updatedAt || fs.statSync(dir).mtime.toISOString(),
      });
    }
  }

  // 2. Merge reports (authoritative)
  if (fs.existsSync(REPORTS_DIR)) {
    for (const file of fs.readdirSync(REPORTS_DIR)) {
      if (!file.endsWith('.json')) continue;
      const videoId = file.slice(0, -5);
      if (!SAFE_ID_RE.test(videoId)) continue;
      const filePath = path.join(REPORTS_DIR, file);
      let report = safeReadJson(filePath);
      if (!report) continue;
      if (!parseValidAnalysisNumber(report.analysisNumber)) {
        report = persistReportAnalysisNumber(filePath, report);
      }

      const existing = entriesMap.get(videoId) || {};
      const sourceType = normalizeSourceType(existing, report);
      const items = Array.isArray(report.items) ? report.items.map(normalizeItemFields) : [];
      const origUrl = report.video?.originalUrl || existing.originalUrl || null;
      const displayTitle = report.displayTitle || report.video?.title || existing.displayTitle || videoId;
      const readAt = normalizeReadAt(report.readAt);

      entriesMap.set(videoId, {
        ...existing,
        videoId,
        sourceType,
        displayTitle,
        rawTitle: report.video?.title || existing.rawTitle || displayTitle,
        channel: report.video?.channel || report.video?.siteName || existing.channel || null,
        platform: report.video?.platform || existing.platform || (sourceType === 'article' ? 'Web' : 'Video'),
        originalUrl: origUrl,
        normalizedUrl: origUrl ? normalizeUrlForDedup(origUrl) : null,
        durationSec: report.video?.durationSec ?? existing.durationSec ?? null,
        stage: 'done',
        progress: 100,
        transcriptionEngine: report.video?.transcriptionEngine || existing.transcriptionEngine || null,
        hasReport: true,
        analysisNumber: parseValidAnalysisNumber(report.analysisNumber),
        category: report.category || 'general_claim',
        secondaryCategory: report.secondaryCategory || null,
        credibilityScore: report.credibilityScore ?? null,
        usefulnessScore: report.usefulnessScore ?? null,
        usefulnessLabel: report.usefulnessLabel || null,
        usefulnessReason: report.usefulnessReason || null,
        hypeLevel: report.hypeLevel || null,
        executiveSummary: report.executiveSummary || '',
        claimsCount: Array.isArray(report.claims) ? report.claims.length : 0,
        itemsCount: items.length,
        items,
        previouslyReviewed: Array.isArray(report.previouslyReviewed) ? report.previouslyReviewed : [],
        readAt,
        isRead: Boolean(readAt),
        analyzedAt: report.analyzedAt || existing.updatedAt || new Date().toISOString(),
        updatedAt: report.analyzedAt || existing.updatedAt || new Date().toISOString(),
      });
    }
  }

  const entries = Array.from(entriesMap.values()).sort(
    (a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime()
  );

  // 3. Build Channels / Sites summary
  const channelMap = new Map();
  for (const e of entries) {
    if (!e.hasReport) continue;
    const rawChannel = (e.channel || e.platform || 'Bilinmeyen').trim();
    const key = rawChannel.toLowerCase();
    if (!channelMap.has(key)) {
      channelMap.set(key, {
        channel: rawChannel,
        platform: e.platform || 'Web',
        sourceType: e.sourceType,
        count: 0,
        credSum: 0,
        useSum: 0,
        useCount: 0,
        videoIds: [],
      });
    }
    const ch = channelMap.get(key);
    ch.count += 1;
    ch.credSum += Number(e.credibilityScore) || 0;
    if (e.usefulnessScore != null) {
      ch.useSum += Number(e.usefulnessScore);
      ch.useCount += 1;
    }
    ch.videoIds.push(e.videoId);
  }

  const channels = Array.from(channelMap.values())
    .map((ch) => ({
      channel: ch.channel,
      platform: ch.platform,
      sourceType: ch.sourceType,
      count: ch.count,
      avgCredibility: Number((ch.credSum / ch.count).toFixed(1)),
      avgUsefulness: ch.useCount > 0 ? Number((ch.useSum / ch.useCount).toFixed(1)) : null,
      videoIds: ch.videoIds,
    }))
    .sort((a, b) => b.count - a.count || (b.avgUsefulness || 0) - (a.avgUsefulness || 0));

  // 4. Known canonicalIds for prompt dedup hint
  const knownCanonicals = [];
  const seenCanon = new Set();
  for (const e of entries) {
    if (!e.hasReport) continue;
    for (const it of e.items) {
      if (it.canonicalId && !seenCanon.has(it.canonicalId)) {
        seenCanon.add(it.canonicalId);
        knownCanonicals.push(`${it.canonicalId} (${e.videoId})`);
      }
    }
  }

  return { entries, channels, knownCanonicals };
}

function measurePathBytes(targetPath) {
  try {
    if (!fs.existsSync(targetPath)) return 0;
    const stat = fs.lstatSync(targetPath);
    if (stat.isFile() || stat.isSymbolicLink()) return stat.size || 0;
    if (!stat.isDirectory()) return 0;
    let total = 0;
    for (const entry of fs.readdirSync(targetPath, { withFileTypes: true })) {
      total += measurePathBytes(path.join(targetPath, entry.name));
    }
    return total;
  } catch {
    return 0;
  }
}

function formatFreedSpaceLabel(bytes) {
  const safe = Math.max(0, Number(bytes) || 0);
  if (safe >= 1024 * 1024) {
    return `${(safe / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${Math.max(1, Math.round(safe / 1024))} KB`;
}

function deleteReportAndInboxById(reportId) {
  const cleanId = String(reportId || '').trim();
  if (!SAFE_ID_RE.test(cleanId)) {
    throw new Error('Geçersiz rapor kimliği.');
  }

  const reportsBase = path.resolve(REPORTS_DIR);
  const inboxBase = path.resolve(INBOX_DIR);
  const jsonPath = path.resolve(reportsBase, `${cleanId}.json`);
  const mdPath = path.resolve(reportsBase, `${cleanId}.md`);
  const inboxPath = path.resolve(inboxBase, cleanId);

  if (
    !jsonPath.startsWith(reportsBase + path.sep) ||
    !mdPath.startsWith(reportsBase + path.sep) ||
    !inboxPath.startsWith(inboxBase + path.sep)
  ) {
    throw new Error('Geçersiz dosya yolu.');
  }

  let freedBytes = 0;
  let removedAnything = false;

  if (fs.existsSync(jsonPath)) {
    freedBytes += measurePathBytes(jsonPath);
    fs.rmSync(jsonPath, { force: true });
    removedAnything = true;
  }
  if (fs.existsSync(mdPath)) {
    freedBytes += measurePathBytes(mdPath);
    fs.rmSync(mdPath, { force: true });
    removedAnything = true;
  }
  if (fs.existsSync(inboxPath)) {
    freedBytes += measurePathBytes(inboxPath);
    fs.rmSync(inboxPath, { recursive: true, force: true });
    removedAnything = true;
  }

  // Remove completed/errored in-memory job records for this videoId (never touch data/user-notes.json)
  for (const [jobId, job] of activeJobs.entries()) {
    if (job.videoId === cleanId && ['done', 'ready', 'error'].includes(job.stage)) {
      activeJobs.delete(jobId);
    }
  }

  return { reportId: cleanId, deleted: removedAnything, freedBytes };
}

function findExistingEntryByUrl(rawUrl) {
  const norm = normalizeUrlForDedup(rawUrl);
  if (!norm) return null;
  const { entries } = buildOverviewData();
  return entries.find((e) => e.normalizedUrl === norm && e.hasReport) || null;
}

function updateQueuedPositions() {
  agyQueue.forEach((task, idx) => {
    const pos = idx + 1;
    if (task.job) {
      task.job.queuePosition = pos;
      task.job.message = `Sırada bekliyor (#${pos} — önceki analiz bitince otomatik başlayacak)...`;
      task.job.updatedAt = new Date().toISOString();
      broadcast('job', task.job);
    }
  });
}

function enqueueAgyTask(task) {
  agyQueue.push(task);
  if (!activeAgyTask) {
    drainAgyQueue();
  } else {
    updateQueuedPositions();
  }
}

function drainAgyQueue() {
  if (activeAgyTask || agyQueue.length === 0) return;
  const next = agyQueue.shift();
  activeAgyTask = next;
  updateQueuedPositions();
  executeAgyAnalysisTask(next);
}

function finishActiveAgyTask() {
  activeAgyTask = null;
  setImmediate(drainAgyQueue);
}

function scheduleJobCleanup(jobId) {
  setTimeout(() => {
    const j = activeJobs.get(jobId);
    if (j && ['done', 'ready', 'error'].includes(j.stage)) {
      activeJobs.delete(jobId);
    }
  }, 1000 * 60 * 15);
}

function executeAgyAnalysisTask({ job, videoId, analysisMode = DEFAULT_ANALYSIS_MODE }) {
  const mode = resolveAnalysisMode(analysisMode);
  const effort = mode === 'deep' ? 'medium' : 'low';
  const existingReportPath = path.join(REPORTS_DIR, `${videoId}.json`);
  const previousAnalysisNumber = parseValidAnalysisNumber(safeReadJson(existingReportPath)?.analysisNumber);
  const { knownCanonicals } = buildOverviewData();
  const inboxMeta = safeReadJson(path.join(INBOX_DIR, videoId, 'meta.json'));
  const isCarousel = normalizeSourceType(inboxMeta, null) === 'carousel';
  const canonHint =
    knownCanonicals.length > 0
      ? ` Daha önce incelenen canonicalId listesi: ${knownCanonicals.slice(0, 20).join(', ')}. Aynı araç/konu varsa previouslyReviewed alanına ekle.`
      : '';
  const carouselHint = isCarousel
    ? ' KAYDIRMALI SLAYT (CAROUSEL) KURALI: Yalnızca contact_sheet.jpg ile yetinme; frames/slide_01.jpg ... slide_10.jpg tekil slayt görsellerini doğrudan paralel okuyup content.txt açıklamasıyla (varsa transcript.txt ile) birleştirerek tüm iddiaları ve araçları çıkar; JSON içinde sourceType: "carousel" yaz.'
    : '';

  const prompt =
    mode === 'deep'
      ? `/video-factcheck ${videoId} --mode deep (DERİN MOD: 1. turda meta.json + içerik + videoradar.profile.md + varsa data/user-notes.json + contact_sheet.jpg paralel oku; 3 çekirdek rubrikten yalnızca ilgili 1-2 rubriği oku; en fazla 2-3 hedef kare incele; 2-4 paralel doğrulama yap; user-notes.json içindeki installed/rejected durumlarını ve kısa notları dikkate al; displayTitle, actionType, alreadyInstalled, agentNote (maks. 150 karakter) ve canonicalId alanlarını eksiksiz doldur; JSON ve MD raporunu paralel kaydet.${carouselHint}${canonHint})`
      : `/video-factcheck ${videoId} --mode fast (HIZLI MOD — hedef 45-60 sn: 1. turda meta.json + içerik + videoradar.profile.md + varsa data/user-notes.json + varsa contact_sheet.jpg paralel oku; 3 çekirdek rubrikten yalnızca ilgili 1 rubriği oku; en fazla 1-2 paralel canlı doğrulama yap; user-notes.json içindeki installed/rejected durumlarını ve kısa notları dikkate al; displayTitle, actionType, alreadyInstalled, agentNote (maks. 150 karakter) ve canonicalId alanlarını eksiksiz doldur; JSON ve MD raporunu paralel kaydet.${carouselHint}${canonHint})`;

  job.stage = 'analyzing';
  job.queuePosition = 0;
  job.analysisMode = mode;
  job.progress = Math.max(job.progress || 0, 64);
  job.analyzeStartedAt = new Date().toISOString();
  job.currentTool = 'agy';
  job.message =
    mode === 'deep'
      ? 'Derin canlı doğrulama başlatılıyor...'
      : 'Hızlı canlı doğrulama başlatılıyor...';
  job.exitCode = null;
  job.error = null;
  job.updatedAt = new Date().toISOString();
  pushLog(job, `Antigravity CLI başlatıldı (${mode === 'deep' ? 'Derin Mod' : 'Hızlı Mod'})`, 'agy');
  broadcast('job', job);

  const agyCmd = process.platform === 'win32' ? 'agy.exe' : 'agy';
  const agyArgs = [
    '-p',
    prompt,
    '--output-format',
    'stream-json',
    '--effort',
    effort,
    '--dangerously-skip-permissions',
    '--print-timeout',
    `${AGY_TIMEOUT_SECONDS}s`,
  ];

  const child = spawn(agyCmd, agyArgs, {
    cwd: ROOT_DIR,
    shell: false,
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let stdoutBuf = '';
  let stderrTail = '';
  let resultStatus = null;
  let resultError = null;
  let timedOut = false;

  const guardTimer = setTimeout(() => {
    timedOut = true;
    pushLog(job, `Zaman aşımı (${AGY_TIMEOUT_SECONDS} sn)`, 'timeout', 'error');
    try {
      child.kill('SIGTERM');
      setTimeout(() => {
        try {
          child.kill('SIGKILL');
        } catch {
          // ignore
        }
      }, 4000);
    } catch {
      // ignore
    }
  }, (AGY_TIMEOUT_SECONDS + 20) * 1000);

  child.stdout.on('data', (chunk) => {
    stdoutBuf += chunk.toString('utf8');
    const lines = stdoutBuf.split(/\r?\n/);
    stdoutBuf = lines.pop() ?? '';

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || !line.startsWith('{')) continue;

      try {
        const evt = JSON.parse(line);
        if (evt.event === 'init') {
          job.progress = Math.max(job.progress, 68);
          job.message = 'Ajan hazır; içerik ve rubrik inceleniyor...';
          job.updatedAt = new Date().toISOString();
          pushLog(job, 'Ajan oturumu hazır', 'init');
          broadcast('job', job);
        } else if (evt.event === 'step_update' && evt.step_update) {
          const su = evt.step_update;
          if (su.step_type === 'tool' && su.state === 'ACTIVE') {
            const desc = describeAgyToolStep(su.tool_name, su.tool_info?.parameters);
            job.currentTool = desc.tool;
            job.message = desc.label;
            job.progress = Math.min(95, Math.max(job.progress + 5, 72));
            job.updatedAt = new Date().toISOString();
            pushLog(job, desc.label, desc.tool);
            broadcast('job', job);
          } else if (su.step_type === 'tool' && su.state === 'DONE' && (su.tool_name === 'write_file' || su.tool_name === 'write_to_file')) {
            const dur = su.duration_seconds ? ` (${Number(su.duration_seconds).toFixed(1)} sn)` : '';
            job.progress = Math.max(job.progress, 96);
            job.updatedAt = new Date().toISOString();
            pushLog(job, `Rapor dosyası yazıldı${dur}`, 'write');
            broadcast('job', job);
          }
        } else if (evt.event === 'result' && evt.result) {
          resultStatus = evt.result.status || null;
          if (evt.result.error) resultError = String(evt.result.error);
          const dur = evt.result.duration_seconds ? Number(evt.result.duration_seconds).toFixed(1) : null;
          if (dur) job.analysisDurationSec = Number(dur);
          pushLog(
            job,
            `Antigravity tamamlandı: ${resultStatus || 'Bitti'}${dur ? ` (${dur} sn)` : ''}`,
            'result',
            resultStatus === 'SUCCESS' ? 'info' : 'error'
          );
          broadcast('job', job);
        }
      } catch {
        // ignore non-JSON line
      }
    }
  });

  child.stderr.on('data', (chunk) => {
    stderrTail = (stderrTail + chunk.toString('utf8')).slice(-2500);
  });

  child.on('error', (err) => {
    clearTimeout(guardTimer);
    job.stage = 'error';
    job.exitCode = -1;
    job.currentTool = null;
    job.error = `Antigravity CLI (agy.exe) başlatılamadı: ${err.message}`;
    job.message = job.error;
    job.updatedAt = new Date().toISOString();
    pushLog(job, job.error, 'error', 'error');
    broadcast('job', job);
    telegramBot.notifyJobFinished(job, null);
    scheduleJobCleanup(job.jobId);
    finishActiveAgyTask();
  });

  child.on('close', (code) => {
    clearTimeout(guardTimer);
    job.exitCode = code ?? -1;
    job.currentTool = null;
    job.updatedAt = new Date().toISOString();

    const reportPath = path.join(REPORTS_DIR, `${videoId}.json`);
    let parsedReport = safeReadJson(reportPath);

    if (parsedReport) {
      parsedReport = persistReportAnalysisNumber(reportPath, parsedReport, previousAnalysisNumber);
      job.stage = 'done';
      job.progress = 100;
      job.completedAt = new Date().toISOString();
      const totalSec = Math.max(1, Math.round((Date.now() - new Date(job.startedAt).getTime()) / 1000));
      job.totalDurationSec = totalSec;
      job.message = `Doğrulama raporu hazır (${totalSec} sn)!`;
      pushLog(job, `Rapor doğrulandı ve kaydedildi (toplam ${totalSec} sn).`, 'done');
      broadcast('job', job);
      broadcast('refresh', {
        reason: 'auto-analysis-complete',
        videoId,
        title: parsedReport.displayTitle || parsedReport.video?.title || videoId,
        credibilityScore: parsedReport.credibilityScore,
        usefulnessScore: parsedReport.usefulnessScore,
        totalDurationSec: totalSec,
        jobId: job.jobId,
      });
      telegramBot.notifyJobFinished(job, parsedReport);
    } else {
      const reasons = [];
      if (timedOut) reasons.push(`Zaman aşımı (${AGY_TIMEOUT_SECONDS} sn)`);
      if (code !== 0) reasons.push(`Çıkış kodu: ${code}`);
      if (resultStatus && resultStatus !== 'SUCCESS') reasons.push(`Durum: ${resultStatus}`);
      if (resultError) reasons.push(resultError);
      const stderrHint = stderrTail
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l && !l.startsWith('I') && !l.startsWith('W'))
        .slice(-2)
        .join(' | ');
      if (stderrHint) reasons.push(stderrHint.slice(0, 260));
      if (reasons.length === 0) reasons.push('Rapor JSON dosyası üretilmedi.');

      const rawDetails = reasons.join(' · ');
      job.stage = 'error';
      job.error = summarizeUserError(rawDetails, code);
      job.rawError = rawDetails;
      job.message = 'Doğrulama tamamlanamadı.';
      broadcast('job', job);
      broadcast('refresh', { reason: 'analysis-failed', videoId });
      telegramBot.notifyJobFinished(job, null);
    }

    scheduleJobCleanup(job.jobId);
    finishActiveAgyTask();
  });
}

function spawnFullAnalysisJob({
  input,
  videoId,
  sourceType = 'video',
  options = {},
  displayName = null,
  cleanupInputPath = null,
}) {
  const analysisMode = resolveAnalysisMode(options.analysisMode);
  const jobId = crypto.randomBytes(6).toString('hex');
  const scriptPath = path.join(ROOT_DIR, 'scripts', 'extract.mjs');
  const args = [scriptPath, input, '--video-id', videoId, '--type', sourceType];

  if (options.noSubs) args.push('--no-subs');
  if (options.noGpu) args.push('--no-gpu');
  if (options.language && /^[a-z]{2,8}$/i.test(options.language)) {
    args.push('--language', options.language);
  }

  const job = {
    jobId,
    type: 'pipeline',
    sourceType,
    analysisMode,
    videoId,
    source: displayName || input,
    stage: 'downloading',
    queuePosition: 0,
    progress: 6,
    message:
      sourceType === 'article'
        ? 'Makale / haber sayfası indiriliyor...'
        : sourceType === 'carousel'
          ? 'Kaydırmalı gönderi slaytları indiriliyor...'
          : 'Video hazırlanıyor...',
    currentTool: 'extract',
    startedAt: new Date().toISOString(),
    analyzeStartedAt: null,
    updatedAt: new Date().toISOString(),
    exitCode: null,
    error: null,
    logs: [],
  };
  pushLog(
    job,
    `Analiz hattı başlatıldı (${sourceType === 'article' ? 'Haber/Makale' : sourceType === 'carousel' ? 'Slayt' : 'Video'} · ${analysisMode === 'deep' ? 'Derin' : 'Hızlı'})`,
    'extract'
  );
  activeJobs.set(jobId, job);
  broadcast('job', job);

  const child = spawn(process.execPath, args, {
    cwd: ROOT_DIR,
    shell: false,
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let stdoutBuf = '';
  let stderrTail = '';

  child.stdout.on('data', (chunk) => {
    stdoutBuf += chunk.toString('utf8');
    const lines = stdoutBuf.split(/\r?\n/);
    stdoutBuf = lines.pop() ?? '';
    for (const line of lines) {
      if (line.startsWith('[VIDEORADAR_STATUS] ')) {
        try {
          const payload = JSON.parse(line.slice('[VIDEORADAR_STATUS] '.length));
          const rawStage = payload.stage || job.stage;
          const mappedStage = rawStage === 'ready' ? 'keyframes' : rawStage;
          const mappedPct =
            rawStage === 'ready'
              ? 62
              : Math.min(60, Math.max(job.progress, Math.round(6 + (Number(payload.progress) || 0) * 0.56)));

          Object.assign(job, {
            stage: mappedStage,
            progress: mappedPct,
            message: rawStage === 'ready' ? 'Ön işleme bitti; canlı doğrulamaya geçiliyor...' : payload.message || job.message,
            updatedAt: new Date().toISOString(),
            engine: payload.engine || job.engine,
            frameCount: payload.frameCount ?? job.frameCount,
          });
          if (payload.message && !payload.message.includes('(%')) {
            pushLog(job, payload.message, mappedStage);
          }
          broadcast('job', job);
        } catch {
          // ignore
        }
      }
    }
  });

  child.stderr.on('data', (chunk) => {
    stderrTail = (stderrTail + chunk.toString('utf8')).slice(-2000);
  });

  child.on('close', (code) => {
    if (cleanupInputPath) {
      fs.rmSync(cleanupInputPath, { force: true });
    }
    job.updatedAt = new Date().toISOString();
    if (code === 0) {
      // Sync detected sourceType in case Instagram video fell back to carousel!
      const freshMeta = safeReadJson(path.join(INBOX_DIR, videoId, 'meta.json'));
      if (freshMeta?.sourceType) {
        job.sourceType = normalizeSourceType(freshMeta, null);
      }
      job.stage = 'queued_analysis';
      job.progress = 62;
      pushLog(job, 'Ön işleme tamamlandı; canlı doğrulama sırasına alındı.', 'queue');
      broadcast('job', job);
      broadcast('refresh', { reason: 'extract-finished', videoId });
      enqueueAgyTask({ kind: 'analyze', job, videoId, analysisMode });
    } else {
      job.stage = 'error';
      job.exitCode = code ?? -1;
      job.currentTool = null;
      const cleanRaw = stderrTail.replace(/^\[HATA\]\s*/m, '').trim();
      job.error = summarizeUserError(cleanRaw, code);
      job.rawError = cleanRaw || `Ön işleme çıkış kodu: ${code}`;
      job.message = 'Ön işleme tamamlanamadı.';
      broadcast('job', job);
      broadcast('refresh', { reason: 'extract-failed', videoId });
      telegramBot.notifyJobFinished(job, null);
      scheduleJobCleanup(jobId);
    }
  });

  child.on('error', (err) => {
    if (cleanupInputPath) fs.rmSync(cleanupInputPath, { force: true });
    job.stage = 'error';
    job.exitCode = -1;
    job.error = err.message;
    job.message = err.message;
    job.updatedAt = new Date().toISOString();
    pushLog(job, err.message, 'error', 'error');
    broadcast('job', job);
    telegramBot.notifyJobFinished(job, null);
    scheduleJobCleanup(jobId);
  });

  return job;
}

function enqueueStandaloneAgyJob(videoId, analysisMode = DEFAULT_ANALYSIS_MODE) {
  const meta = safeReadJson(path.join(INBOX_DIR, videoId, 'meta.json'));
  const sourceType = normalizeSourceType(meta, null);
  const jobId = `agy_${videoId}_${Date.now()}`;
  const job = {
    jobId,
    type: 'analyze',
    sourceType,
    analysisMode: resolveAnalysisMode(analysisMode),
    videoId,
    source: meta?.title || videoId,
    stage: 'queued_analysis',
    queuePosition: agyQueue.length + (activeAgyTask ? 1 : 0),
    progress: 62,
    message: 'Canlı doğrulama sıraya alındı...',
    currentTool: 'queue',
    startedAt: new Date().toISOString(),
    analyzeStartedAt: null,
    updatedAt: new Date().toISOString(),
    exitCode: null,
    error: null,
    logs: [],
  };
  pushLog(job, `Doğrulama kuyruğuna eklendi (${job.analysisMode === 'deep' ? 'Derin' : 'Hızlı'})`, 'queue');
  activeJobs.set(jobId, job);
  broadcast('job', job);
  enqueueAgyTask({ kind: 'analyze', job, videoId, analysisMode: job.analysisMode });
  return job;
}

function buildUrlVideoId(url, sourceType) {
  if (sourceType === 'article') return buildArticleId(url);
  const shortHash = crypto.createHash('sha1').update(`${url}:${Date.now()}`).digest('hex').slice(0, 8);
  let prefix = 'vid';
  if (/youtu\.?be/i.test(url)) prefix = 'yt';
  else if (/instagram\.com/i.test(url)) prefix = 'ig';
  else if (/tiktok\.com/i.test(url)) prefix = 'tt';
  else if (/(?:twitter\.com|x\.com)/i.test(url)) prefix = 'x';
  return sanitizeId(`${prefix}_${shortHash}`);
}

function submitUrlsToQueue(
  rawUrls,
  { force = false, options = {}, checkCapacity = null, onAccepted = null } = {}
) {
  const cleanedUrls = (Array.isArray(rawUrls) ? rawUrls : []).map((s) => String(s || '').trim()).filter(Boolean);
  const validUrls = [];
  const invalidUrls = [];
  const blockedUrls = [];

  for (const u of cleanedUrls) {
    if (!isUrl(u)) {
      invalidUrls.push(u);
      continue;
    }
    try {
      validatePublicHttpUrlSync(u);
      validUrls.push(u);
    } catch (err) {
      invalidUrls.push(u);
      if (err instanceof UrlSafetyError && err.code === 'BLOCKED_HOST') {
        blockedUrls.push({ url: u, error: err.message });
      }
    }
  }

  const startedJobs = [];
  const duplicates = [];
  const toSpawn = [];
  const seenInBatch = new Set();

  for (const url of validUrls) {
    const norm = normalizeUrlForDedup(url);
    if (seenInBatch.has(norm)) continue;
    seenInBatch.add(norm);

    if (!force) {
      const existing = findExistingEntryByUrl(url);
      if (existing) {
        duplicates.push({
          url,
          videoId: existing.videoId,
          displayTitle: existing.displayTitle,
          credibilityScore: existing.credibilityScore,
          usefulnessScore: existing.usefulnessScore,
          usefulnessReason: existing.usefulnessReason || '',
          executiveSummary: existing.executiveSummary || '',
        });
        continue;
      }
    }

    const sourceType = detectSourceType(url);
    const videoId = buildUrlVideoId(url, sourceType);
    toSpawn.push({ url, sourceType, videoId });
  }

  if (toSpawn.length > 0 && typeof checkCapacity === 'function') {
    const capacity = checkCapacity(toSpawn.length);
    if (!capacity.allowed) {
      return {
        jobs: [],
        duplicates,
        invalidUrls,
        blockedUrls,
        validUrls,
        quotaError: capacity,
      };
    }
  }

  if (toSpawn.length > 0 && typeof onAccepted === 'function') {
    onAccepted(toSpawn.length);
  }

  for (const item of toSpawn) {
    const job = spawnFullAnalysisJob({
      input: item.url,
      videoId: item.videoId,
      sourceType: item.sourceType,
      options,
    });
    startedJobs.push(job);
  }

  return { jobs: startedJobs, duplicates, invalidUrls, blockedUrls, validUrls, quotaError: null };
}

function resolveImageExt(filePath = '', fileName = '', mimeType = '') {
  const fromName = path.extname(String(fileName || '')).toLowerCase();
  if (ALLOWED_IMAGE_EXTS.has(fromName)) return fromName;
  const fromPath = path.extname(String(filePath || '')).toLowerCase();
  if (ALLOWED_IMAGE_EXTS.has(fromPath)) return fromPath;
  const mime = String(mimeType || '').toLowerCase();
  if (mime.includes('png')) return '.png';
  if (mime.includes('webp')) return '.webp';
  if (mime.includes('gif')) return '.gif';
  return '.jpg';
}

function resolveVideoExt(filePath = '', fileName = '', mimeType = '') {
  const fromName = path.extname(String(fileName || '')).toLowerCase();
  if (ALLOWED_VIDEO_EXTS.has(fromName)) return fromName;
  const fromPath = path.extname(String(filePath || '')).toLowerCase();
  if (ALLOWED_VIDEO_EXTS.has(fromPath)) return fromPath;
  const mime = String(mimeType || '').toLowerCase();
  if (mime.includes('webm')) return '.webm';
  if (mime.includes('quicktime')) return '.mov';
  if (mime.includes('matroska')) return '.mkv';
  return '.mp4';
}

async function submitTelegramPhotosToQueue({ photos = [], caption = '', mediaGroupId = null }) {
  const startedAt = Date.now();
  const validPhotos = (Array.isArray(photos) ? photos : []).filter((p) => Buffer.isBuffer(p?.buffer) && p.buffer.length > 0);
  if (validPhotos.length === 0) {
    throw new Error('Analiz edilecek geçerli görsel bulunamadı.');
  }

  const shortHash = crypto
    .createHash('sha1')
    .update(`${mediaGroupId || 'single'}:${Date.now()}:${validPhotos.length}:${validPhotos[0].buffer.length}`)
    .digest('hex')
    .slice(0, 8);
  const videoId = sanitizeId(validPhotos.length > 1 ? `tg_album_${shortHash}` : `tg_img_${shortHash}`);
  const itemDir = path.join(INBOX_DIR, videoId);
  const framesDir = path.join(itemDir, 'frames');
  const tmpDir = path.join(itemDir, '_tg_tmp');
  fs.mkdirSync(tmpDir, { recursive: true });

  try {
    const localMediaFiles = [];
    for (let i = 0; i < validPhotos.length; i++) {
      const p = validPhotos[i];
      const ext = resolveImageExt(p.filePath, p.fileName, p.mimeType);
      const rawPath = path.join(tmpDir, `tg_raw_${String(i + 1).padStart(2, '0')}${ext}`);
      fs.writeFileSync(rawPath, p.buffer);
      localMediaFiles.push({ kind: 'image', filePath: rawPath });
    }

    const { savedFrames } = await organizeSlidesToFrames(localMediaFiles, framesDir);
    if (savedFrames.length === 0) {
      throw new Error('Görseller slayt klasörüne dönüştürülemedi.');
    }

    for (const frame of savedFrames) {
      frame.source = 'telegram-photo';
      frame.timestampLabel = savedFrames.length > 1 ? `Slayt ${frame.index}` : 'Görsel 1';
    }

    let contactSheet = null;
    if (savedFrames.length >= 2) {
      try {
        contactSheet = await buildContactSheet({
          frames: savedFrames,
          videoDir: itemDir,
          tileW: 480,
          tileH: 480,
          cols: Math.min(4, Math.max(2, savedFrames.length)),
        });
      } catch {
        contactSheet = savedFrames[0].file;
      }
    } else if (savedFrames[0]?.absPath && fs.existsSync(savedFrames[0].absPath)) {
      const singleSheetPath = path.join(itemDir, 'contact_sheet.jpg');
      try {
        fs.copyFileSync(savedFrames[0].absPath, singleSheetPath);
        contactSheet = 'contact_sheet.jpg';
      } catch {
        contactSheet = savedFrames[0].file;
      }
    }

    const cleanCaption = String(caption || '').trim();
    let contentPath = null;
    if (cleanCaption) {
      contentPath = path.join(itemDir, 'content.txt');
      fs.writeFileSync(contentPath, `${cleanCaption}\n`, 'utf8');
    }

    const derivedTitle =
      (cleanCaption ? cleanCaption.split(/\r?\n/)[0].slice(0, 90).trim() : '') ||
      (savedFrames.length > 1
        ? `Telegram Görsel Albümü (${savedFrames.length} slayt)`
        : 'Telegram Ekran Görüntüsü');
    const links = collectLinks(cleanCaption, []);
    const totalDurationMs = Date.now() - startedAt;

    const meta = {
      schemaVersion: 2,
      videoId,
      sourceType: 'carousel',
      sourceInput: mediaGroupId ? `telegram:album:${mediaGroupId}` : 'telegram:photo',
      originalUrl: null,
      platform: 'Telegram',
      title: derivedTitle,
      channel: 'Telegram',
      description: cleanCaption.slice(0, 500),
      durationSec: null,
      links,
      carousel: {
        slideCount: savedFrames.length,
        videoSlideCount: 0,
        extractor: 'telegram-photo',
      },
      files: {
        content: contentPath ? 'content.txt' : null,
        transcript: null,
        contactSheet,
        framesDir: 'frames',
      },
      transcription: {
        engine: 'skipped-image-carousel',
        label: 'Atlandı (Görsel Slayt)',
        provider: 'none',
        model: null,
        device: 'none',
        language: null,
        translated: false,
        durationMs: 0,
        segmentCount: 0,
        charCount: cleanCaption.length,
        fallbackReason: 'Telegram görsel / ekran görüntüsü (Whisper atlandı)',
      },
      keyframes: {
        count: savedFrames.length,
        strategy: 'telegram-carousel',
        contactSheet,
        frames: savedFrames.map(({ absPath, ...rest }) => rest),
      },
      processing: {
        startedAt: new Date(startedAt).toISOString(),
        completedAt: new Date().toISOString(),
        totalDurationMs,
        stagesMs: { acquire: totalDurationMs, transcribe: 0 },
      },
    };

    writeFileSafe(path.join(itemDir, 'meta.json'), `${JSON.stringify(meta, null, 2)}\n`);
    writeFileSafe(
      path.join(itemDir, 'status.json'),
      `${JSON.stringify(
        {
          videoId,
          source: derivedTitle,
          stage: 'ready',
          progress: 100,
          message: `Telegram görsel paketi hazır (${savedFrames.length} görsel)!`,
          startedAt: meta.processing.startedAt,
          updatedAt: meta.processing.completedAt,
          frameCount: savedFrames.length,
          engine: 'skipped-image-carousel',
        },
        null,
        2
      )}\n`
    );

    broadcast('refresh', { reason: 'telegram-photo-ingested', videoId });
    const job = enqueueStandaloneAgyJob(videoId, DEFAULT_ANALYSIS_MODE);
    return { videoId, job };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

function submitTelegramVideoToQueue({
  buffer,
  filePath = '',
  fileName = null,
  mimeType = 'video/mp4',
  caption = '',
}) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new Error('Boş video dosyası alındı.');
  }
  const ext = resolveVideoExt(filePath, fileName, mimeType);
  const shortHash = crypto
    .createHash('sha1')
    .update(`${fileName || filePath || 'tg_vid'}:${Date.now()}:${buffer.length}`)
    .digest('hex')
    .slice(0, 8);
  const videoId = sanitizeId(`tg_vid_${shortHash}`);
  const tempFile = path.join(UPLOADS_DIR, `${videoId}${ext}`);
  fs.writeFileSync(tempFile, buffer);

  const cleanCaption = String(caption || '').trim();
  const displayName =
    (cleanCaption ? cleanCaption.split(/\r?\n/)[0].slice(0, 80).trim() : '') ||
    fileName ||
    'Telegram Video';

  const job = spawnFullAnalysisJob({
    input: tempFile,
    videoId,
    sourceType: 'video',
    displayName,
    cleanupInputPath: tempFile,
    options: {
      analysisMode: DEFAULT_ANALYSIS_MODE,
      noSubs: false,
      noGpu: false,
    },
  });

  return { videoId, job };
}

const BOOKMARKLET_BASE = `http://localhost:${PORT}`;
const BOOKMARKLET_CODE = `javascript:window.open('${BOOKMARKLET_BASE}/quick-add?url='+encodeURIComponent(location.href),'videoradar_add','width=420,height=240')`;

const telegramBot = new TelegramBotController({
  panelBaseUrl: BOOKMARKLET_BASE,
  onSubmitUrls: (urls) =>
    submitUrlsToQueue(urls, {
      force: false,
      options: { analysisMode: DEFAULT_ANALYSIS_MODE, noSubs: false, noGpu: false },
    }),
  onSubmitPhotos: (payload) => submitTelegramPhotosToQueue(payload),
  onSubmitVideo: (payload) => submitTelegramVideoToQueue(payload),
  onAskLibrary: (question, opts = {}) =>
    askLibraryChat({
      messages: [{ role: 'user', content: String(question || '').trim().slice(0, 2000) }],
      selectedCanonicalIds: [],
      excludeInstalled: opts.excludeInstalled !== false,
      excludeSaved: false,
      reportsDir: REPORTS_DIR,
      userNotes: readUserNotes(),
      profilePath: PROFILE_PATH,
      rootDir: ROOT_DIR,
    }),
  onGetStatus: () => {
    const runningCount = Array.from(activeJobs.values()).filter(
      (j) => !['done', 'error', 'queued_analysis'].includes(j.stage)
    ).length;
    const queuedCount = agyQueue.length;
    const { entries } = buildOverviewData();
    const recentReports = entries.filter((e) => e.hasReport).slice(0, 3);
    return { runningCount, queuedCount, recentReports };
  },
});

function buildIntegrationsPayload() {
  const secrets = readSecrets(DATA_ROOT_DIR);
  const cookieSettings = getCookieSettings(DATA_ROOT_DIR, config);
  const hasToken = Boolean(secrets.telegram.botToken);
  return {
    telegram: {
      enabled: Boolean(secrets.telegram.enabled),
      hasToken,
      maskedToken: hasToken ? maskBotToken(secrets.telegram.botToken) : '',
      allowedChatId: secrets.telegram.allowedChatId || '',
      status: telegramBot.getStatus(),
    },
    cookies: {
      mode: cookieSettings.mode,
      browser: cookieSettings.browser,
      hasCookiesFile: cookieSettings.hasCookiesFile,
      cookiesFileSize: cookieSettings.cookiesFileSize,
      cookiesUpdatedAt: cookieSettings.cookiesUpdatedAt,
    },
    bookmarkletCode: BOOKMARKLET_CODE,
  };
}

function escapeHtmlServer(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderQuickAddHtml(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  let validUrl = null;
  let invalidReason = null;

  if (!trimmed) {
    invalidReason = 'Bağlantı (url) parametresi eksik.';
  } else {
    try {
      const parsed = new URL(trimmed);
      if ((parsed.protocol === 'http:' || parsed.protocol === 'https:') && parsed.hostname) {
        validUrl = parsed.href;
      } else {
        invalidReason = 'Yalnızca http:// veya https:// bağlantıları eklenebilir.';
      }
    } catch {
      invalidReason = 'Geçersiz bağlantı biçimi. Yalnızca http:// veya https:// adresleri desteklenir.';
    }
  }

  const safeTargetJson = JSON.stringify(validUrl || '');
  const safeInvalidJson = JSON.stringify(invalidReason || '');

  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>VideoRadar — Hızlı Ekle</title>
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none'%3E%3Crect width='24' height='24' rx='5' fill='%23111622'/%3E%3Ccircle cx='12' cy='12' r='8.5' stroke='%23F4F7FB' stroke-width='1.5' opacity='0.35'/%3E%3Ccircle cx='12' cy='12' r='4.5' stroke='%23F4F7FB' stroke-width='1.5' opacity='0.65'/%3E%3Cline x1='12' y1='12' x2='18.2' y2='5.8' stroke='%23F5A623' stroke-width='2' stroke-linecap='round'/%3E%3Ccircle cx='12' cy='12' r='2' fill='%23F5A623'/%3E%3C/svg%3E" />
  <style>
    :root {
      color-scheme: dark;
      --bg: #111622;
      --surface: #1c2538;
      --border: #33415c;
      --text: #f4f7fb;
      --muted: #94a3b8;
      --accent: #f5a623;
      --ok: #34d399;
      --bad: #f87171;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 18px;
      background: var(--bg);
      color: var(--text);
      font-family: "Segoe UI", system-ui, sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
    }
    .card {
      width: 100%;
      max-width: 384px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 18px;
      box-shadow: 0 10px 28px rgba(0,0,0,0.4);
    }
    .head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 10px;
      font-size: 13px;
      color: var(--muted);
    }
    .brand { font-weight: 700; color: var(--accent); letter-spacing: -0.01em; }
    .status {
      margin: 0 0 6px;
      font-size: 17px;
      font-weight: 700;
      line-height: 1.3;
    }
    .status.is-ok { color: var(--ok); }
    .status.is-warn { color: var(--accent); }
    .status.is-err { color: var(--bad); }
    .detail {
      margin: 0 0 12px;
      font-size: 13px;
      color: var(--muted);
      word-break: break-word;
      line-height: 1.45;
    }
    .actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 7px 13px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 600;
      text-decoration: none;
      cursor: pointer;
      border: 1px solid var(--border);
      background: #243047;
      color: var(--text);
    }
    .btn-primary {
      background: var(--accent);
      border-color: var(--accent);
      color: #111622;
    }
  </style>
</head>
<body>
  <main class="card" id="qa-card">
    <div class="head">
      <span class="brand">VideoRadar</span>
      <span id="qa-meta">Hızlı Ekle</span>
    </div>
    <h1 class="status" id="qa-status">Bağlantı gönderiliyor...</h1>
    <p class="detail" id="qa-detail">${escapeHtmlServer(validUrl || invalidReason || '')}</p>
    <div class="actions" id="qa-actions"></div>
  </main>
  <script>
    (async function () {
      const targetUrl = ${safeTargetJson};
      const invalidReason = ${safeInvalidJson};
      const statusEl = document.getElementById('qa-status');
      const detailEl = document.getElementById('qa-detail');
      const actionsEl = document.getElementById('qa-actions');
      const cardEl = document.getElementById('qa-card');
      let closeTimer = null;

      function scheduleClose(ms) {
        if (closeTimer) clearTimeout(closeTimer);
        closeTimer = setTimeout(() => { try { window.close(); } catch {} }, ms);
      }

      function addCloseBtn() {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn';
        btn.textContent = 'Kapat';
        btn.addEventListener('click', () => window.close());
        actionsEl.appendChild(btn);
      }

      if (invalidReason || !targetUrl) {
        statusEl.textContent = 'Geçersiz bağlantı';
        statusEl.className = 'status is-err';
        detailEl.textContent = invalidReason || 'Geçerli bir http:// veya https:// bağlantısı sağlanmadı.';
        addCloseBtn();
        return;
      }

      try {
        const res = await fetch('/api/extract/batch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ urls: [targetUrl], force: false, analysisMode: '${DEFAULT_ANALYSIS_MODE}' }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Bağlantı kuyruğa eklenemedi.');
        }

        if (Array.isArray(data.duplicates) && data.duplicates.length > 0) {
          const dup = data.duplicates[0];
          statusEl.textContent = 'Bu bağlantı zaten arşivde';
          statusEl.className = 'status is-warn';
          detailEl.textContent = (dup.displayTitle || dup.videoId) + ' (Gerçeklik ' + (dup.credibilityScore ?? '—') + '/10 · Fayda ' + (dup.usefulnessScore ?? '—') + '/10)';

          const link = document.createElement('a');
          link.className = 'btn btn-primary';
          link.href = '/?report=' + encodeURIComponent(dup.videoId);
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          link.id = 'qa-open-report';
          link.textContent = 'Raporu Aç';
          actionsEl.appendChild(link);
          addCloseBtn();

          cardEl.addEventListener('mouseenter', () => { if (closeTimer) clearTimeout(closeTimer); });
          scheduleClose(1500);
          return;
        }

        if (Array.isArray(data.jobs) && data.jobs.length > 0) {
          statusEl.textContent = 'Kuyruğa eklendi';
          statusEl.className = 'status is-ok';
          detailEl.textContent = targetUrl + ' — 1.5 sn içinde kapanıyor...';
          addCloseBtn();
          scheduleClose(1500);
          return;
        }

        throw new Error('İşlem başlatılamadı.');
      } catch (err) {
        statusEl.textContent = 'Eklenemedi';
        statusEl.className = 'status is-err';
        detailEl.textContent = err.message || 'Beklenmeyen bir hata oluştu.';
        addCloseBtn();
      }
    })();
  </script>
</body>
</html>`;
}

// Watch reports directory so CLI-generated reports auto-refresh UI
let reportWatchDebounce = null;
try {
  fs.watch(REPORTS_DIR, { persistent: false }, (_eventType, filename) => {
    if (!filename || !filename.endsWith('.json')) return;
    clearTimeout(reportWatchDebounce);
    reportWatchDebounce = setTimeout(() => {
      broadcast('refresh', {
        reason: 'report-updated',
        videoId: filename.slice(0, -5),
      });
    }, 350);
  });
} catch {
  // Ignore watch failures
}

function serveStaticFile(reqPath, res) {
  const rel = reqPath === '/' ? 'index.html' : reqPath.replace(/^\/+/, '');
  const resolved = path.resolve(PUBLIC_DIR, rel);
  if (!resolved.startsWith(PUBLIC_DIR + path.sep) && resolved !== path.join(PUBLIC_DIR, 'index.html')) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  if (!fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
    res.writeHead(404);
    res.end('Not Found');
    return;
  }
  const ext = path.extname(resolved).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=60',
  });
  fs.createReadStream(resolved).pipe(res);
}

function serveMediaFile(videoId, subPath, res) {
  if (!SAFE_ID_RE.test(videoId)) {
    res.writeHead(400);
    res.end('Invalid videoId');
    return;
  }
  const videoBase = path.resolve(INBOX_DIR, videoId);
  const target = path.resolve(videoBase, subPath);
  if (!target.startsWith(videoBase + path.sep)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  if (!fs.existsSync(target) || fs.statSync(target).isDirectory()) {
    res.writeHead(404);
    res.end('Not Found');
    return;
  }
  const ext = path.extname(target).toLowerCase();
  if (!ALLOWED_IMAGE_EXTS.has(ext)) {
    res.writeHead(403);
    res.end('Unsupported media type');
    return;
  }
  res.writeHead(200, {
    'Content-Type': MIME_TYPES[ext] || 'image/jpeg',
    'Cache-Control': 'public, max-age=300',
  });
  fs.createReadStream(target).pipe(res);
}

let ytDlpUpdateInFlight = false;

const server = http.createServer(async (req, res) => {
  try {
    const parsedUrl = new URL(req.url || '/', `http://${HOST}:${PORT}`);
    const pathname = decodeURIComponent(parsedUrl.pathname);

    // SSE stream
    if (req.method === 'GET' && pathname === '/api/events') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      });
      res.write(`event: connected\ndata: ${JSON.stringify({ ok: true, time: Date.now() })}\n\n`);
      sseClients.add(res);
      const keepAlive = setInterval(() => {
        try {
          res.write(': ping\n\n');
        } catch {
          clearInterval(keepAlive);
          sseClients.delete(res);
        }
      }, 20000);
      req.on('close', () => {
        clearInterval(keepAlive);
        sseClients.delete(res);
      });
      return;
    }

    // Overview API (Unified entries + channels + active jobs + userNotes)
    if (req.method === 'GET' && pathname === '/api/overview') {
      const { entries, channels } = buildOverviewData();
      return sendJson(res, 200, {
        entries,
        channels,
        userNotes: readUserNotes(),
        activeJobs: Array.from(activeJobs.values()),
        queueStats: {
          running: Boolean(activeAgyTask),
          queuedCount: agyQueue.length,
        },
        asrConfig: {
          provider: config.asr.provider,
          model: config.asr.model,
          useGpu: config.asr.useGpu,
        },
        demoMode: getDemoModeState(),
      });
    }

    // Persistent Library Chat Sessions CRUD (stored atomically in data/library-chats.json)
    if (req.method === 'GET' && pathname === '/api/library/chats') {
      const store = readLibraryChatStore();
      if (store.sessions.length === 0) {
        if (DEMO_MODE) {
          const fresh = createEmptyChatSession('all');
          return sendJson(res, 200, {
            activeSessionId: fresh.id,
            sessions: [fresh],
          });
        }
        const { store: createdStore } = await mutateLibraryChatStore((s) => {
          if (s.sessions.length === 0) {
            const fresh = createEmptyChatSession('all');
            s.sessions.unshift(fresh);
            s.activeSessionId = fresh.id;
          }
        });
        return sendJson(res, 200, createdStore);
      }
      return sendJson(res, 200, store);
    }

    if (req.method === 'POST' && pathname === '/api/library/chats') {
      if (DEMO_MODE) {
        return sendDemoForbidden(res, 'Demo modunda yeni kalıcı sohbet oturumu oluşturulamaz.');
      }
      const body = await readJsonBody(req, 1024 * 16).catch(() => ({}));
      const scope = normalizeChatScope(body.scope);
      const { store, session } = await mutateLibraryChatStore((s) => {
        const fresh = createEmptyChatSession(scope);
        s.sessions.unshift(fresh);
        s.activeSessionId = fresh.id;
        return { session: fresh };
      });
      return sendJson(res, 201, {
        session,
        activeSessionId: store.activeSessionId,
        sessions: store.sessions,
      });
    }

    if ((req.method === 'PATCH' || req.method === 'DELETE') && pathname.startsWith('/api/library/chats/')) {
      if (DEMO_MODE) {
        return sendDemoForbidden(res, 'Demo modunda sohbet geçmişi değiştirilemez veya silinemez.');
      }
      const sessionId = decodeURIComponent(pathname.slice('/api/library/chats/'.length)).trim();
      if (!SAFE_ID_RE.test(sessionId) || FORBIDDEN_OBJECT_KEYS.has(sessionId)) {
        return sendJson(res, 400, { error: 'Geçersiz sohbet oturumu kimliği.' });
      }

      if (req.method === 'DELETE') {
        const { store, deleted } = await mutateLibraryChatStore((s) => {
          const idx = s.sessions.findIndex((item) => item.id === sessionId);
          if (idx === -1) return { deleted: false };
          s.sessions.splice(idx, 1);
          if (s.sessions.length === 0) {
            const fresh = createEmptyChatSession('all');
            s.sessions.push(fresh);
            s.activeSessionId = fresh.id;
          } else if (s.activeSessionId === sessionId) {
            s.activeSessionId = s.sessions[0].id;
          }
          return { deleted: true };
        });
        if (!deleted) return sendJson(res, 404, { error: 'Sohbet oturumu bulunamadı.' });
        return sendJson(res, 200, {
          ok: true,
          activeSessionId: store.activeSessionId,
          sessions: store.sessions,
        });
      }

      const body = await readJsonBody(req, 1024 * 16).catch(() => ({}));
      const { store, session, found } = await mutateLibraryChatStore((s) => {
        const target = s.sessions.find((item) => item.id === sessionId);
        if (!target) return { found: false };
        if (body.activate === true) {
          s.activeSessionId = target.id;
        }
        if (typeof body.scope === 'string' && ALLOWED_CHAT_SCOPES.has(body.scope)) {
          target.scope = body.scope;
          target.updatedAt = new Date().toISOString();
        }
        if (typeof body.title === 'string' && body.title.trim()) {
          target.title = body.title.replace(/\s+/g, ' ').trim().slice(0, 80);
          target.updatedAt = new Date().toISOString();
        }
        if (body.clearMessages === true) {
          target.messages = [];
          target.title = DEFAULT_CHAT_TITLE;
          target.updatedAt = new Date().toISOString();
        }
        return { found: true, session: target };
      });
      if (!found) return sendJson(res, 404, { error: 'Sohbet oturumu bulunamadı.' });
      return sendJson(res, 200, {
        session,
        activeSessionId: store.activeSessionId,
        sessions: store.sessions,
      });
    }

    // Library AI Chat (Multi-turn persistent Q&A over local archive + profile)
    if (req.method === 'POST' && pathname === '/api/library/chat') {
      const body = await readJsonBody(req, 1024 * 128);
      const requestedSessionId =
        typeof body.sessionId === 'string' && SAFE_ID_RE.test(body.sessionId.trim())
          ? body.sessionId.trim()
          : null;

      const rawMessages = Array.isArray(body.messages) ? body.messages : [];
      const cleanMessages = rawMessages
        .filter((m) => m && typeof m === 'object' && (m.role === 'user' || m.role === 'assistant'))
        .map((m) => ({
          role: m.role,
          content: String(m.content || '').trim().slice(0, 2000),
        }))
        .filter((m) => m.content.length > 0)
        .slice(-10);

      if (cleanMessages.length === 0 || cleanMessages[cleanMessages.length - 1].role !== 'user') {
        return sendJson(res, 400, { error: 'Lütfen sohbet için geçerli bir soru gönderin.' });
      }

      const selectedCanonicalIds = Array.isArray(body.selectedCanonicalIds)
        ? body.selectedCanonicalIds
            .map((id) => String(id || '').trim())
            .filter((id) => isValidCanonicalId(id))
            .slice(0, 6)
        : [];
      const activeFilterCanonicalIds = Array.isArray(body.activeFilterCanonicalIds)
        ? body.activeFilterCanonicalIds
            .map((id) => String(id || '').trim())
            .filter((id) => isValidCanonicalId(id))
            .slice(0, 200)
        : [];
      const focusedCanonicalId =
        typeof body.focusedCanonicalId === 'string' && isValidCanonicalId(body.focusedCanonicalId.trim())
          ? body.focusedCanonicalId.trim()
          : null;
      const focusedToolName =
        typeof body.focusedToolName === 'string' ? body.focusedToolName.trim().slice(0, 120) : null;

      const excludeInstalled = body.excludeInstalled === true;
      const excludeSaved = body.excludeSaved === true;
      const scope = normalizeChatScope(body.scope, { excludeInstalled });

      // Ensure session history is combined if client sent fewer messages than stored session
      const preStore = readLibraryChatStore();
      const existingSession = requestedSessionId
        ? preStore.sessions.find((s) => s.id === requestedSessionId)
        : null;
      const latestUserText = cleanMessages[cleanMessages.length - 1].content;
      const effectiveHistory =
        existingSession && existingSession.messages.length > 0 && cleanMessages.length === 1
          ? [
              ...existingSession.messages.slice(-9).map((m) => ({ role: m.role, content: m.content })),
              { role: 'user', content: latestUserText },
            ]
          : cleanMessages;

      if (DEMO_MODE) {
        const capacity = checkDemoScanCapacity(1);
        if (!capacity.allowed) {
          return sendDemoQuotaError(res, capacity);
        }
        consumeDemoScanQuota(1);
        demoInFlightChats++;
      }

      const abortController = new AbortController();
      const onResClose = () => {
        if (!res.writableEnded) {
          abortController.abort();
        }
      };
      res.on('close', onResClose);

      try {
        const answer = await askLibraryChat({
          messages: effectiveHistory.slice(-10),
          scope,
          activeFilterCanonicalIds,
          focusedCanonicalId,
          selectedCanonicalIds,
          excludeInstalled,
          excludeSaved,
          reportsDir: REPORTS_DIR,
          userNotes: readUserNotes(),
          profilePath: PROFILE_PATH,
          rootDir: ROOT_DIR,
          abortSignal: abortController.signal,
        });

        const now = new Date().toISOString();
        const userMsgRecord = {
          id: `msg-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
          role: 'user',
          content: latestUserText,
          createdAt: now,
          ...(focusedCanonicalId
            ? {
                focusedTool: {
                  canonicalId: focusedCanonicalId,
                  name: focusedToolName || focusedCanonicalId,
                },
              }
            : {}),
        };
        const assistantMsgRecord = {
          id: `msg-${Date.now() + 1}-${crypto.randomBytes(3).toString('hex')}`,
          role: 'assistant',
          content: String(answer.reply || ''),
          createdAt: new Date().toISOString(),
          referencedItems: Array.isArray(answer.referencedItems) ? answer.referencedItems : [],
          scannedCount: Number(answer.scannedCount) || 0,
          scannedTools: Array.isArray(answer.scannedTools) ? answer.scannedTools : [],
          scope: answer.scope || scope,
        };

        if (DEMO_MODE) {
          const baseSession = existingSession
            ? { ...existingSession, messages: [...existingSession.messages] }
            : createEmptyChatSession(scope);
          baseSession.scope = answer.scope || scope;
          if (!baseSession.messages.length || baseSession.title === DEFAULT_CHAT_TITLE) {
            baseSession.title = deriveChatTitleFromQuestion(latestUserText);
          }
          baseSession.messages.push(userMsgRecord, assistantMsgRecord);
          if (baseSession.messages.length > MAX_MESSAGES_PER_SESSION) {
            baseSession.messages = baseSession.messages.slice(-MAX_MESSAGES_PER_SESSION);
          }
          baseSession.updatedAt = assistantMsgRecord.createdAt;
          const transientSessions = existingSession
            ? preStore.sessions.map((item) => (item.id === baseSession.id ? baseSession : item))
            : [baseSession, ...preStore.sessions];
          return sendJson(res, 200, {
            ...answer,
            sessionId: baseSession.id,
            session: baseSession,
            sessions: transientSessions,
            activeSessionId: baseSession.id,
            demoMode: getDemoModeState(),
          });
        }

        const { store: updatedStore, session: persistedSession } = await mutateLibraryChatStore((s) => {
          let target = requestedSessionId
            ? s.sessions.find((item) => item.id === requestedSessionId)
            : s.sessions.find((item) => item.id === s.activeSessionId);
          if (!target) {
            target = createEmptyChatSession(scope);
            s.sessions.unshift(target);
          }
          target.scope = answer.scope || scope;
          if (!target.messages.length || target.title === DEFAULT_CHAT_TITLE) {
            target.title = deriveChatTitleFromQuestion(latestUserText);
          }
          target.messages.push(userMsgRecord, assistantMsgRecord);
          if (target.messages.length > MAX_MESSAGES_PER_SESSION) {
            target.messages = target.messages.slice(-MAX_MESSAGES_PER_SESSION);
          }
          target.updatedAt = assistantMsgRecord.createdAt;
          s.activeSessionId = target.id;
          return { session: target };
        });

        return sendJson(res, 200, {
          ...answer,
          sessionId: persistedSession.id,
          session: persistedSession,
          sessions: updatedStore.sessions,
          activeSessionId: updatedStore.activeSessionId,
        });
      } finally {
        res.off('close', onResClose);
        if (DEMO_MODE) {
          demoInFlightChats = Math.max(0, demoInFlightChats - 1);
        }
      }
    }

    // Tool-level Read / Unread PUT (persisted in data/user-notes.json without overwriting status or note)
    if (req.method === 'PUT' && pathname === '/api/user-notes/read') {
      if (DEMO_MODE) {
        return sendDemoForbidden(res, 'Demo modunda okundu durumu değiştirilemez.');
      }
      const body = await readJsonBody(req, 1024 * 8);
      const rawId = typeof body.canonicalId === 'string' ? body.canonicalId.trim() : '';
      if (!isValidCanonicalId(rawId)) {
        return sendJson(res, 400, {
          error: 'Geçersiz veya boş canonicalId. Yalnızca harf, rakam ve . _ / @ : - karakterleri kullanılabilir.',
        });
      }
      if (typeof body.read !== 'boolean') {
        return sendJson(res, 400, { error: 'read alanı boolean olmalıdır.' });
      }

      const result = await updateToolReadStateSerialized({
        canonicalId: rawId,
        read: body.read,
      });
      if (result.changed) {
        broadcast('refresh', {
          reason: 'tool-read',
          canonicalId: result.canonicalId,
          isRead: result.isRead,
          readAt: result.readAt,
        });
      }
      return sendJson(res, 200, {
        ok: true,
        canonicalId: result.canonicalId,
        isRead: result.isRead,
        readAt: result.readAt,
        entry: result.entry,
        userNotes: result.userNotes,
      });
    }

    // Personal Status & Short Note PUT (stored in data/user-notes.json by canonicalId)
    if (req.method === 'PUT' && pathname === '/api/user-notes') {
      if (DEMO_MODE) {
        return sendDemoForbidden(res, 'Demo modunda kişisel not ve durumlar değiştirilemez.');
      }
      const body = await readJsonBody(req, 1024 * 16);
      const rawId = typeof body.canonicalId === 'string' ? body.canonicalId.trim() : '';
      if (!isValidCanonicalId(rawId)) {
        return sendJson(res, 400, {
          error: 'Geçersiz veya boş canonicalId. Yalnızca harf, rakam ve . _ / @ : - karakterleri kullanılabilir.',
        });
      }

      const rawStatus = body.status === undefined ? null : body.status;
      if (rawStatus !== null && (typeof rawStatus !== 'string' || !ALLOWED_USER_NOTE_STATUSES.has(rawStatus))) {
        return sendJson(res, 400, {
          error: 'Geçersiz durum değeri. Yalnızca "saved", "installed", "rejected" veya null kabul edilir.',
        });
      }

      if (body.manualClear !== undefined && typeof body.manualClear !== 'boolean') {
        return sendJson(res, 400, { error: 'manualClear alanı boolean olmalıdır.' });
      }
      const manualClear = rawStatus !== null ? false : Boolean(body.manualClear);

      if (body.note !== undefined && body.note !== null && typeof body.note !== 'string') {
        return sendJson(res, 400, { error: 'Not alanı metin olmalıdır.' });
      }
      const cleanNote = typeof body.note === 'string' ? body.note.replace(/[\r\n]+/g, ' ').trim() : '';
      if (cleanNote.length > USER_NOTE_MAX_LENGTH) {
        return sendJson(res, 400, {
          error: `Kısa not en fazla ${USER_NOTE_MAX_LENGTH} karakter olabilir.`,
        });
      }

      const result = await updateUserNoteSerialized({
        canonicalId: rawId,
        status: rawStatus,
        note: cleanNote,
        manualClear,
      });

      return sendJson(res, 200, {
        ok: true,
        canonicalId: result.canonicalId,
        entry: result.entry,
        deleted: result.deleted,
        userNotes: result.userNotes,
      });
    }

    // Profile GET / PUT
    if (req.method === 'GET' && pathname === '/api/profile') {
      if (DEMO_MODE) {
        return sendDemoForbidden(res, 'Demo modunda kişisel profil görüntülenemez.');
      }
      const content = fs.existsSync(PROFILE_PATH) ? fs.readFileSync(PROFILE_PATH, 'utf8') : '';
      return sendJson(res, 200, {
        path: 'videoradar.profile.md',
        content,
        updatedAt: fs.existsSync(PROFILE_PATH) ? fs.statSync(PROFILE_PATH).mtime.toISOString() : null,
      });
    }

    if (req.method === 'PUT' && pathname === '/api/profile') {
      if (DEMO_MODE) {
        return sendDemoForbidden(res, 'Demo modunda kişisel profil değiştirilemez.');
      }
      const body = await readJsonBody(req, 1024 * 128);
      if (typeof body.content !== 'string') {
        return sendJson(res, 400, { error: 'Geçerli metin içeriği gerekli.' });
      }
      writeFileSafe(PROFILE_PATH, body.content);
      return sendJson(res, 200, {
        ok: true,
        updatedAt: new Date().toISOString(),
        charCount: body.content.length,
      });
    }

    // Read-only Environment Scan vs videoradar.profile.md (NEVER writes profile file)
    if (req.method === 'POST' && pathname === '/api/profile/scan') {
      if (DEMO_MODE) {
        return sendDemoForbidden(res, 'Demo modunda ortam taraması devre dışıdır.');
      }
      const body = await readJsonBody(req, 1024 * 128).catch(() => ({}));
      const profileContent =
        typeof body.content === 'string'
          ? body.content
          : fs.existsSync(PROFILE_PATH)
            ? fs.readFileSync(PROFILE_PATH, 'utf8')
            : '';
      const scanResult = await scanEnvironmentForProfile({ profileContent });
      return sendJson(res, 200, { ok: true, ...scanResult });
    }

    // System Health (yt-dlp, gallery-dl/uvx, ffmpeg, disk usage, cookies age, Windows startup)
    if (req.method === 'GET' && pathname === '/api/system/health') {
      if (DEMO_MODE) {
        return sendDemoForbidden(res, 'Demo modunda sistem sağlığı ve yerel araç bilgileri gizlidir.');
      }
      const health = await collectSystemHealth({
        rootDir: DATA_ROOT_DIR,
        config,
        reportsDir: REPORTS_DIR,
        inboxDir: INBOX_DIR,
        logsDir: LOGS_DIR,
        cookiesFilePath: getCookiesFilePath(DATA_ROOT_DIR),
      });
      return sendJson(res, 200, health);
    }

    // Toggle Windows Startup silent shortcut (no admin required)
    if (req.method === 'POST' && pathname === '/api/system/startup') {
      if (DEMO_MODE) {
        return sendDemoForbidden(res, 'Demo modunda başlangıç ayarları değiştirilemez.');
      }
      const body = await readJsonBody(req, 1024 * 8);
      if (typeof body.enabled !== 'boolean') {
        return sendJson(res, 400, { error: 'enabled alanı boolean olmalıdır.' });
      }
      try {
        const scheduledTask = await probeScheduledTaskStartup();
        if (scheduledTask.enabled) {
          return sendJson(res, 409, {
            ok: false,
            error:
              'VideoRadar görevi Windows Görev Zamanlayıcı üzerinden zaten etkin; çift başlangıç kaydı oluşmaması için Kayıt Defteri başlangıç ayarı kilitlidir.',
            enabled: true,
            method: 'task-scheduler',
            taskScheduler: {
              exists: true,
              enabled: true,
              taskName: scheduledTask.taskName || 'VideoRadar',
            },
          });
        }
        const result = body.enabled ? installStartupShortcut() : uninstallStartupShortcut();
        return sendJson(res, 200, {
          ok: Boolean(result.ok),
          enabled: Boolean(result.installed),
          matchesLauncher: Boolean(result.matchesLauncher),
          launcherExists: Boolean(result.launcherExists),
          shortcutPath: result.shortcutPath || null,
          platform: result.platform || process.platform,
        });
      } catch (err) {
        return sendJson(res, 500, { ok: false, error: err.message || 'Açılış kısayolu güncellenemedi.' });
      }
    }

    // Safe yt-dlp -U updater
    if (req.method === 'POST' && pathname === '/api/system/update-ytdlp') {
      if (DEMO_MODE) {
        return sendDemoForbidden(res, 'Demo modunda yt-dlp güncellemesi devre dışıdır.');
      }
      if (ytDlpUpdateInFlight) {
        return sendJson(res, 409, { ok: false, error: 'yt-dlp güncellemesi zaten devam ediyor.' });
      }
      ytDlpUpdateInFlight = true;
      try {
        const result = await updateYtDlp({ rootDir: ROOT_DIR, config });
        return sendJson(res, 200, result);
      } finally {
        ytDlpUpdateInFlight = false;
      }
    }

    // Clean Backup ZIP Export (STRICTLY excludes secrets.json, cookies.txt, inbox/, logs/)
    if (req.method === 'GET' && pathname === '/api/export/backup.zip') {
      if (DEMO_MODE) {
        return sendDemoForbidden(res, 'Demo modunda yedek indirme devre dışıdır.');
      }
      const { buffer, filename } = await buildCleanBackupZip({
        rootDir: ROOT_DIR,
        reportsDir: REPORTS_DIR,
        userNotesPath: USER_NOTES_PATH,
        profilePath: PROFILE_PATH,
      });
      res.writeHead(200, {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Length': buffer.length,
        'Cache-Control': 'no-store',
      });
      res.end(buffer);
      return;
    }

    // Markdown Knowledge Base Export (?minUsefulness=6)
    if (req.method === 'GET' && pathname === '/api/export/markdown') {
      const rawMin = parsedUrl.searchParams.get('minUsefulness');
      const minUsefulness = rawMin !== null && rawMin !== '' ? Number(rawMin) : 6;
      const exported = buildLibraryMarkdownExport({
        reportsDir: REPORTS_DIR,
        userNotes: readUserNotes(),
        minUsefulness: Number.isFinite(minUsefulness) ? minUsefulness : 6,
      });
      const buf = Buffer.from(exported.markdown, 'utf8');
      res.writeHead(200, {
        'Content-Type': 'text/markdown; charset=utf-8',
        'Content-Disposition': `attachment; filename="${exported.filename}"`,
        'Content-Length': buf.length,
        'Cache-Control': 'no-store',
      });
      res.end(buf);
      return;
    }

    // Bulk Delete Reports & Inbox Packages (never touches data/user-notes.json)
    if (req.method === 'POST' && pathname === '/api/reports/bulk-delete') {
      if (DEMO_MODE) {
        return sendDemoForbidden(res, 'Demo modunda rapor silme devre dışıdır.');
      }
      const body = await readJsonBody(req, 1024 * 64);
      const rawIds = Array.isArray(body.reportIds) ? body.reportIds : [];
      if (rawIds.length === 0) {
        return sendJson(res, 400, { error: 'Silmek için en az bir rapor kimliği seçin.' });
      }
      if (rawIds.length > 500) {
        return sendJson(res, 400, { error: 'Tek seferde en fazla 500 rapor silinebilir.' });
      }

      const validIds = [];
      const seenIds = new Set();
      for (const raw of rawIds) {
        const clean = String(raw || '').trim();
        if (!SAFE_ID_RE.test(clean)) {
          return sendJson(res, 400, { error: `Geçersiz rapor kimliği: ${clean.slice(0, 40)}` });
        }
        if (!seenIds.has(clean)) {
          seenIds.add(clean);
          validIds.push(clean);
        }
      }

      const deletedIds = [];
      let totalFreedBytes = 0;
      for (const id of validIds) {
        const resDel = deleteReportAndInboxById(id);
        if (resDel.deleted) {
          deletedIds.push(id);
          totalFreedBytes += resDel.freedBytes;
        }
      }

      if (deletedIds.length > 0) {
        broadcast('refresh', { reason: 'bulk-delete', deletedIds });
      }

      return sendJson(res, 200, {
        ok: true,
        deletedCount: deletedIds.length,
        deletedIds,
        freedBytes: totalFreedBytes,
        freedKB: Math.round(totalFreedBytes / 1024),
        freedMB: Number((totalFreedBytes / (1024 * 1024)).toFixed(2)),
        freedLabel: formatFreedSpaceLabel(totalFreedBytes),
      });
    }

    // Single Report Delete (never touches data/user-notes.json)
    if (req.method === 'DELETE' && pathname.startsWith('/api/reports/')) {
      if (DEMO_MODE) {
        return sendDemoForbidden(res, 'Demo modunda rapor silme devre dışıdır.');
      }
      const videoId = pathname.slice('/api/reports/'.length);
      if (!SAFE_ID_RE.test(videoId)) {
        return sendJson(res, 400, { error: 'Geçersiz rapor ID.' });
      }
      const resDel = deleteReportAndInboxById(videoId);
      if (!resDel.deleted) {
        return sendJson(res, 404, { error: 'Silinecek rapor veya içerik bulunamadı.' });
      }
      broadcast('refresh', { reason: 'report-deleted', videoId });
      return sendJson(res, 200, {
        ok: true,
        videoId,
        deleted: true,
        freedBytes: resDel.freedBytes,
        freedKB: Math.round(resDel.freedBytes / 1024),
        freedMB: Number((resDel.freedBytes / (1024 * 1024)).toFixed(2)),
        freedLabel: formatFreedSpaceLabel(resDel.freedBytes),
      });
    }

    // Mark single report read / unread (persisted in data/reports/<id>.json; never touches user-notes.json)
    const reportReadMatch =
      req.method === 'PUT' ? pathname.match(/^\/api\/reports\/([^/]+)\/read$/) : null;
    if (reportReadMatch) {
      if (DEMO_MODE) {
        return sendDemoForbidden(res, 'Demo modunda okundu durumu değiştirilemez.');
      }
      let videoId;
      try {
        videoId = decodeURIComponent(reportReadMatch[1]);
      } catch {
        return sendJson(res, 400, { error: 'Geçersiz rapor ID.' });
      }
      if (!SAFE_ID_RE.test(videoId)) {
        return sendJson(res, 400, { error: 'Geçersiz rapor ID.' });
      }
      const body = await readJsonBody(req, 1024 * 8);
      if (typeof body.read !== 'boolean') {
        return sendJson(res, 400, { error: 'read alanı boolean olmalıdır.' });
      }
      const result = await updateReportReadStateSerialized(videoId, body.read);
      if (!result.found) {
        return sendJson(res, 404, { error: 'Rapor bulunamadı.' });
      }
      if (result.changed) {
        broadcast('refresh', {
          reason: 'report-read',
          videoId: result.videoId,
          isRead: result.isRead,
          readAt: result.readAt,
        });
      }
      return sendJson(res, 200, {
        ok: true,
        videoId: result.videoId,
        isRead: result.isRead,
        readAt: result.readAt,
      });
    }

    // Single report details
    if (req.method === 'GET' && pathname.startsWith('/api/reports/')) {
      const videoId = pathname.slice('/api/reports/'.length);
      if (!SAFE_ID_RE.test(videoId)) return sendJson(res, 400, { error: 'Geçersiz ID.' });
      const reportJsonPath = path.join(REPORTS_DIR, `${videoId}.json`);
      let reportJson = safeReadJson(reportJsonPath);
      if (reportJson && !parseValidAnalysisNumber(reportJson.analysisNumber)) {
        reportJson = persistReportAnalysisNumber(reportJsonPath, reportJson);
      }
      const mdPath = path.join(REPORTS_DIR, `${videoId}.md`);
      const reportMd = fs.existsSync(mdPath) ? fs.readFileSync(mdPath, 'utf8') : null;
      const inboxDir = path.join(INBOX_DIR, videoId);
      const meta = safeReadJson(path.join(inboxDir, 'meta.json'));
      const transcriptPath = path.join(inboxDir, 'transcript.txt');
      const contentPath = path.join(inboxDir, 'content.txt');
      const transcript = fs.existsSync(transcriptPath) ? fs.readFileSync(transcriptPath, 'utf8') : '';
      const content = fs.existsSync(contentPath) ? fs.readFileSync(contentPath, 'utf8') : '';

      if (!reportJson && !meta) {
        return sendJson(res, 404, { error: 'Rapor veya içerik paketi bulunamadı.' });
      }
      const sourceType = normalizeSourceType(meta, reportJson);
      const readAt = normalizeReadAt(reportJson?.readAt);
      const enrichedReport = reportJson
        ? {
            ...reportJson,
            sourceType,
            readAt,
            displayTitle: reportJson.displayTitle || reportJson.video?.title || meta?.title || videoId,
            items: Array.isArray(reportJson.items) ? reportJson.items.map(normalizeItemFields) : [],
          }
        : null;

      return sendJson(res, 200, {
        videoId,
        sourceType,
        readAt,
        isRead: Boolean(readAt),
        report: enrichedReport,
        markdown: reportMd,
        meta,
        transcript,
        content,
      });
    }

    // Media serving
    if (req.method === 'GET' && pathname.startsWith('/api/media/')) {
      const rest = pathname.slice('/api/media/'.length);
      const slashIdx = rest.indexOf('/');
      if (slashIdx === -1) return sendJson(res, 400, { error: 'Geçersiz medya yolu.' });
      const videoId = rest.slice(0, slashIdx);
      const subPath = rest.slice(slashIdx + 1);
      return serveMediaFile(videoId, subPath, res);
    }

    // CSP-safe Bookmarklet Quick-Add mini page
    if (req.method === 'GET' && pathname === '/quick-add') {
      const targetUrl = parsedUrl.searchParams.get('url') || '';
      const html = renderQuickAddHtml(targetUrl);
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(html);
      return;
    }

    // Integrations GET (sanitized — NEVER returns plaintext botToken)
    if (req.method === 'GET' && pathname === '/api/integrations') {
      if (DEMO_MODE) {
        return sendDemoForbidden(res, 'Demo modunda entegrasyon ve çerez ayarları gizlidir.');
      }
      return sendJson(res, 200, buildIntegrationsPayload());
    }

    // Telegram Bot settings PUT
    if (req.method === 'PUT' && pathname === '/api/integrations/telegram') {
      if (DEMO_MODE) {
        return sendDemoForbidden(res, 'Demo modunda Telegram ayarları değiştirilemez.');
      }
      const body = await readJsonBody(req, 1024 * 16);
      const current = readSecrets(ROOT_DIR);

      let nextToken = current.telegram.botToken;
      if (body.clearToken === true) {
        nextToken = '';
      } else if (typeof body.botToken === 'string' && body.botToken.trim()) {
        const candidate = body.botToken.trim();
        if (/\s/.test(candidate) || candidate.length < 20 || !candidate.includes(':')) {
          return sendJson(res, 400, {
            error: 'Geçersiz Telegram Bot Token biçimi (ör. 123456789:AAH...).',
          });
        }
        nextToken = candidate;
      }

      const rawChatId =
        body.allowedChatId !== undefined ? String(body.allowedChatId ?? '').trim() : current.telegram.allowedChatId;
      if (rawChatId && !/^-?\d{3,20}$/.test(rawChatId)) {
        return sendJson(res, 400, {
          error: 'İzinli Chat ID yalnızca rakamlardan oluşmalıdır (negatif grup ID desteklenir).',
        });
      }

      const nextEnabled = body.clearToken === true ? false : Boolean(body.enabled);
      if (nextEnabled && !nextToken) {
        return sendJson(res, 400, {
          error: 'Telegram botunu etkinleştirmek için önce Bot Token girmelisiniz.',
        });
      }

      const updated = writeSecrets(
        {
          ...current,
          telegram: {
            enabled: nextEnabled,
            botToken: nextToken,
            allowedChatId: rawChatId,
          },
        },
        ROOT_DIR
      );

      telegramBot.reconfigure(updated.telegram);
      return sendJson(res, 200, {
        ok: true,
        ...buildIntegrationsPayload(),
      });
    }

    // Browser Cookies settings & Netscape cookies.txt upload/delete PUT
    if (req.method === 'PUT' && pathname === '/api/integrations/cookies') {
      if (DEMO_MODE) {
        return sendDemoForbidden(res, 'Demo modunda çerez ayarları değiştirilemez.');
      }
      const body = await readJsonBody(req, 1024 * 1024 * 2 + 16384);
      const current = readSecrets(ROOT_DIR);

      const mode =
        body.mode !== undefined ? String(body.mode).trim() : current.cookies.mode;
      const browser =
        body.browser !== undefined ? String(body.browser).trim().toLowerCase() : current.cookies.browser;

      if (!ALLOWED_COOKIE_MODES.includes(mode)) {
        return sendJson(res, 400, { error: 'Geçersiz çerez modu (none, browser veya file olmalı).' });
      }
      if (!ALLOWED_COOKIE_BROWSERS.includes(browser)) {
        return sendJson(res, 400, { error: 'Geçersiz tarayıcı seçimi (brave, chrome, edge veya firefox).' });
      }

      const cookiesFilePath = getCookiesFilePath(ROOT_DIR);
      let uploadedCookieCount = null;

      if (body.deleteCookiesFile === true) {
        try {
          if (fs.existsSync(cookiesFilePath)) fs.rmSync(cookiesFilePath, { force: true });
        } catch (err) {
          return sendJson(res, 500, { error: `cookies.txt silinemedi: ${err.message}` });
        }
      } else if (typeof body.cookiesContent === 'string' && body.cookiesContent.trim()) {
        const validation = validateNetscapeCookiesText(body.cookiesContent);
        if (!validation.valid) {
          return sendJson(res, 400, { error: validation.error });
        }
        writeFileAtomicSafe(cookiesFilePath, `${body.cookiesContent.trim()}\n`);
        uploadedCookieCount = validation.count;
      }

      writeSecrets(
        {
          ...current,
          cookies: { mode, browser },
        },
        ROOT_DIR
      );

      return sendJson(res, 200, {
        ok: true,
        uploadedCookieCount,
        ...buildIntegrationsPayload(),
      });
    }

    // Multi-URL Batch (or single URL) Smart Analysis with Duplicate URL Check
    if (req.method === 'POST' && (pathname === '/api/extract/batch' || pathname === '/api/extract/url')) {
      const body = await readJsonBody(req);
      const rawInputs = Array.isArray(body.urls)
        ? body.urls
        : typeof body.urlsText === 'string'
          ? body.urlsText.split(/[\r\n\s]+/)
          : typeof body.url === 'string'
            ? body.url.split(/[\r\n\s]+/)
            : [];

      const force = Boolean(body.force);
      const options = {
        noSubs: Boolean(body.noSubs),
        noGpu: Boolean(body.noGpu),
        analysisMode: resolveAnalysisMode(body.analysisMode),
      };

      const cleanedCandidates = (Array.isArray(rawInputs) ? rawInputs : [])
        .map((s) => String(s || '').trim())
        .filter(Boolean);

      if (DEMO_MODE && cleanedCandidates.length > 0 && demoUsedScans >= DEMO_MAX_SCANS) {
        return sendDemoQuotaError(res, checkDemoScanCapacity(1));
      }

      const safeInputs = [];
      const preRejectedInvalid = [];
      const blockedReasons = [];
      const dnsReasons = [];

      for (const candidate of cleanedCandidates) {
        try {
          await assertPublicHttpUrl(candidate);
          safeInputs.push(candidate);
        } catch (err) {
          preRejectedInvalid.push(candidate);
          if (err instanceof UrlSafetyError) {
            if (err.code === 'BLOCKED_HOST') blockedReasons.push(err.message);
            else if (err.code === 'DNS_LOOKUP_FAILED') dnsReasons.push(err.message);
          }
        }
      }

      const {
        jobs: startedJobs,
        duplicates,
        invalidUrls: queueInvalidUrls,
        validUrls,
        quotaError,
      } = submitUrlsToQueue(safeInputs, {
        force,
        options,
        checkCapacity: DEMO_MODE ? checkDemoScanCapacity : null,
        onAccepted: DEMO_MODE ? consumeDemoScanQuota : null,
      });
      const invalidUrls = [...preRejectedInvalid, ...queueInvalidUrls];

      if (quotaError) {
        return sendDemoQuotaError(res, quotaError);
      }

      if (validUrls.length === 0) {
        const errorMsg =
          blockedReasons[0] ||
          dnsReasons[0] ||
          'Geçerli en az bir http:// veya https:// bağlantısı girin.';
        return sendJson(res, 400, { error: errorMsg, invalidUrls });
      }

      return sendJson(res, 202, {
        ok: true,
        jobs: startedJobs,
        job: startedJobs[0] || null,
        duplicates,
        invalidUrls,
        ...(DEMO_MODE ? { demoMode: getDemoModeState() } : {}),
      });
    }

    // Upload local video file -> auto queued agy
    if (req.method === 'POST' && pathname === '/api/extract/upload') {
      if (DEMO_MODE) {
        const capacity = checkDemoScanCapacity(1);
        if (!capacity.allowed) {
          req.resume();
          return sendDemoQuotaError(res, capacity);
        }
      }

      const rawName = decodeURIComponent(String(req.headers['x-filename'] || 'video.mp4'));
      const ext = path.extname(rawName).toLowerCase() || '.mp4';
      if (!ALLOWED_VIDEO_EXTS.has(ext)) {
        return sendJson(res, 400, {
          error: `Desteklenmeyen video uzantısı (${ext}). İzin verilenler: ${Array.from(ALLOWED_VIDEO_EXTS).join(', ')}`,
        });
      }

      const baseSlug = sanitizeId(path.basename(rawName, ext)).slice(0, 28) || 'upload';
      const shortHash = crypto.randomBytes(4).toString('hex');
      const videoId = sanitizeId(`local_${baseSlug}_${shortHash}`);
      const tempFile = path.join(UPLOADS_DIR, `${videoId}${ext}`);

      const maxUploadBytes = 750 * 1024 * 1024;
      let received = 0;

      await new Promise((resolve, reject) => {
        const ws = fs.createWriteStream(tempFile);
        req.on('data', (chunk) => {
          received += chunk.length;
          if (received > maxUploadBytes) {
            ws.destroy();
            fs.rmSync(tempFile, { force: true });
            reject(new Error('Dosya boyutu 750 MB sınırını aşıyor.'));
            req.destroy();
          }
        });
        req.pipe(ws);
        ws.on('finish', resolve);
        ws.on('error', reject);
        req.on('error', reject);
      });

      if (received === 0) {
        fs.rmSync(tempFile, { force: true });
        return sendJson(res, 400, { error: 'Boş dosya yüklendi.' });
      }

      if (DEMO_MODE) {
        const capacityAfterUpload = checkDemoScanCapacity(1);
        if (!capacityAfterUpload.allowed) {
          fs.rmSync(tempFile, { force: true });
          return sendDemoQuotaError(res, capacityAfterUpload);
        }
        consumeDemoScanQuota(1);
      }

      const job = spawnFullAnalysisJob({
        input: tempFile,
        videoId,
        sourceType: 'video',
        displayName: rawName,
        cleanupInputPath: tempFile,
        options: {
          noSubs: req.headers['x-no-subs'] === 'true',
          noGpu: req.headers['x-no-gpu'] === 'true',
          analysisMode: resolveAnalysisMode(req.headers['x-analysis-mode']),
        },
      });

      return sendJson(res, 202, {
        ok: true,
        job,
        ...(DEMO_MODE ? { demoMode: getDemoModeState() } : {}),
      });
    }

    // Re-analyze an existing inbox entry
    if (req.method === 'POST' && pathname.startsWith('/api/analyze/')) {
      const videoId = pathname.slice('/api/analyze/'.length);
      if (!SAFE_ID_RE.test(videoId)) return sendJson(res, 400, { error: 'Geçersiz ID.' });
      if (!fs.existsSync(path.join(INBOX_DIR, videoId, 'meta.json'))) {
        return sendJson(res, 404, { error: 'Bu içerik henüz ön işlemeden geçmemiş.' });
      }
      const body = await readJsonBody(req).catch(() => ({}));
      if (DEMO_MODE) {
        const capacity = checkDemoScanCapacity(1);
        if (!capacity.allowed) {
          return sendDemoQuotaError(res, capacity);
        }
        consumeDemoScanQuota(1);
      }
      const mode = resolveAnalysisMode(body.analysisMode);
      const job = enqueueStandaloneAgyJob(videoId, mode);
      return sendJson(res, 202, {
        ok: true,
        command: `/video-factcheck ${videoId}`,
        job,
        ...(DEMO_MODE ? { demoMode: getDemoModeState() } : {}),
      });
    }

    // Static assets
    if (req.method === 'GET') {
      return serveStaticFile(pathname, res);
    }

    sendJson(res, 404, { error: 'Uç nokta bulunamadı.' });
  } catch (err) {
    const status = Number.isInteger(err?.statusCode) ? err.statusCode : 500;
    if (status >= 500) {
      console.error('[SERVER_ERROR]', err);
    }
    if (!res.headersSent) {
      sendJson(res, status, { error: err.message || 'Sunucu hatası.' });
    }
  }
});

function rotateServerLogIfNeeded(logPath = SERVER_LOG_PATH, maxBytes = MAX_SERVER_LOG_BYTES) {
  try {
    fs.mkdirSync(path.dirname(logPath), { recursive: true });
    if (!fs.existsSync(logPath)) return false;
    const stat = fs.statSync(logPath);
    if (stat.size <= maxBytes) return false;

    const keepBytes = Math.min(64 * 1024, Math.floor(maxBytes / 4));
    const fd = fs.openSync(logPath, 'r');
    let tailText = '';
    try {
      const buf = Buffer.alloc(keepBytes);
      const startPos = Math.max(0, stat.size - keepBytes);
      const bytesRead = fs.readSync(fd, buf, 0, keepBytes, startPos);
      tailText = buf.slice(0, bytesRead).toString('utf8');
    } finally {
      fs.closeSync(fd);
    }

    const firstNewline = tailText.indexOf('\n');
    const cleanTail = firstNewline >= 0 ? tailText.slice(firstNewline + 1) : tailText;
    const header = `[${new Date().toISOString()}] [LOG_ROTATED] server.log ${Math.round(stat.size / 1024)} KB boyutuna ulaştığı için kırpıldı.\n`;
    fs.writeFileSync(logPath, header + cleanTail, 'utf8');
    return true;
  } catch {
    return false;
  }
}

async function isExistingVideoRadarInstance(host, port) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1500);
    try {
      const res = await fetch(`http://${host}:${port}/api/overview`, { signal: controller.signal });
      clearTimeout(timer);
      if (res.ok) {
        const data = await res.json().catch(() => null);
        if (data && Array.isArray(data.entries) && data.queueStats) {
          return true;
        }
      }
    } catch {
      clearTimeout(timer);
    }
    if (attempt === 0) {
      await new Promise((r) => setTimeout(r, 300));
    }
  }
  return false;
}

rotateServerLogIfNeeded();

if (SERVER_CLI.silent) {
  const origLog = console.log.bind(console);
  const origErr = console.error.bind(console);
  const appendLogLine = (level, args) => {
    try {
      const stamp = new Date().toISOString();
      const text = args
        .map((a) => (a instanceof Error ? a.stack || a.message : typeof a === 'string' ? a : JSON.stringify(a)))
        .join(' ');
      fs.appendFileSync(SERVER_LOG_PATH, `[${stamp}] [${level}] ${text}\n`, 'utf8');
    } catch {
      // ignore log file errors
    }
  };
  console.log = (...args) => {
    appendLogLine('INFO', args);
    origLog(...args);
  };
  console.error = (...args) => {
    appendLogLine('ERROR', args);
    origErr(...args);
  };
}

const backfillRes = backfillMissingAnalysisNumbers();
if (backfillRes.assignedCount > 0) {
  console.log(`Analiz numaraları atandı: ${backfillRes.assignedCount} rapor (son numara: #${backfillRes.lastAnalysisNumber})`);
}

server.on('error', async (err) => {
  if (err?.code === 'EADDRINUSE') {
    const isVideoRadar = await isExistingVideoRadarInstance(HOST, PORT);
    if (isVideoRadar) {
      console.log(`VideoRadar zaten http://${HOST}:${PORT} adresinde çalışıyor; yeni örnek temizce sonlandırılıyor.`);
      process.exit(0);
    }
    console.error(`[SERVER_ERROR] Port ${PORT} (${HOST}) başka bir uygulama tarafından kullanılıyor.`);
    process.exit(1);
  }
  console.error('[SERVER_ERROR]', err?.message || err);
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  const actualPort = server.address()?.port ?? PORT;
  const { entries, channels } = buildOverviewData();
  const secrets = readSecrets(DATA_ROOT_DIR);
  const cookieSettings = getCookieSettings(DATA_ROOT_DIR, config);
  console.log(`VideoRadar Yerel Stüdyo çalışıyor: http://${HOST}:${actualPort}`);
  console.log(`  Kayıtlar : ${entries.length} içerik (${entries.filter((e) => e.hasReport).length} raporlu) · ${channels.length} kanal/site`);
  console.log(`  Analiz   : ${DEFAULT_ANALYSIS_MODE === 'deep' ? 'Derin Doğrulama (deep)' : 'Hızlı Analiz (fast)'}${SERVER_CLI.silent ? ' · Sessiz Başlatma' : ''}`);
  console.log(`  Profil   : ${PROFILE_PATH}`);
  console.log(`  ASR      : ${config.asr.provider} (${config.asr.model})`);
  console.log(`  Çerez    : ${cookieSettings.mode}${cookieSettings.mode === 'browser' ? ` (${cookieSettings.browser})` : cookieSettings.mode === 'file' ? ` (${cookieSettings.hasCookiesFile ? 'hazır' : 'dosya yok'})` : ''}`);
  if (DEMO_MODE) {
    console.log(
      `  Demo Modu: AÇIK (Kota: ${DEMO_MAX_SCANS} tarama · Maks. ${DEMO_MAX_CONCURRENT_JOBS} eşzamanlı iş · Yönetim uçları kilitli · Telegram kapalı)`
    );
  }
  if (!DISABLE_TELEGRAM && !DEMO_MODE && secrets.telegram.enabled && secrets.telegram.botToken) {
    telegramBot.reconfigure(secrets.telegram);
  }
});

function gracefulShutdown() {
  telegramBot.stop();
  for (const client of sseClients) {
    try {
      client.end();
    } catch {
      // ignore closed socket errors
    }
  }
  sseClients.clear();
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 1000).unref();
}

process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);
