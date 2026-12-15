import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR } from './config.mjs';

export const ALLOWED_COOKIE_MODES = ['none', 'browser', 'file'];
export const ALLOWED_COOKIE_BROWSERS = ['brave', 'chrome', 'edge', 'firefox'];

export const WINDOWS_COOKIE_LOCK_MESSAGE =
  "Windows'ta açık tarayıcı çerez kilidi nedeniyle okunamadı; tarayıcıyı kapatın veya Ayarlar'dan cookies.txt moduna geçin.";

const WINDOWS_COOKIE_LOCK_RE =
  /could not copy .*cookie database|failed to decrypt with dpapi|dpapi|app-?bound|cookie database.*locked|permission denied.*cookies|cannot copy.*cookies|could not find .*cookies database/i;

export function getSecretsPath(rootDir = ROOT_DIR) {
  return path.join(rootDir, 'data', 'secrets.json');
}

export function getCookiesFilePath(rootDir = ROOT_DIR) {
  return path.join(rootDir, 'data', 'cookies.txt');
}

export function writeFileAtomicSafe(filePath, content) {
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
      // ignore temp cleanup errors
    }
    throw err;
  }
}

export function readSecrets(rootDir = ROOT_DIR) {
  const filePath = getSecretsPath(rootDir);
  const defaults = {
    telegram: {
      enabled: false,
      botToken: '',
      allowedChatId: '',
    },
    cookies: {
      mode: 'none',
      browser: 'brave',
    },
  };

  try {
    if (!fs.existsSync(filePath)) return defaults;
    const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return defaults;

    const tg = raw.telegram && typeof raw.telegram === 'object' ? raw.telegram : {};
    const ck = raw.cookies && typeof raw.cookies === 'object' ? raw.cookies : {};

    const mode = ALLOWED_COOKIE_MODES.includes(ck.mode) ? ck.mode : 'none';
    const browser = ALLOWED_COOKIE_BROWSERS.includes(ck.browser) ? ck.browser : 'brave';

    return {
      telegram: {
        enabled: Boolean(tg.enabled),
        botToken: typeof tg.botToken === 'string' ? tg.botToken.trim() : '',
        allowedChatId: tg.allowedChatId != null ? String(tg.allowedChatId).trim() : '',
      },
      cookies: {
        mode,
        browser,
      },
    };
  } catch {
    return defaults;
  }
}

export function writeSecrets(secrets, rootDir = ROOT_DIR) {
  const filePath = getSecretsPath(rootDir);
  const clean = {
    telegram: {
      enabled: Boolean(secrets?.telegram?.enabled),
      botToken: typeof secrets?.telegram?.botToken === 'string' ? secrets.telegram.botToken.trim() : '',
      allowedChatId:
        secrets?.telegram?.allowedChatId != null ? String(secrets.telegram.allowedChatId).trim() : '',
    },
    cookies: {
      mode: ALLOWED_COOKIE_MODES.includes(secrets?.cookies?.mode) ? secrets.cookies.mode : 'none',
      browser: ALLOWED_COOKIE_BROWSERS.includes(secrets?.cookies?.browser)
        ? secrets.cookies.browser
        : 'brave',
    },
  };
  writeFileAtomicSafe(filePath, `${JSON.stringify(clean, null, 2)}\n`);
  return clean;
}

export function maskBotToken(token) {
  const raw = String(token || '').trim();
  if (!raw) return '';
  const colonIdx = raw.indexOf(':');
  if (colonIdx > 0 && raw.length > colonIdx + 6) {
    return `${raw.slice(0, colonIdx + 1)}${raw.slice(colonIdx + 1, colonIdx + 4)}••••••${raw.slice(-3)}`;
  }
  if (raw.length <= 8) return '••••••••';
  return `${raw.slice(0, 4)}••••••${raw.slice(-3)}`;
}

export function getCookieSettings(rootDir = ROOT_DIR, config = null) {
  const secrets = readSecrets(rootDir);
  const cookiesFilePath = getCookiesFilePath(rootDir);
  const fallbackMode = ALLOWED_COOKIE_MODES.includes(config?.cookies?.mode) ? config.cookies.mode : 'none';
  const fallbackBrowser = ALLOWED_COOKIE_BROWSERS.includes(config?.cookies?.browser)
    ? config.cookies.browser
    : 'brave';

  // Prefer data/secrets.json if file exists, else fallback to videoradar.config.json
  const hasSecretsFile = fs.existsSync(getSecretsPath(rootDir));
  const mode = hasSecretsFile ? secrets.cookies.mode : fallbackMode;
  const browser = hasSecretsFile ? secrets.cookies.browser : fallbackBrowser;

  let hasCookiesFile = false;
  let cookiesFileSize = 0;
  let cookiesUpdatedAt = null;
  if (fs.existsSync(cookiesFilePath)) {
    try {
      const stat = fs.statSync(cookiesFilePath);
      if (stat.isFile() && stat.size > 0) {
        hasCookiesFile = true;
        cookiesFileSize = stat.size;
        cookiesUpdatedAt = stat.mtime.toISOString();
      }
    } catch {
      // ignore stat errors
    }
  }

  return {
    mode,
    browser,
    cookiesFilePath,
    hasCookiesFile,
    cookiesFileSize,
    cookiesUpdatedAt,
  };
}

export function buildYtDlpCookieArgs(rootDir = ROOT_DIR, config = null) {
  const settings = getCookieSettings(rootDir, config);
  if (settings.mode === 'browser' && ALLOWED_COOKIE_BROWSERS.includes(settings.browser)) {
    return ['--cookies-from-browser', settings.browser];
  }
  if (settings.mode === 'file' && settings.hasCookiesFile) {
    return ['--cookies', settings.cookiesFilePath];
  }
  return [];
}

export function isWindowsCookieLockError(rawOutput) {
  return WINDOWS_COOKIE_LOCK_RE.test(String(rawOutput || ''));
}

export function validateNetscapeCookiesText(rawText) {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    return { valid: false, count: 0, error: 'Çerez dosyası boş olamaz.' };
  }
  if (Buffer.byteLength(rawText, 'utf8') > 2 * 1024 * 1024) {
    return { valid: false, count: 0, error: 'Çerez dosyası 2 MB sınırını aşıyor.' };
  }
  const parsed = parseNetscapeCookiesForPlaywright(rawText, []);
  if (parsed.length === 0) {
    return {
      valid: false,
      count: 0,
      error: 'Geçerli Netscape cookies.txt satırı bulunamadı (7 sütunlu tab ayrılmış format beklenir).',
    };
  }
  return { valid: true, count: parsed.length, error: null };
}

function domainMatchesTarget(cookieDomain, allowedDomains) {
  if (!Array.isArray(allowedDomains) || allowedDomains.length === 0) return true;
  const cleanCookie = String(cookieDomain || '').toLowerCase().replace(/^\./, '');
  if (!cleanCookie) return false;
  return allowedDomains.some((target) => {
    const cleanTarget = String(target || '').toLowerCase().replace(/^\./, '');
    return cleanCookie === cleanTarget || cleanCookie.endsWith(`.${cleanTarget}`);
  });
}

export function parseNetscapeCookiesForPlaywright(rawText, allowedDomains = []) {
  if (typeof rawText !== 'string' || !rawText.trim()) return [];
  const lines = rawText.split(/\r?\n/);
  const cookies = [];

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    let httpOnly = false;
    let line = trimmed;
    if (line.startsWith('#HttpOnly_')) {
      httpOnly = true;
      line = line.slice('#HttpOnly_'.length);
    } else if (line.startsWith('#')) {
      continue;
    }

    const parts = line.split('\t');
    if (parts.length < 7) continue;

    const domain = parts[0].trim();
    const cookiePath = parts[2].trim() || '/';
    const secure = parts[3].trim().toUpperCase() === 'TRUE';
    const rawExpires = Number(parts[4].trim());
    const name = parts[5].trim();
    const value = parts.slice(6).join('\t');

    if (!domain || !name) continue;
    if (!domainMatchesTarget(domain, allowedDomains)) continue;

    const cookie = {
      name,
      value,
      domain,
      path: cookiePath,
      httpOnly,
      secure,
    };
    if (Number.isFinite(rawExpires) && rawExpires > 0) {
      cookie.expires = rawExpires;
    }
    cookies.push(cookie);
  }

  return cookies;
}

export function loadPlaywrightCookiesFromFile(
  allowedDomains = ['instagram.com', 'x.com', 'twitter.com'],
  rootDir = ROOT_DIR,
  config = null,
  { ignoreMode = false } = {}
) {
  const settings = getCookieSettings(rootDir, config);
  if (!settings.hasCookiesFile) return [];
  if (!ignoreMode && settings.mode === 'none') return [];
  try {
    const raw = fs.readFileSync(settings.cookiesFilePath, 'utf8');
    return parseNetscapeCookiesForPlaywright(raw, allowedDomains);
  } catch {
    return [];
  }
}
