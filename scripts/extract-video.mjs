#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig } from './lib/config.mjs';
import { StatusTracker } from './lib/status.mjs';
import {
  acquireLocalFile,
  acquireUrlVideo,
  isUrl,
  resolveVideoId,
} from './lib/media.mjs';
import { tryExtractExistingSubtitles } from './lib/subtitles.mjs';
import { listAsrProviders, transcribeWithAsr } from './lib/asr/index.mjs';
import { extractKeyframesAndSheet } from './lib/keyframes.mjs';

function parseArgs(argv) {
  const opts = {
    input: null,
    videoId: null,
    provider: null,
    language: null,
    noSubs: false,
    noGpu: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      opts.help = true;
    } else if (arg === '--video-id' && argv[i + 1]) {
      opts.videoId = argv[++i];
    } else if (arg === '--provider' && argv[i + 1]) {
      opts.provider = argv[++i];
    } else if (arg === '--language' && argv[i + 1]) {
      opts.language = argv[++i];
    } else if (arg === '--no-subs') {
      opts.noSubs = true;
    } else if (arg === '--no-gpu') {
      opts.noGpu = true;
    } else if (!arg.startsWith('-') && !opts.input) {
      opts.input = arg;
    }
  }
  return opts;
}

function printHelp() {
  console.log(`VideoRadar — Video Ön İşleme Hattı (Faz 1)

Kullanım:
  .\\extract <URL_veya_DOSYA> [seçenekler]
  npm run extract -- <URL_veya_DOSYA> [seçenekler]

Seçenekler:
  --video-id <id>       Özel video klasör kimliği belirle
  --provider <ad>       ASR sağlayıcısı (${listAsrProviders().join(' | ')})
  --language <kod>      Dil kodu (varsayılan: auto; örn. tr, en)
  --no-subs             Mevcut altyazıları atla, doğrudan yerel/bulut ASR kullan
  --no-gpu              Yerel whisper motorunu CPU modunda çalıştır
  -h, --help            Yardım mesajını göster
`);
}

export async function runExtraction(rawInput, cliOpts = {}) {
  const totalStart = Date.now();
  const overrides = {};
  if (cliOpts.provider) {
    overrides.asr = { ...(overrides.asr || {}), provider: cliOpts.provider };
  }
  if (cliOpts.language) {
    overrides.asr = { ...(overrides.asr || {}), language: cliOpts.language };
  }
  if (cliOpts.noGpu) {
    overrides.asr = { ...(overrides.asr || {}), useGpu: false };
  }
  if (cliOpts.noSubs) {
    overrides.subtitles = { enabled: false };
  }

  const config = loadConfig(overrides);
  const inboxDir = config.resolvedPaths.inboxDir;
  fs.mkdirSync(inboxDir, { recursive: true });

  const videoId = await resolveVideoId(rawInput, cliOpts.videoId, config);
  const videoDir = path.join(inboxDir, videoId);
  fs.mkdirSync(videoDir, { recursive: true });

  const tracker = new StatusTracker(videoDir, videoId, rawInput);

  try {
    // 1. Download or copy local file + metadata
    const inputIsUrl = isUrl(rawInput);
    tracker.update(
      'downloading',
      10,
      inputIsUrl ? 'Video, metadata ve altyazılar indiriliyor...' : 'Yerel video hazırlanıyor...'
    );

    const acquired = inputIsUrl
      ? await acquireUrlVideo(rawInput, videoDir, videoId, config, (pct) => {
          const mapped = Math.min(35, Math.round(10 + pct * 0.25));
          tracker.update('downloading', mapped, `Video indiriliyor (%${Math.round(pct)})...`);
        })
      : await acquireLocalFile(rawInput, videoDir, videoId);

    tracker.completeStage('downloading', acquired.downloadDurationMs, {
      title: acquired.metadata.title,
      platform: acquired.metadata.platform,
    });

    // 2. Transcript: existing subtitles first, then pluggable ASR
    tracker.update('transcribing', 40, 'Altyazılar kontrol ediliyor...');

    let transcription = tryExtractExistingSubtitles(videoDir, acquired.infoJson, config);

    if (!transcription) {
      const providerName = config.asr.provider;
      tracker.update(
        'transcribing',
        48,
        `Altyazı bulunamadı; ${providerName} (${config.asr.model}) ile yerel transkript üretiliyor...`
      );
      transcription = await transcribeWithAsr({
        videoPath: acquired.videoPath,
        videoDir,
        config,
        hasAudio: acquired.metadata.media.hasAudio,
      });
    }

    const transcriptPath = path.join(videoDir, 'transcript.txt');
    fs.writeFileSync(transcriptPath, `${transcription.text || ''}\n`, 'utf8');

    tracker.completeStage('transcribing', transcription.durationMs, {
      engine: transcription.engine,
      language: transcription.language,
      segmentCount: transcription.segmentCount,
    });

    // 3. Keyframes & 4x4 contact sheet
    tracker.update('keyframes', 72, 'Sahne değişimi analizi ve kilit kareler çıkarılıyor...');

    const keyframes = await extractKeyframesAndSheet({
      videoPath: acquired.videoPath,
      videoDir,
      mediaInfo: acquired.metadata.media,
      config,
    });

    tracker.completeStage('keyframes', keyframes.durationMs, {
      count: keyframes.count,
      strategy: keyframes.strategy,
    });

    // 3b. Automatic raw media cleanup (keep lightweight text, JSON, and keyframes only)
    const RAW_MEDIA_EXTS = new Set(['.mp4', '.mkv', '.webm', '.mov', '.avi', '.m4v', '.wav', '.m4a', '.mp3']);
    let freedBytes = 0;
    const cleanedMediaFiles = [];
    if (fs.existsSync(transcriptPath) && keyframes.count > 0) {
      for (const entry of fs.readdirSync(videoDir)) {
        const ext = path.extname(entry).toLowerCase();
        if (!RAW_MEDIA_EXTS.has(ext)) continue;
        const full = path.join(videoDir, entry);
        try {
          const stat = fs.statSync(full);
          if (stat.isFile()) {
            fs.unlinkSync(full);
            freedBytes += stat.size;
            cleanedMediaFiles.push(entry);
          }
        } catch {
          // Non-fatal if locked
        }
      }
    }

    // 4. Write meta.json
    const totalDurationMs = Date.now() - totalStart;
    const meta = {
      schemaVersion: 2,
      ...acquired.metadata,
      files: {
        video: cleanedMediaFiles.length > 0 ? null : path.basename(acquired.videoPath),
        transcript: 'transcript.txt',
        contactSheet: keyframes.contactSheet,
        framesDir: 'frames',
      },
      mediaCleanup: {
        cleaned: cleanedMediaFiles.length > 0,
        removedFiles: cleanedMediaFiles,
        freedBytes,
      },
      transcription: {
        engine: transcription.engine,
        provider: transcription.provider,
        model: transcription.model,
        device: transcription.device,
        language: transcription.language,
        translated: transcription.translated,
        durationMs: transcription.durationMs,
        segmentCount: transcription.segmentCount,
        charCount: (transcription.text || '').length,
        fallbackReason: transcription.fallbackReason,
        sourceFile: transcription.sourceFile || null,
      },
      keyframes: {
        count: keyframes.count,
        sceneDetectedCount: keyframes.sceneDetectedCount,
        strategy: keyframes.strategy,
        orientation: keyframes.orientation,
        durationMs: keyframes.durationMs,
        contactSheet: keyframes.contactSheet,
        frames: keyframes.frames,
      },
      processing: {
        startedAt: tracker.state.startedAt,
        completedAt: new Date().toISOString(),
        totalDurationMs,
        stagesMs: {
          acquire: acquired.downloadDurationMs,
          transcribe: transcription.durationMs,
          keyframes: keyframes.durationMs,
        },
      },
    };

    const metaPath = path.join(videoDir, 'meta.json');
    fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2), 'utf8');

    tracker.update('ready', 100, 'Analize hazır!', {
      totalDurationMs,
      engine: transcription.engine,
      frameCount: keyframes.count,
      metaPath,
    });

    return { videoId, videoDir, metaPath, transcriptPath, meta };
  } catch (err) {
    const rawStr = String(rawInput || '');
    const isIgFallbackable =
      /instagram\.com/i.test(rawStr) &&
      err?.code !== 'COOKIE_LOCK_ERROR' &&
      (err?.code === 'NO_VIDEO_FORMATS' ||
        err?.code === 'INSTAGRAM_CAROUSEL' ||
        (/instagram\.com\/p\//i.test(rawStr) && err?.code === 'MEDIA_UNAVAILABLE'));
    if (isIgFallbackable) {
      tracker.update('downloading', 18, 'Instagram kaydırmalı gönderi (slayt) çıkarıcıya geçiliyor...');
      throw err;
    }
    tracker.update('error', tracker.state.progress, err.message || String(err));
    throw err;
  }
}

// CLI execution
const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help || !opts.input) {
    printHelp();
    process.exit(opts.help ? 0 : 1);
  }

  runExtraction(opts.input, opts)
    .then((result) => {
      console.log('');
      console.log(`VideoRadar Ön İşleme Tamamlandı`);
      console.log(`  Video ID      : ${result.videoId}`);
      console.log(`  Başlık        : ${result.meta.title}`);
      console.log(`  Transkript    : ${result.meta.transcription.engine} (${result.meta.transcription.durationMs} ms, dil: ${result.meta.transcription.language})`);
      console.log(`  Kilit Kareler : ${result.meta.keyframes.count} kare (${result.meta.keyframes.strategy}) -> ${result.meta.keyframes.contactSheet}`);
      console.log(`  Toplam Süre   : ${(result.meta.processing.totalDurationMs / 1000).toFixed(2)} sn`);
      console.log(`  Çıktı Klasörü : ${result.videoDir}`);
      console.log(`  Sonraki Adım  : /video-factcheck ${result.videoId}`);
    })
    .catch((err) => {
      console.error(`\n[HATA] ${err.message}`);
      const rawOutput = String(err?.rawOutput || '').trim();
      if (rawOutput) {
        const errorLines = rawOutput
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter((l) => /^ERROR:/i.test(l));
        const detail = (errorLines.length > 0 ? errorLines.join('\n') : rawOutput).slice(-900);
        console.error(`[DETAY]\n${detail}`);
      }
      process.exit(1);
    });
}
