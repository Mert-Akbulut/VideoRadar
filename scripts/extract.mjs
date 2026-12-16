#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadConfig } from './lib/config.mjs';
import { isInstagramPostUrl, isNoVideoFormatError, isUrl } from './lib/media.mjs';
import { runExtraction as runVideoExtraction } from './extract-video.mjs';
import { runArticleExtraction } from './lib/article.mjs';
import { runTextOrImageIngestion } from './lib/text-image.mjs';
import { runInstagramCarouselExtraction } from './lib/instagram-carousel.mjs';

const VIDEO_EXTS = new Set(['.mp4', '.mov', '.mkv', '.webm', '.m4v', '.avi']);
const IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif']);
const TEXT_EXTS = new Set(['.txt', '.md']);

const VIDEO_HOST_PATTERNS = [
  /(^|\.)youtube\.com$/i,
  /(^|\.)youtu\.be$/i,
  /(^|\.)instagram\.com$/i,
  /(^|\.)tiktok\.com$/i,
  /(^|\.)vimeo\.com$/i,
  /(^|\.)twitch\.tv$/i,
  /(^|\.)dailymotion\.com$/i,
  /(^|\.)x\.com$/i,
  /(^|\.)twitter\.com$/i,
];

export function detectSourceType(input, opts = {}) {
  if (opts.type && ['video', 'carousel', 'article', 'text', 'image'].includes(opts.type)) {
    return opts.type;
  }
  if (opts.text || opts.textFile || (Array.isArray(opts.images) && opts.images.length > 0)) {
    return Array.isArray(opts.images) && opts.images.length > 0 ? 'image' : 'text';
  }
  if (!input) return null;

  if (isUrl(input)) {
    try {
      const u = new URL(input);
      if (VIDEO_EXTS.has(path.extname(u.pathname).toLowerCase())) {
        return 'video';
      }
      if (VIDEO_HOST_PATTERNS.some((re) => re.test(u.hostname))) {
        return 'video';
      }
      return 'article';
    } catch {
      return 'article';
    }
  }

  const ext = path.extname(input).toLowerCase();
  if (VIDEO_EXTS.has(ext)) return 'video';
  if (IMAGE_EXTS.has(ext)) return 'image';
  if (TEXT_EXTS.has(ext)) return 'text';
  return 'video';
}

function parseArgs(argv) {
  const opts = {
    input: null,
    type: null,
    videoId: null,
    title: '',
    text: '',
    textFile: null,
    sourceUrl: null,
    images: [],
    provider: null,
    language: null,
    noSubs: false,
    noGpu: false,
    noPlaywright: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') opts.help = true;
    else if (arg === '--type' && argv[i + 1]) opts.type = argv[++i];
    else if (arg === '--video-id' && argv[i + 1]) opts.videoId = argv[++i];
    else if (arg === '--title' && argv[i + 1]) opts.title = argv[++i];
    else if (arg === '--text' && argv[i + 1]) opts.text = argv[++i];
    else if (arg === '--text-file' && argv[i + 1]) opts.textFile = argv[++i];
    else if (arg === '--source-url' && argv[i + 1]) opts.sourceUrl = argv[++i];
    else if (arg === '--image' && argv[i + 1]) opts.images.push(argv[++i]);
    else if (arg === '--provider' && argv[i + 1]) opts.provider = argv[++i];
    else if (arg === '--language' && argv[i + 1]) opts.language = argv[++i];
    else if (arg === '--no-subs') opts.noSubs = true;
    else if (arg === '--no-gpu') opts.noGpu = true;
    else if (arg === '--no-playwright') opts.noPlaywright = true;
    else if (!arg.startsWith('-') && !opts.input) opts.input = arg;
  }
  return opts;
}

function printHelp() {
  console.log(`VideoRadar — Çoklu Kaynak Ön İşleme Yönlendiricisi (Video + Makale + Metin + Görsel)

Kullanım:
  .\\extract <URL_veya_DOSYA> [seçenekler]
  .\\extract --text "Metin içeriği..." [--title "Başlık"] [--image ekran.png]

Otomatik Yönlendirme:
  - YouTube / Instagram / TikTok / X / MP4  -> Video hattı (yt-dlp + Whisper + kilit kare)
  - Haber / Blog / Makale URL               -> Makale hattı (Readability + Playwright yedeği)
  - .png/.jpg/.webp veya --image / --text   -> Metin / Ekran Görüntüsü hattı

Seçenekler:
  --type <video|carousel|article|text|image>  Kaynak türünü elle zorla
  --video-id <id>                             Özel klasör kimliği
  --title <metin>                             Manuel metin/görsel başlığı
  --text <metin>                              Doğrudan metin içeriği
  --text-file <dosya>                         Metin dosyası yolu (.txt/.md)
  --image <dosya>                             Görsel/ekran görüntüsü yolu (tekrarlanabilir)
  --source-url <url>                          Opsiyonel kaynak bağlantısı
  --provider <ad>                             ASR sağlayıcısı (ffmpeg-whisper | openai-compatible)
  --language <kod>                            Transkript dil kodu (auto, tr, en vb.)
  --no-subs                                   Video altyazısını atla, yerel Whisper kullan
  --no-gpu                                    Whisper'ı CPU modunda çalıştır
  --no-playwright                             Makale için Playwright yedeğini kapat
`);
}

export async function runSmartExtraction(opts) {
  const config = loadConfig();
  const detected = detectSourceType(opts.input, opts);

  if (!detected) {
    throw new Error('Girdi sağlanmadı. URL, dosya yolu, --text veya --image belirtin.');
  }

  if (detected === 'carousel') {
    const res = await runInstagramCarouselExtraction(opts.input, config, opts);
    return { sourceType: 'carousel', ...res };
  }

  if (detected === 'video') {
    const isXUrl = isUrl(opts.input) && /(?:x\.com|twitter\.com)/i.test(opts.input);
    const isIgPost = isInstagramPostUrl(opts.input);
    const isIgPhotoPostPath = isUrl(opts.input) && /instagram\.com\/p\//i.test(opts.input);
    try {
      const res = await runVideoExtraction(opts.input, opts);
      return { sourceType: 'video', ...res };
    } catch (err) {
      const msg = `${err.code || ''} ${err.message || ''} ${err.rawOutput || ''}`;
      // Instagram carousel / photo post (no video formats, multi-slide, or /p/ auth/empty fallback) -> seamless slide extractor!
      const shouldFallbackCarousel =
        isIgPost &&
        err.code !== 'COOKIE_LOCK_ERROR' &&
        (err.code === 'NO_VIDEO_FORMATS' ||
          err.code === 'INSTAGRAM_CAROUSEL' ||
          isNoVideoFormatError(msg) ||
          (isIgPhotoPostPath &&
            (err.code === 'MEDIA_UNAVAILABLE' ||
              /empty media response|unable to extract|login required|cookies|not available/i.test(msg))));

      if (shouldFallbackCarousel) {
        const res = await runInstagramCarouselExtraction(opts.input, config, opts);
        return { sourceType: 'carousel', ...res };
      }
      // If an X/Twitter post has no video, seamlessly fall back to article extraction
      if (isXUrl && /no video|unsupported/i.test(msg)) {
        const res = await runArticleExtraction(opts.input, config, opts);
        return { sourceType: 'article', ...res };
      }
      throw err;
    }
  }

  if (detected === 'article') {
    const res = await runArticleExtraction(opts.input, config, opts);
    return { sourceType: 'article', ...res };
  }

  // Text or Image ingestion
  let textContent = opts.text || '';
  const imagePaths = [...(opts.images || [])];

  if (opts.textFile && fs.existsSync(opts.textFile)) {
    textContent = fs.readFileSync(opts.textFile, 'utf8');
  } else if (opts.input && fs.existsSync(opts.input)) {
    const ext = path.extname(opts.input).toLowerCase();
    if (TEXT_EXTS.has(ext)) {
      textContent = fs.readFileSync(opts.input, 'utf8');
    } else if (IMAGE_EXTS.has(ext)) {
      imagePaths.push(opts.input);
    }
  }

  const res = await runTextOrImageIngestion(
    {
      text: textContent,
      title: opts.title,
      sourceUrl: opts.sourceUrl,
      imagePaths,
      customVideoId: opts.videoId,
    },
    config
  );
  return { sourceType: res.meta.sourceType, ...res };
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help || (!opts.input && !opts.text && !opts.textFile && opts.images.length === 0)) {
    printHelp();
    process.exit(opts.help ? 0 : 1);
  }

  runSmartExtraction(opts)
    .then((result) => {
      console.log('');
      console.log(`VideoRadar Ön İşleme Tamamlandı (${result.sourceType})`);
      console.log(`  ID            : ${result.videoId}`);
      console.log(`  Başlık        : ${result.meta.title}`);
      console.log(`  Motor         : ${result.meta.transcription?.engine || '—'} (${result.meta.processing?.totalDurationMs || 0} ms)`);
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
