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

export function loadConfig(overrides = {}) {
  const configPath = path.join(ROOT_DIR, 'videoradar.config.json');
  let fileConfig = {};
  if (fs.existsSync(configPath)) {
    fileConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
  }

  let merged = deepMerge(DEFAULT_CONFIG, fileConfig);

  // Environment variable overrides for quick provider/model switching
  if (process.env.VIDEORADAR_ASR_PROVIDER) {
    merged.asr.provider = process.env.VIDEORADAR_ASR_PROVIDER;
  }
  if (process.env.VIDEORADAR_ASR_MODEL) {
    merged.asr.model = process.env.VIDEORADAR_ASR_MODEL;
  }
  if (process.env.VIDEORADAR_ASR_LANGUAGE) {
    merged.asr.language = process.env.VIDEORADAR_ASR_LANGUAGE;
  }
  if (process.env.VIDEORADAR_USE_GPU !== undefined) {
    merged.asr.useGpu = process.env.VIDEORADAR_USE_GPU !== 'false' && process.env.VIDEORADAR_USE_GPU !== '0';
  }
  if (process.env.VIDEORADAR_ASR_BASE_URL) {
    merged.asr.providers['openai-compatible'].baseUrl = process.env.VIDEORADAR_ASR_BASE_URL;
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
