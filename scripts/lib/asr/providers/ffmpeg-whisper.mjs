import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { runProcess } from '../../exec.mjs';
import { formatTranscriptLines } from '../../subtitles.mjs';

function toFilterPath(absPath, rootDir) {
  const rel = path.relative(rootDir, absPath);
  const useRel = rel && !rel.startsWith('..') && !path.isAbsolute(rel);
  const chosen = useRel ? rel : absPath;
  return chosen
    .replace(/\\/g, '/')
    .replace(/:/g, '\\:')
    .replace(/'/g, "\\'");
}

async function ensureModelFile(config) {
  const modelsDir = config.resolvedPaths.modelsDir;
  const modelPath = path.join(modelsDir, config.asr.model);
  if (fs.existsSync(modelPath) && fs.statSync(modelPath).size > 10_000_000) {
    return modelPath;
  }

  const url = config.asr.modelUrl;
  if (!url) {
    throw new Error(`Whisper model dosyası bulunamadı (${modelPath}) ve modelUrl tanımlı değil.`);
  }

  fs.mkdirSync(modelsDir, { recursive: true });
  const tmpPath = `${modelPath}.download`;
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok || !res.body) {
    throw new Error(`Whisper modeli indirilemedi (${res.status} ${res.statusText}): ${url}`);
  }

  await pipeline(Readable.fromWeb(res.body), fs.createWriteStream(tmpPath));
  fs.renameSync(tmpPath, modelPath);
  return modelPath;
}

function parseWhisperJsonOutput(rawText) {
  const trimmed = rawText.trim();
  if (!trimmed) return { segments: [], detectedLanguage: null };

  // Handle standard JSON array or JSON object
  if (trimmed.startsWith('[') || (trimmed.startsWith('{') && !trimmed.includes('\n{'))) {
    try {
      const parsed = JSON.parse(trimmed);
      const items = Array.isArray(parsed) ? parsed : parsed.segments || parsed.transcription || [parsed];
      return normalizeWhisperItems(items);
    } catch {
      // Fall through to JSONL parsing
    }
  }

  // Handle JSONL (one JSON object per line, ffmpeg whisper format=json default)
  const items = [];
  for (const line of trimmed.split(/\r?\n/)) {
    const clean = line.trim();
    if (!clean) continue;
    try {
      items.push(JSON.parse(clean));
    } catch {
      // Ignore malformed line
    }
  }
  return normalizeWhisperItems(items);
}

function normalizeWhisperItems(items) {
  const segments = [];
  const langCounts = new Map();

  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    if (typeof item.language === 'string' && item.language.trim()) {
      const lang = item.language.trim().toLowerCase();
      langCounts.set(lang, (langCounts.get(lang) || 0) + 1);
    }
    const text = String(item.text || '').replace(/\s+/g, ' ').trim();
    if (!text) continue;

    // ffmpeg whisper JSON always reports start/end in milliseconds
    const startMs = Number(item.start ?? item.t0 ?? 0);
    const endMs = Number(item.end ?? item.t1 ?? startMs);
    const start = Math.max(0, startMs / 1000);
    const end = Math.max(start, endMs / 1000);

    segments.push({ start, end, text });
  }

  let detectedLanguage = null;
  let maxCount = 0;
  for (const [lang, count] of langCounts.entries()) {
    if (count > maxCount) {
      maxCount = count;
      detectedLanguage = lang;
    }
  }

  return { segments, detectedLanguage };
}

function detectActualDevice(stderr, requestedGpu) {
  if (!requestedGpu) return 'cpu';
  const lower = stderr.toLowerCase();
  if (
    lower.includes('using cuda') ||
    lower.includes('using vulkan') ||
    lower.includes('cuda0') ||
    lower.includes('vulkan0') ||
    lower.includes('gpu device') ||
    lower.includes('use gpu = 1')
  ) {
    return 'gpu';
  }
  if (lower.includes('failed to initialize') || lower.includes('falling back to cpu') || lower.includes('use gpu = 0')) {
    return 'cpu';
  }
  return 'gpu';
}

function extractDetectedLanguage(stderr, fallbackLang) {
  const match =
    stderr.match(/auto-detected language:\s*([a-z]{2,3})/i) ||
    stderr.match(/detected language:\s*([a-z]{2,3})/i) ||
    stderr.match(/lang\s*=\s*([a-z]{2,3})/i);
  return match ? match[1].toLowerCase() : fallbackLang;
}

async function runFfmpegWhisperAttempt({ videoPath, modelPath, destPath, config, useGpu }) {
  const rootDir = config.resolvedPaths.rootDir;
  const providerCfg = config.asr.providers['ffmpeg-whisper'] || {};
  const queueSec = providerCfg.queueSeconds ?? 6;
  const language = config.asr.language || 'auto';
  const translate = config.asr.translate ? 'true' : 'false';
  const gpuDevice = config.asr.gpuDevice ?? 0;

  if (fs.existsSync(destPath)) {
    fs.unlinkSync(destPath);
  }

  const filterModel = toFilterPath(modelPath, rootDir);
  const filterDest = toFilterPath(destPath, rootDir);
  const inputRel = path.relative(rootDir, videoPath);
  const inputArg =
    inputRel && !inputRel.startsWith('..') && !path.isAbsolute(inputRel) ? inputRel : videoPath;

  const filter = [
    `model='${filterModel}'`,
    `language=${language}`,
    `translate=${translate}`,
    `use_gpu=${useGpu ? 'true' : 'false'}`,
    `gpu_device=${gpuDevice}`,
    `queue=${queueSec}`,
    `destination='${filterDest}'`,
    `format=json`,
  ].join(':');

  const res = await runProcess(
    'ffmpeg',
    [
      '-hide_banner',
      '-nostdin',
      '-y',
      '-i',
      inputArg,
      '-vn',
      '-af',
      `whisper=${filter}`,
      '-f',
      'null',
      '-',
    ],
    {
      cwd: rootDir,
      timeoutMs: 900000,
    }
  );

  const rawOutput = fs.existsSync(destPath) ? fs.readFileSync(destPath, 'utf8') : '';
  const { segments, detectedLanguage } = parseWhisperJsonOutput(rawOutput);

  return {
    ok: res.code === 0 && segments.length > 0,
    code: res.code,
    stderr: res.stderr,
    segments,
    detectedLanguage,
    rawOutput,
  };
}

export const ffmpegWhisperProvider = {
  name: 'ffmpeg-whisper',

  async transcribe({ videoPath, videoDir, config }) {
    const startedAt = Date.now();
    const modelPath = await ensureModelFile(config);
    const destPath = path.join(videoDir, 'whisper_raw.jsonl');
    const wantGpu = config.asr.useGpu !== false;

    let fallbackReason = null;
    let attempt = await runFfmpegWhisperAttempt({
      videoPath,
      modelPath,
      destPath,
      config,
      useGpu: wantGpu,
    });

    let usedGpu = wantGpu;

    // Automatic CPU fallback when GPU fails or returns empty transcript
    if (!attempt.ok && wantGpu) {
      fallbackReason = `GPU çalıştırması başarısız oldu (kod ${attempt.code}), CPU moduna geçildi.`;
      usedGpu = false;
      attempt = await runFfmpegWhisperAttempt({
        videoPath,
        modelPath,
        destPath,
        config,
        useGpu: false,
      });
    }

    if (attempt.code !== 0) {
      throw new Error(
        `ffmpeg whisper transkript hatası (kod ${attempt.code}): ${attempt.stderr.slice(-800)}`
      );
    }

    const actualDevice = detectActualDevice(attempt.stderr, usedGpu);
    const detectedLanguage =
      attempt.detectedLanguage ||
      extractDetectedLanguage(attempt.stderr, config.asr.language || 'auto');

    return {
      engine: `ffmpeg-whisper-${actualDevice}`,
      provider: 'ffmpeg-whisper',
      model: config.asr.model,
      device: actualDevice,
      language: detectedLanguage,
      translated: Boolean(config.asr.translate),
      durationMs: Date.now() - startedAt,
      fallbackReason,
      segmentCount: attempt.segments.length,
      segments: attempt.segments,
      text: formatTranscriptLines(attempt.segments),
    };
  },
};
