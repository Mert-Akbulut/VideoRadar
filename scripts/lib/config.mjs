import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const ROOT_DIR = path.resolve(__dirname, '..', '..');

const DEFAULT_CONFIG = {
  paths: {
    inboxDir: 'data/inbox',
    reportsDir: 'data/reports',
    modelsDir: 'models',
  },
  subtitles: {
    enabled: true,
    preferredLanguages: ['tr', 'en'],
  },
  asr: {
    provider: 'ffmpeg-whisper',
    language: 'auto',
    translate: false,
    useGpu: true,
    gpuDevice: 0,
    model: 'ggml-large-v3-turbo-q5_0.bin',
    modelUrl:
      'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-large-v3-turbo-q5_0.bin',
    providers: {
      'ffmpeg-whisper': {
        queueSeconds: 15,
        format: 'json',
      },
      'openai-compatible': {
        baseUrl: 'https://api.groq.com/openai/v1/audio/transcriptions',
        model: 'whisper-large-v3-turbo',
        apiKeyEnv: 'VIDEORADAR_ASR_API_KEY',
      },
    },
  },
  keyframes: {
    minFrames: 8,
    maxFrames: 16,
    sceneThreshold: 0.25,
    frameWidth: 1280,
    contactSheetCols: 4,
    contactSheetTileWidth: 480,
  },
  comments: {
    maxTopComments: 15,
  },
  cookies: {
    mode: 'none',
    browser: 'brave',
  },
};

function deepMerge(target, source) {
  if (!source || typeof source !== 'object' || Array.isArray(source)) {
    return target;
  }
  const result = { ...target };
  for (const [key, value] of Object.entries(source)) {
    if (
      value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      target[key] &&
      typeof target[key] === 'object' &&
      !Array.isArray(target[key])
    ) {
      result[key] = deepMerge(target[key], value);
    } else {
      result[key] = value;
    }
  }
  return result;
}

const ENV_KEY_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;
const FORBIDDEN_ENV_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function parseDoubleQuotedValue(raw) {
  let out = '';
  let i = 1;
  while (i < raw.length) {
    const ch = raw[i];
    if (ch === '\\' && i + 1 < raw.length) {
      const next = raw[i + 1];
      if (next === 'n') out += '\n';
      else if (next === 'r') out += '\r';
      else if (next === 't') out += '\t';
      else if (next === '"' || next === '\\' || next === '$') out += next;
      else out += `\\${next}`;
      i += 2;
      continue;
    }
    if (ch === '"') {
      const trailing = raw.slice(i + 1).trim();
      if (trailing === '' || trailing.startsWith('#')) {
        return out;
      }
      return raw;
    }
    out += ch;
    i += 1;
  }
  return out;
}

function parseEnvValue(rawValue) {
  const trimmed = rawValue.trim();
  if (!trimmed) return '';

  if (trimmed.startsWith('"')) {
    return parseDoubleQuotedValue(trimmed);
  }

  if (trimmed.startsWith("'")) {
    const endIdx = trimmed.indexOf("'", 1);
    if (endIdx !== -1) {
      const trailing = trimmed.slice(endIdx + 1).trim();
      if (trailing === '' || trailing.startsWith('#')) {
        return trimmed.slice(1, endIdx);
      }
    }
    return trimmed;
  }

  if (trimmed.startsWith('#')) {
    return '';
  }

  return trimmed.replace(/\s+#.*$/, '').trim();
}

export function parseEnvContent(rawText) {
  const result = {};
  if (typeof rawText !== 'string' || !rawText) {
    return result;
  }

  const normalized = rawText.replace(/^\uFEFF/, '');
  for (const line of normalized.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    const cleaned = trimmed.replace(/^export\s+/, '');
    const eqIdx = cleaned.indexOf('=');
    if (eqIdx <= 0) continue;

    const key = cleaned.slice(0, eqIdx).trim();
    if (!ENV_KEY_RE.test(key) || FORBIDDEN_ENV_KEYS.has(key)) continue;

    result[key] = parseEnvValue(cleaned.slice(eqIdx + 1));
  }

  return result;
}

export function loadEnvFile(envPath = path.join(ROOT_DIR, '.env'), targetEnv = process.env) {
  if (!envPath || !targetEnv || typeof targetEnv !== 'object') {
    return { loaded: false, path: envPath || null, appliedKeys: [] };
  }

  let stat;
  try {
    stat = fs.statSync(envPath);
  } catch {
    return { loaded: false, path: envPath, appliedKeys: [] };
  }

  if (!stat.isFile()) {
    return { loaded: false, path: envPath, appliedKeys: [] };
  }

  const rawText = fs.readFileSync(envPath, 'utf8');
  const parsed = parseEnvContent(rawText);
  const appliedKeys = [];

  for (const [key, value] of Object.entries(parsed)) {
    if (Object.prototype.hasOwnProperty.call(targetEnv, key) && targetEnv[key] !== undefined) {
      continue;
    }
    targetEnv[key] = value;
    appliedKeys.push(key);
  }

  return { loaded: true, path: envPath, appliedKeys };
}

export function loadConfig(overrides = {}, options = {}) {
  const {
    envPath = path.join(ROOT_DIR, '.env'),
    env = process.env,
    loadDotEnv = true,
  } = options;

  if (loadDotEnv) {
    loadEnvFile(envPath, env);
  }

  const configPath = path.join(ROOT_DIR, 'videoradar.config.json');
  let fileConfig = {};
  if (fs.existsSync(configPath)) {
    fileConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  }

  let merged = deepMerge(DEFAULT_CONFIG, fileConfig);

  // Environment variable overrides for quick provider/model switching
  const envProvider = typeof env.VIDEORADAR_ASR_PROVIDER === 'string' ? env.VIDEORADAR_ASR_PROVIDER.trim() : '';
  if (envProvider) {
    merged.asr.provider = envProvider;
  }
  const envModel = typeof env.VIDEORADAR_ASR_MODEL === 'string' ? env.VIDEORADAR_ASR_MODEL.trim() : '';
  if (envModel) {
    merged.asr.model = envModel;
    merged.asr.providers['openai-compatible'] = {
      ...(merged.asr.providers['openai-compatible'] || {}),
      model: envModel,
    };
  }
  const envLanguage = typeof env.VIDEORADAR_ASR_LANGUAGE === 'string' ? env.VIDEORADAR_ASR_LANGUAGE.trim() : '';
  if (envLanguage) {
    merged.asr.language = envLanguage;
  }
  if (env.VIDEORADAR_USE_GPU !== undefined && env.VIDEORADAR_USE_GPU !== '') {
    merged.asr.useGpu = env.VIDEORADAR_USE_GPU !== 'false' && env.VIDEORADAR_USE_GPU !== '0';
  }
  const envBaseUrl = typeof env.VIDEORADAR_ASR_BASE_URL === 'string' ? env.VIDEORADAR_ASR_BASE_URL.trim() : '';
  if (envBaseUrl) {
    merged.asr.providers['openai-compatible'] = {
      ...(merged.asr.providers['openai-compatible'] || {}),
      baseUrl: envBaseUrl,
    };
  }

  merged = deepMerge(merged, overrides);

  // Resolve absolute paths
  merged.resolvedPaths = {
    rootDir: ROOT_DIR,
    inboxDir: path.resolve(ROOT_DIR, merged.paths.inboxDir),
    reportsDir: path.resolve(ROOT_DIR, merged.paths.reportsDir),
    modelsDir: path.resolve(ROOT_DIR, merged.paths.modelsDir),
  };

  return merged;
}
