import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { runProcess } from './exec.mjs';
import {
  buildYtDlpCookieArgs,
  isWindowsCookieLockError,
  WINDOWS_COOKIE_LOCK_MESSAGE,
} from './cookies.mjs';

const URL_REGEX = /https?:\/\/[^\s<>"'`)\]}]+/gi;

export function isUrl(input) {
  return /^https?:\/\//i.test(String(input || '').trim());
}

export function isInstagramUrl(input) {
  return isUrl(input) && /(?:^|\/\/)(?:www\.|m\.)?instagram\.com\//i.test(String(input || '').trim());
}

export function isInstagramPostUrl(input) {
  return isUrl(input) && /instagram\.com\/(?:p|reel|reels)\/[A-Za-z0-9_-]+/i.test(String(input || '').trim());
}

export const SOCKET_PERMISSION_BLOCKED_MESSAGE =
  'yt-dlp ağ erişimi güvenlik duvarı veya antivirüs tarafından engellendi (WinError 10013). Güvenlik yazılımınızda yt-dlp.exe için izin kuralı ekleyin.';

export function isSocketPermissionError(rawMsg) {
  return /WinError\s*10013|WSAEACCES|forbidden by its access permissions|izin verilmeyen bir .* yuvaya/i.test(
    String(rawMsg || '')
  );
}

export function isNoVideoFormatError(rawMsg) {
  return /no video formats found|there is no video in this post|no video in|requested format is not available/i.test(
    String(rawMsg || '')
  );
}

export function isInstagramCarouselInfo(infoJson) {
  if (!infoJson || typeof infoJson !== 'object') return false;
  if (infoJson._type === 'playlist') return true;
  if ((Number(infoJson.playlist_count) || 0) > 1) return true;
  if ((Number(infoJson.n_entries) || 0) > 1) return true;
  if (Array.isArray(infoJson.entries) && infoJson.entries.length > 1) return true;
  return false;
}

export function sanitizeId(raw) {
  return String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
}

export function extractUrlsFromText(text) {
  if (!text || typeof text !== 'string') return [];
  const matches = text.match(URL_REGEX) || [];
  const cleaned = [];
  for (const raw of matches) {
    let url = raw.replace(/[.,;!?]+$/g, '');
    // Trim unmatched trailing parentheses/brackets
    while (url.endsWith(')') && (url.match(/\(/g) || []).length < (url.match(/\)/g) || []).length) {
      url = url.slice(0, -1);
    }
    if (url.length >= 10) {
      cleaned.push(url);
    }
  }
  return cleaned;
}

export function collectLinks(description = '', comments = []) {
  const seen = new Map();

  for (const url of extractUrlsFromText(description)) {
    if (!seen.has(url)) {
      seen.set(url, { url, source: 'description' });
    }
  }

  for (const comment of comments) {
    for (const url of extractUrlsFromText(comment.text || '')) {
      if (!seen.has(url)) {
        seen.set(url, {
          url,
          source: 'comment',
          author: comment.author || null,
          likeCount: comment.likeCount ?? null,
        });
      }
    }
  }

  return Array.from(seen.values());
}

export async function probeMedia(filePath) {
  const res = await runProcess('ffprobe', [
    '-v',
    'error',
    '-show_format',
    '-show_streams',
    '-of',
    'json',
    filePath,
  ]);
  if (res.code !== 0) {
    throw new Error(`ffprobe başarısız oldu: ${res.stderr.trim()}`);
  }
  const parsed = JSON.parse(res.stdout || '{}');
  const streams = parsed.streams || [];
  const videoStream = streams.find((s) => s.codec_type === 'video') || null;
  const audioStream = streams.find((s) => s.codec_type === 'audio') || null;
  const durationSec = Number(parsed.format?.duration || videoStream?.duration || 0);

  return {
    durationSec: Number.isFinite(durationSec) ? Number(durationSec.toFixed(2)) : 0,
    width: videoStream?.width || null,
    height: videoStream?.height || null,
    videoCodec: videoStream?.codec_name || null,
    audioCodec: audioStream?.codec_name || null,
    hasAudio: Boolean(audioStream),
    hasVideo: Boolean(videoStream),
    fileSizeBytes: Number(parsed.format?.size || fs.statSync(filePath).size || 0),
  };
}

function platformPrefix(extractorKey = '') {
  const key = extractorKey.toLowerCase();
  if (key.includes('youtube')) return 'yt';
  if (key.includes('instagram')) return 'ig';
  if (key.includes('tiktok')) return 'tt';
  if (key.includes('twitter') || key === 'x') return 'x';
  return sanitizeId(key || 'vid').slice(0, 12) || 'vid';
}

export async function resolveVideoId(input, customVideoId = null, config = null) {
  if (customVideoId) {
    return sanitizeId(customVideoId);
  }

  if (!isUrl(input)) {
    const absPath = path.resolve(input);
    const base = path.basename(absPath, path.extname(absPath));
    const stat = fs.existsSync(absPath) ? fs.statSync(absPath) : null;
    const hash = crypto
      .createHash('sha1')
      .update(`${absPath}:${stat?.size || 0}:${stat?.mtimeMs || 0}`)
      .digest('hex')
      .slice(0, 8);
    const slug = sanitizeId(base).slice(0, 28) || 'video';
    return `local_${slug}_${hash}`;
  }

  const cookieArgs = buildYtDlpCookieArgs(config?.resolvedPaths?.rootDir, config);

  // Fast metadata probe to build deterministic platform_id
  const probe = await runProcess('yt-dlp', [
    ...cookieArgs,
    '--no-playlist',
    '--skip-download',
    '--print',
    '%(extractor_key)s|||%(id)s',
    input,
  ], { timeoutMs: 45000 });

  if (probe.code === 0 && probe.stdout.trim()) {
    const firstLine = probe.stdout.trim().split(/\r?\n/)[0];
    const [extractorKey, rawId] = firstLine.split('|||');
    if (rawId && rawId !== 'NA') {
      return sanitizeId(`${platformPrefix(extractorKey)}_${rawId}`);
    }
  }

  const hash = crypto.createHash('sha1').update(input).digest('hex').slice(0, 12);
  return `url_${hash}`;
}

export async function acquireLocalFile(filePath, videoDir, videoId) {
  const startedAt = Date.now();
  const absSource = path.resolve(filePath);
  if (!fs.existsSync(absSource)) {
    throw new Error(`Yerel video dosyası bulunamadı: ${absSource}`);
  }

  const ext = path.extname(absSource) || '.mp4';
  const targetVideo = path.join(videoDir, `video${ext.toLowerCase()}`);
  if (path.resolve(absSource) !== path.resolve(targetVideo)) {
    fs.copyFileSync(absSource, targetVideo);
  }

  const probe = await probeMedia(targetVideo);

  return {
    videoPath: targetVideo,
    infoJson: null,
    downloadDurationMs: Date.now() - startedAt,
    metadata: {
      videoId,
      sourceType: 'local_file',
      sourceInput: absSource,
      originalUrl: null,
      platform: 'local',
      title: path.basename(absSource, ext),
      description: '',
      channel: null,
      channelUrl: null,
      uploaderId: null,
      uploadDate: null,
      durationSec: probe.durationSec,
      viewCount: null,
      likeCount: null,
      commentCount: null,
      language: null,
      tags: [],
      topComments: [],
      links: [],
      media: probe,
    },
  };
}

function normalizeComments(rawComments, maxTopComments) {
  if (!Array.isArray(rawComments) || rawComments.length === 0) return [];
  return rawComments
    .filter((c) => c && typeof c.text === 'string' && c.text.trim().length > 0)
    .sort((a, b) => (Number(b.like_count) || 0) - (Number(a.like_count) || 0))
    .slice(0, maxTopComments)
    .map((c) => ({
      author: c.author || null,
      text: c.text.trim(),
      likeCount: Number(c.like_count) || 0,
      isPinned: Boolean(c.is_pinned),
    }));
}

function findDownloadedVideo(videoDir) {
  const entries = fs.readdirSync(videoDir);
  const mediaExts = new Set(['.mp4', '.mkv', '.webm', '.mov', '.m4v']);
  const candidates = entries
    .filter((f) => f.startsWith('video.') && mediaExts.has(path.extname(f).toLowerCase()))
    .map((f) => path.join(videoDir, f));
  if (candidates.length === 0) return null;
  candidates.sort((a, b) => fs.statSync(b).size - fs.statSync(a).size);
  return candidates[0];
}

export async function acquireUrlVideo(url, videoDir, videoId, config, onProgress = null) {
  const startedAt = Date.now();
  const outputTemplate = path.join(videoDir, 'video.%(ext)s');
  const maxComments = config.comments?.maxTopComments ?? 15;
  const isYoutube = /(?:youtube\.com|youtu\.be)/i.test(url);
  const cookieArgs = buildYtDlpCookieArgs(config?.resolvedPaths?.rootDir, config);

  const baseArgs = [
    ...cookieArgs,
    '--no-playlist',
    '--no-warnings',
    '--newline',
    '-f',
    'bestvideo[height<=1080][ext=mp4]+bestaudio[ext=m4a]/best[height<=1080][ext=mp4]/best[height<=1080]/best',
    '--merge-output-format',
    'mp4',
    '--write-info-json',
    '-o',
    outputTemplate,
  ];

  if (config.subtitles?.enabled !== false) {
    const langSpec = (config.subtitles?.preferredLanguages || ['tr', 'en'])
      .flatMap((l) => [`${l}.*`, l])
      .join(',');
    baseArgs.push('--write-subs', '--write-auto-subs', '--sub-langs', langSpec, '--sub-format', 'vtt/srt/best');
  }

  const withCommentsArgs = [...baseArgs];
  if (isYoutube && maxComments > 0) {
    withCommentsArgs.push(
      '--write-comments',
      '--extractor-args',
      `youtube:max_comments=${maxComments},all,0,0;comment_sort=top`
    );
  }
  withCommentsArgs.push(url);

  const handleLine = (line) => {
    if (!onProgress) return;
    const match = line.match(/\[download\]\s+(\d+(?:\.\d+)?)%/);
    if (match) {
      onProgress(Number(match[1]));
    }
  };

  let res = await runProcess('yt-dlp', withCommentsArgs, {
    timeoutMs: 300000,
    onStdoutLine: handleLine,
  });

  // Fallback without comments/subtitles if platform rejects them (skip retry on cookie lock, firewall block, or photo/carousel posts)
  const firstRawMsg = res.stderr.trim() || res.stdout.trim();
  if (
    res.code !== 0 &&
    !isWindowsCookieLockError(firstRawMsg) &&
    !isSocketPermissionError(firstRawMsg) &&
    !isNoVideoFormatError(firstRawMsg)
  ) {
    const fallbackArgs = [
      ...cookieArgs,
      '--no-playlist',
      '--no-warnings',
      '--newline',
      '-f',
      'bestvideo[height<=1080]+bestaudio/best[height<=1080]/best',
      '--merge-output-format',
      'mp4',
      '--write-info-json',
      '-o',
      outputTemplate,
      url,
    ];
    res = await runProcess('yt-dlp', fallbackArgs, {
      timeoutMs: 300000,
      onStdoutLine: handleLine,
    });
  }

  const videoPath = findDownloadedVideo(videoDir);
  if (res.code !== 0 || !videoPath) {
    const rawMsg = res.stderr.trim() || res.stdout.trim();
    if (isWindowsCookieLockError(rawMsg)) {
      const err = new Error(WINDOWS_COOKIE_LOCK_MESSAGE);
      err.code = 'COOKIE_LOCK_ERROR';
      err.rawOutput = rawMsg;
      throw err;
    }
    if (isSocketPermissionError(rawMsg)) {
      const err = new Error(SOCKET_PERMISSION_BLOCKED_MESSAGE);
      err.code = 'NETWORK_BLOCKED';
      err.rawOutput = rawMsg;
      throw err;
    }
    if (isNoVideoFormatError(rawMsg)) {
      const err = new Error('Bu gönderide video akışı bulunamadı (fotoğraf veya kaydırmalı slayt olabilir).');
      err.code = 'NO_VIDEO_FORMATS';
      err.rawOutput = rawMsg;
      throw err;
    }
    if (/login required|private|sign in|cookies|rate-limit|403|404|not found|unavailable|empty media response/i.test(rawMsg)) {
      const err = new Error('Bu bağlantı gizli hesaba ait, silinmiş veya oturum gerektirdiği için indirilemedi.');
      err.code = 'MEDIA_UNAVAILABLE';
      err.rawOutput = rawMsg;
      throw err;
    }
    const err = new Error(`Video indirilemedi (kod ${res.code}).`);
    err.code = 'YTDLP_ERROR';
    err.rawOutput = rawMsg;
    throw err;
  }

  const infoPath = path.join(videoDir, 'video.info.json');
  let infoJson = null;
  if (fs.existsSync(infoPath)) {
    try {
      infoJson = JSON.parse(fs.readFileSync(infoPath, 'utf8'));
    } catch {
      infoJson = null;
    }
  }

  // Multi-slide Instagram carousel (mixed photo + video or multiple slides) -> route to carousel pipeline
  if (isInstagramPostUrl(url) && isInstagramCarouselInfo(infoJson)) {
    const err = new Error('Çoklu slayt içeren Instagram gönderisi algılandı; slayt hattına geçiliyor.');
    err.code = 'INSTAGRAM_CAROUSEL';
    err.infoJson = infoJson;
    throw err;
  }

  const probe = await probeMedia(videoPath);
  const topComments = normalizeComments(infoJson?.comments, maxComments);
  const description = infoJson?.description || '';
  const links = collectLinks(description, topComments);

  return {
    videoPath,
    infoJson,
    downloadDurationMs: Date.now() - startedAt,
    metadata: {
      videoId,
      sourceType: 'url',
      sourceInput: url,
      originalUrl: infoJson?.webpage_url || url,
      platform: infoJson?.extractor_key || infoJson?.extractor || 'unknown',
      title: infoJson?.title || infoJson?.fulltitle || videoId,
      description,
      channel: infoJson?.channel || infoJson?.uploader || null,
      channelUrl: infoJson?.channel_url || infoJson?.uploader_url || null,
      uploaderId: infoJson?.uploader_id || null,
      uploadDate: infoJson?.upload_date || null,
      durationSec: infoJson?.duration || probe.durationSec,
      viewCount: infoJson?.view_count ?? null,
      likeCount: infoJson?.like_count ?? null,
      commentCount: infoJson?.comment_count ?? null,
      language: infoJson?.language || null,
      tags: Array.isArray(infoJson?.tags) ? infoJson.tags.slice(0, 25) : [],
      topComments,
      links,
      media: probe,
    },
  };
}
