import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { StatusTracker } from './status.mjs';
import { collectLinks, sanitizeId } from './media.mjs';

const IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif']);

export async function runTextOrImageIngestion(
  {
    text = '',
    title = '',
    sourceUrl = null,
    imagePaths = [],
    customVideoId = null,
  },
  config
) {
  const startedAt = Date.now();
  const inboxDir = config.resolvedPaths.inboxDir;
  fs.mkdirSync(inboxDir, { recursive: true });

  const cleanText = String(text || '').trim();
  const validImages = (imagePaths || []).filter((p) => {
    if (!p || !fs.existsSync(p)) return false;
    return IMAGE_EXTS.has(path.extname(p).toLowerCase());
  });

  if (!cleanText && validImages.length === 0) {
    throw new Error('En az bir metin içeriği veya geçerli bir görsel dosyası sağlanmalıdır.');
  }

  const sourceType = validImages.length > 0 && !cleanText ? 'image' : cleanText && validImages.length > 0 ? 'image' : 'text';
  const prefix = sourceType === 'image' ? 'img' : 'txt';
  const hash = crypto
    .createHash('sha1')
    .update(`${title}:${cleanText.slice(0, 300)}:${validImages.join(',')}:${Date.now()}`)
    .digest('hex')
    .slice(0, 8);
  const slug = sanitizeId(title || cleanText.split(/\r?\n/)[0]?.slice(0, 32) || sourceType).slice(0, 24) || sourceType;
  const itemId = customVideoId ? sanitizeId(customVideoId) : sanitizeId(`${prefix}_${slug}_${hash}`);

  const itemDir = path.join(inboxDir, itemId);
  fs.mkdirSync(itemDir, { recursive: true });

  const tracker = new StatusTracker(itemDir, itemId, title || sourceUrl || sourceType);
  tracker.update('downloading', 30, 'Metin / ekran görüntüsü paketi hazırlanıyor...');

  const frames = [];
  if (validImages.length > 0) {
    const framesDir = path.join(itemDir, 'frames');
    fs.mkdirSync(framesDir, { recursive: true });
    for (let i = 0; i < validImages.length; i++) {
      const srcPath = path.resolve(validImages[i]);
      const ext = path.extname(srcPath).toLowerCase() || '.png';
      const filename = `frame_${String(i + 1).padStart(2, '0')}${ext}`;
      const dstPath = path.join(framesDir, filename);
      if (srcPath !== dstPath) {
        fs.copyFileSync(srcPath, dstPath);
      }
      frames.push({
        index: i + 1,
        file: `frames/${filename}`,
        timestampSec: 0,
        timestampLabel: `Görsel #${i + 1}`,
        source: 'upload',
      });
    }
  }

  let contentPath = null;
  if (cleanText) {
    contentPath = path.join(itemDir, 'content.txt');
    fs.writeFileSync(contentPath, `${cleanText}\n`, 'utf8');
  }

  const derivedTitle =
    String(title || '').trim() ||
    (cleanText ? cleanText.split(/\r?\n/)[0].slice(0, 90).trim() : null) ||
    (validImages.length > 0 ? path.basename(validImages[0], path.extname(validImages[0])) : itemId);

  const links = collectLinks(
    [sourceUrl || '', cleanText].filter(Boolean).join('\n'),
    []
  );
  const totalDurationMs = Date.now() - startedAt;
  const engine =
    cleanText && validImages.length > 0
      ? 'manual-text+image'
      : validImages.length > 0
        ? 'manual-image'
        : 'manual-text';

  const meta = {
    schemaVersion: 2,
    videoId: itemId,
    sourceType,
    sourceInput: sourceUrl || (validImages[0] ? path.basename(validImages[0]) : 'manual-input'),
    originalUrl: sourceUrl || null,
    platform: sourceType === 'image' ? 'Image' : 'Text',
    title: derivedTitle,
    siteName: null,
    author: null,
    publishedAt: null,
    description: cleanText.slice(0, 280),
    channel: sourceType === 'image' ? 'Ekran Görüntüsü' : 'Manuel Metin',
    durationSec: null,
    links,
    files: {
      content: contentPath ? 'content.txt' : null,
      contactSheet: frames[0]?.file || null,
      framesDir: frames.length > 0 ? 'frames' : null,
    },
    transcription: {
      engine,
      provider: engine,
      model: null,
      device: 'none',
      language: 'auto',
      translated: false,
      durationMs: totalDurationMs,
      segmentCount: cleanText ? cleanText.split(/\s+/).filter(Boolean).length : 0,
      charCount: cleanText.length,
      fallbackReason: null,
    },
    keyframes: {
      count: frames.length,
      strategy: frames.length > 0 ? 'uploaded-images' : 'none',
      contactSheet: frames[0]?.file || null,
      frames,
    },
    processing: {
      startedAt: tracker.state.startedAt,
      completedAt: new Date().toISOString(),
      totalDurationMs,
      stagesMs: { acquire: totalDurationMs },
    },
  };

  const metaPath = path.join(itemDir, 'meta.json');
  fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2), 'utf8');
  tracker.update('ready', 100, 'İçerik analize hazır!', {
    totalDurationMs,
    engine,
    frameCount: frames.length,
    metaPath,
  });

  return { videoId: itemId, videoDir: itemDir, metaPath, contentPath, meta };
}
