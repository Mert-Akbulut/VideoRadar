import fs from 'node:fs';
import path from 'node:path';
import { parseHTML } from 'linkedom';
import { runProcess } from './exec.mjs';
import { StatusTracker } from './status.mjs';
import { collectLinks, probeMedia, sanitizeId } from './media.mjs';
import { transcribeWithAsr } from './asr/index.mjs';
import { buildContactSheet } from './keyframes.mjs';
import { findLocalChromiumExecutable } from './article.mjs';
import { fetchWithSafeRedirects } from './url-safety.mjs';
import {
  buildYtDlpCookieArgs,
  getCookieSettings,
  isWindowsCookieLockError,
  loadPlaywrightCookiesFromFile,
  WINDOWS_COOKIE_LOCK_MESSAGE,
} from './cookies.mjs';

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

export const MAX_CAROUSEL_SLIDES = 15;
export const INSTAGRAM_CAROUSEL_LOGIN_WALL_MESSAGE =
  "Instagram bu kaydırmalı gönderi için oturum istiyor; Ayarlar → Entegrasyonlar'dan cookies.txt ekleyin";

const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const VIDEO_EXTS = new Set(['.mp4', '.mov', '.webm', '.mkv', '.m4v']);

const LOGIN_WALL_RE =
  /login required|redirect to login|accounts\/login|not logged in|http error 401|401 unauthorized|403 forbidden|429 too many|please wait a few minutes|checkpoint_required|rate-?limit|cookies|sign in|log in to instagram|giriş yap|oturum|private|gizli hesap|empty media response|unable to retrieve|authentication/i;

let cachedGalleryDlCmd = undefined;

export function extractInstagramShortcode(url) {
  const match = String(url || '').match(/instagram\.com\/(?:p|reel|reels)\/([A-Za-z0-9_-]+)/i);
  return match ? match[1] : null;
}

export function isInstagramLoginWallText(rawText) {
  return LOGIN_WALL_RE.test(String(rawText || ''));
}

export function classifyCarouselFailure({ cookieLock = false, loginWall = false, rawError = '', hasCookies = false } = {}) {
  if (cookieLock || isWindowsCookieLockError(rawError)) {
    const err = new Error(WINDOWS_COOKIE_LOCK_MESSAGE);
    err.code = 'COOKIE_LOCK_ERROR';
    err.rawOutput = rawError;
    return err;
  }
  if (loginWall || isInstagramLoginWallText(rawError) || !hasCookies) {
    const err = new Error(INSTAGRAM_CAROUSEL_LOGIN_WALL_MESSAGE);
    err.code = 'INSTAGRAM_LOGIN_WALL';
    err.rawOutput = rawError;
    return err;
  }
  const err = new Error(
    'Bu Instagram kaydırmalı gönderisindeki slaytlar indirilemedi (gönderi silinmiş, gizli veya geçici olarak kısıtlı olabilir).'
  );
  err.code = 'CAROUSEL_EXTRACTION_FAILED';
  err.rawOutput = rawError;
  return err;
}

export async function detectGalleryDlCommand({ forceRefresh = false } = {}) {
  if (!forceRefresh && cachedGalleryDlCmd !== undefined) {
    return cachedGalleryDlCmd;
  }

  // 1. Direct gallery-dl binary on PATH
  try {
    const res = await runProcess('gallery-dl', ['--version'], { timeoutMs: 5000 });
    if (res.code === 0) {
      cachedGalleryDlCmd = {
        command: 'gallery-dl',
        prefixArgs: [],
        label: 'gallery-dl',
        version: (res.stdout || '').trim().split(/\r?\n/)[0] || null,
      };
      return cachedGalleryDlCmd;
    }
  } catch {
    // gallery-dl not installed directly
  }

  // 2. uvx gallery-dl fallback
  const uvxCmd = process.platform === 'win32' ? 'uvx.exe' : 'uvx';
  try {
    const res = await runProcess(uvxCmd, ['--version'], { timeoutMs: 5000 });
    if (res.code === 0) {
      cachedGalleryDlCmd = {
        command: uvxCmd,
        prefixArgs: ['gallery-dl'],
        label: 'uvx gallery-dl',
        version: (res.stdout || '').trim().split(/\r?\n/)[0] || null,
      };
      return cachedGalleryDlCmd;
    }
  } catch {
    // uvx not available
  }

  cachedGalleryDlCmd = null;
  return null;
}

function unescapeJsonString(str) {
  try {
    return JSON.parse(`"${str.replace(/"/g, '\\"')}"`);
  } catch {
    return str
      .replace(/\\u0026/g, '&')
      .replace(/\\\//g, '/')
      .replace(/\\n/g, '\n');
  }
}

function normalizeImageKey(url) {
  try {
    const u = new URL(url);
    return `${u.hostname}${u.pathname}`;
  } catch {
    return url;
  }
}

function pushUniqueMediaUrl(list, seen, rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return;
  const clean = rawUrl.replace(/&amp;/g, '&').trim();
  if (!/^https?:\/\//i.test(clean)) return;
  if (/profile_pic|s150x150|s320x320|static\.cdninstagram\.com\/rsrc/i.test(clean)) return;
  const key = normalizeImageKey(clean);
  if (seen.has(key)) return;
  seen.add(key);
  list.push(clean);
}

function naturalFileSort(a, b) {
  return path.basename(a).localeCompare(path.basename(b), undefined, {
    numeric: true,
    sensitivity: 'base',
  });
}

function parseGalleryDlMetadata(gdlDir) {
  let caption = '';
  let author = null;

  if (!fs.existsSync(gdlDir)) return { caption, author };

  const jsonFiles = fs
    .readdirSync(gdlDir)
    .filter((f) => f.toLowerCase().endsWith('.json'))
    .sort(naturalFileSort);

  for (const file of jsonFiles) {
    try {
      const data = JSON.parse(fs.readFileSync(path.join(gdlDir, file), 'utf8'));
      const candidateCaption =
        data?.description ||
        data?.caption ||
        data?.post_caption ||
        data?.edge_media_to_caption?.edges?.[0]?.node?.text ||
        '';
      if (typeof candidateCaption === 'string' && candidateCaption.trim().length > caption.length) {
        caption = candidateCaption.trim();
      }
      const candidateAuthor =
        data?.username ||
        data?.owner?.username ||
        data?.user?.username ||
        data?.fullname ||
        null;
      if (!author && typeof candidateAuthor === 'string' && candidateAuthor.trim()) {
        author = candidateAuthor.trim().replace(/^@/, '');
      }
    } catch {
      // ignore malformed metadata json
    }
  }

  return { caption, author };
}

async function extractViaGalleryDl(url, gdlDir, config) {
  const gdl = await detectGalleryDlCommand();
  if (!gdl) {
    return {
      available: false,
      usedLabel: null,
      mediaFiles: [],
      caption: '',
      author: null,
      loginWall: false,
      cookieLock: false,
      rawError: 'gallery-dl veya uvx bulunamadı.',
    };
  }

  fs.rmSync(gdlDir, { recursive: true, force: true });
  fs.mkdirSync(gdlDir, { recursive: true });

  const cookieArgs = buildYtDlpCookieArgs(config?.resolvedPaths?.rootDir, config);
  const args = [
    ...gdl.prefixArgs,
    ...cookieArgs,
    '--no-part',
    '--write-info-json',
    '--write-metadata',
    '--range',
    `1-${MAX_CAROUSEL_SLIDES}`,
    '-D',
    gdlDir,
    url,
  ];

  let res;
  try {
    res = await runProcess(gdl.command, args, { timeoutMs: 90000 });
  } catch (err) {
    return {
      available: true,
      usedLabel: gdl.label,
      mediaFiles: [],
      caption: '',
      author: null,
      loginWall: false,
      cookieLock: false,
      rawError: err.message || String(err),
    };
  }

  const combined = `${res.stderr || ''}\n${res.stdout || ''}`.trim();
  const cookieLock = isWindowsCookieLockError(combined);
  const { caption, author } = parseGalleryDlMetadata(gdlDir);

  const entries = fs.existsSync(gdlDir)
    ? fs
        .readdirSync(gdlDir)
        .map((f) => path.join(gdlDir, f))
        .filter((full) => {
          try {
            return fs.statSync(full).isFile();
          } catch {
            return false;
          }
        })
        .sort(naturalFileSort)
    : [];

  const mediaFiles = [];
  for (const full of entries) {
    const ext = path.extname(full).toLowerCase();
    if (IMAGE_EXTS.has(ext)) {
      mediaFiles.push({ kind: 'image', filePath: full });
    } else if (VIDEO_EXTS.has(ext)) {
      mediaFiles.push({ kind: 'video', filePath: full });
    }
  }

  const loginWall = mediaFiles.length === 0 && isInstagramLoginWallText(combined);

  return {
    available: true,
    usedLabel: gdl.label,
    mediaFiles: mediaFiles.slice(0, MAX_CAROUSEL_SLIDES),
    caption,
    author,
    loginWall,
    cookieLock,
    rawError: res.code !== 0 ? combined : '',
  };
}

function parseEmbedHtml(html) {
  const images = [];
  const videos = [];
  const seenImg = new Set();
  const seenVid = new Set();
  let caption = '';
  let author = null;

  const contextMatch = html.match(/"contextJSON"\s*:\s*"((?:\\.|[^"\\])+)"/);
  if (contextMatch) {
    try {
      const innerJsonStr = JSON.parse(`"${contextMatch[1]}"`);
      const ctx = JSON.parse(innerJsonStr);
      const media = ctx?.context?.media || ctx?.media || null;
      if (media) {
        author = media.owner?.username || null;
        const captionEdge = media.edge_media_to_caption?.edges?.[0]?.node?.text;
        if (captionEdge) caption = captionEdge;

        const children = media.edge_sidecar_to_children?.edges || [];
        if (children.length > 0) {
          for (const edge of children) {
            const node = edge?.node;
            pushUniqueMediaUrl(images, seenImg, node?.display_url);
            if (node?.video_url) pushUniqueMediaUrl(videos, seenVid, node.video_url);
          }
        } else {
          pushUniqueMediaUrl(images, seenImg, media.display_url);
          if (media.video_url) pushUniqueMediaUrl(videos, seenVid, media.video_url);
        }
      }
    } catch {
      // Fall through to regex/DOM extraction
    }
  }

  if (images.length === 0) {
    const regex = /"display_url"\s*:\s*"(https?:\\\/\\\/[^"]+)"/g;
    let m;
    while ((m = regex.exec(html)) !== null) {
      pushUniqueMediaUrl(images, seenImg, unescapeJsonString(m[1]));
    }
  }

  const { document } = parseHTML(html);
  if (!author) {
    const userEl = document.querySelector('.UsernameText') || document.querySelector('a.Username');
    if (userEl?.textContent?.trim()) author = userEl.textContent.trim().replace(/^@/, '');
  }
  if (!caption) {
    const capEl = document.querySelector('.Caption');
    if (capEl) {
      for (const n of capEl.querySelectorAll('.CaptionUsername, .CaptionComments, a.CaptionUsername')) {
        n.remove();
      }
      caption = (capEl.textContent || '').replace(/\s+/g, ' ').trim();
    }
  }
  for (const img of document.querySelectorAll('img.EmbeddedMediaImage, img[src*="cdninstagram"], img[src*="fbcdn"]')) {
    pushUniqueMediaUrl(images, seenImg, img.getAttribute('src'));
  }

  return { images, videos, caption, author };
}

async function fetchViaEmbed(shortcode) {
  const embedUrl = `https://www.instagram.com/p/${shortcode}/embed/captioned/`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(embedUrl, {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'text/html,application/xhtml+xml',
        'Accept-Language': 'tr-TR,tr;q=0.9,en-US;q=0.8,en;q=0.7',
      },
      redirect: 'follow',
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return { images: [], videos: [], caption: '', author: null, loginWall: res.status === 401 || res.status === 403 };
    const html = await res.text();
    const parsed = parseEmbedHtml(html);
    const loginWall = parsed.images.length === 0 && /accounts\/login|log in to instagram|giriş yap/i.test(html);
    return { ...parsed, loginWall };
  } catch {
    clearTimeout(timer);
    return { images: [], videos: [], caption: '', author: null, loginWall: false };
  }
}

async function extractViaPlaywrightCarousel(url, shortcode, config = null) {
  const executablePath = findLocalChromiumExecutable();
  if (!executablePath) {
    return { images: [], videos: [], caption: '', author: null, loginWall: false, usedCookies: false };
  }

  const { chromium } = await import('playwright-core');
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ['--disable-gpu', '--no-sandbox'],
  });

  const images = [];
  const videos = [];
  const seenImg = new Set();
  const seenVid = new Set();
  let caption = '';
  let author = null;
  let loginWall = false;
  let usedCookies = false;

  try {
    const context = await browser.newContext({
      userAgent: USER_AGENT,
      locale: 'tr-TR',
      viewport: { width: 1280, height: 900 },
    });

    const igCookies = loadPlaywrightCookiesFromFile(
      ['instagram.com'],
      config?.resolvedPaths?.rootDir,
      config,
      { ignoreMode: true }
    );
    if (igCookies.length > 0) {
      await context.addCookies(igCookies).catch(() => {});
      usedCookies = true;
    }

    const page = await context.newPage();

    // With cookies, full post URL yields highest-res slides + full caption; without cookies, try embed first
    const embedUrl = `https://www.instagram.com/p/${shortcode}/embed/captioned/`;
    const targets = usedCookies ? [url, embedUrl] : [embedUrl, url];

    for (const targetUrl of targets) {
      try {
        await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 22000 });
        await page.waitForTimeout(1600);

        const currentUrl = page.url();
        const isLoginPage = await page.evaluate(() => {
          const hasLoginInput = Boolean(document.querySelector('input[name="username"], input[name="password"]'));
          const bodyText = (document.body?.innerText || '').slice(0, 1200);
          return hasLoginInput && /log in|giriş yap|instagram/i.test(bodyText);
        });
        if (/\/accounts\/login/i.test(currentUrl) || isLoginPage) {
          loginWall = true;
          continue;
        }

        // Dismiss optional cookie/login popups if present
        await page
          .evaluate(() => {
            const closeBtn = document
              .querySelector('svg[aria-label="Close"], svg[aria-label="Kapat"]')
              ?.closest('button, [role="button"]');
            if (closeBtn) closeBtn.click();
          })
          .catch(() => {});

        const metaInfo = await page.evaluate(() => {
          const ogDesc = document.querySelector('meta[property="og:description"]')?.getAttribute('content') || '';
          const capEl = document.querySelector('.Caption');
          const h1Text = document.querySelector('article h1')?.textContent?.trim() || '';
          const userEl = document.querySelector('.UsernameText, article header a');
          return {
            caption: h1Text || capEl?.textContent?.trim() || ogDesc || '',
            author: userEl?.textContent?.trim()?.replace(/^@/, '') || null,
          };
        });

        if (metaInfo.caption && metaInfo.caption.length > caption.length) {
          caption = metaInfo.caption.replace(/\s+/g, ' ').trim();
        }
        if (!author && metaInfo.author) author = metaInfo.author;

        // Step through Next / Sonraki arrows up to MAX_CAROUSEL_SLIDES (15)
        for (let step = 0; step < MAX_CAROUSEL_SLIDES; step++) {
          const mediaOnSlide = await page.evaluate(() => {
            function pickBestSrc(img) {
              const srcset = img.getAttribute('srcset') || '';
              if (srcset) {
                let bestUrl = '';
                let bestW = 0;
                for (const part of srcset.split(',')) {
                  const tokens = part.trim().split(/\s+/);
                  if (tokens.length >= 2) {
                    const w = parseInt(tokens[1], 10) || 0;
                    if (w > bestW) {
                      bestW = w;
                      bestUrl = tokens[0];
                    }
                  }
                }
                if (bestUrl) return bestUrl;
              }
              return img.currentSrc || img.src || '';
            }

            const imgs = Array.from(document.querySelectorAll('img'))
              .filter((img) => {
                const rect = img.getBoundingClientRect();
                return rect.width >= 220 && rect.height >= 220 && (img.currentSrc || img.src);
              })
              .map(pickBestSrc)
              .filter(Boolean);

            const vids = Array.from(document.querySelectorAll('video'))
              .map((v) => v.currentSrc || v.src || v.querySelector('source')?.src || '')
              .filter((s) => /^https?:\/\//i.test(s));

            return { imgs, vids };
          });

          for (const src of mediaOnSlide.imgs) {
            pushUniqueMediaUrl(images, seenImg, src);
          }
          for (const src of mediaOnSlide.vids) {
            pushUniqueMediaUrl(videos, seenVid, src);
          }

          if (images.length + videos.length >= MAX_CAROUSEL_SLIDES) break;

          const clickedNext = await page.evaluate(() => {
            const selectors = [
              'button[aria-label="Next"]',
              'button[aria-label="Sonraki"]',
              'button[aria-label="İleri"]',
              'button.NextButton',
              '.coreSpriteRightChevron',
              '[role="button"][aria-label="Next"]',
              '[role="button"][aria-label="Sonraki"]',
              '[role="button"][aria-label="İleri"]',
            ];
            for (const sel of selectors) {
              const btn = document.querySelector(sel);
              if (btn && !btn.disabled) {
                const rect = btn.getBoundingClientRect();
                if (rect.width > 0 && rect.height > 0) {
                  btn.click();
                  return true;
                }
              }
            }
            return false;
          });

          if (!clickedNext) break;
          await page.waitForTimeout(600);
        }

        if (images.length >= 2) break;
      } catch {
        // Try next target
      }
    }
  } finally {
    await browser.close();
  }

  return {
    images: images.slice(0, MAX_CAROUSEL_SLIDES),
    videos: videos.slice(0, MAX_CAROUSEL_SLIDES),
    caption,
    author,
    loginWall: loginWall && images.length === 0 && videos.length === 0,
    usedCookies,
  };
}

async function convertImageToJpg(srcPath, destJpgPath) {
  const ext = path.extname(srcPath).toLowerCase();
  if (ext === '.jpg' || ext === '.jpeg') {
    fs.copyFileSync(srcPath, destJpgPath);
    return destJpgPath;
  }
  try {
    const res = await runProcess(
      'ffmpeg',
      ['-hide_banner', '-loglevel', 'error', '-y', '-i', srcPath, '-q:v', '2', destJpgPath],
      { timeoutMs: 20000 }
    );
    if (res.code === 0 && fs.existsSync(destJpgPath) && fs.statSync(destJpgPath).size > 512) {
      return destJpgPath;
    }
  } catch {
    // fallback below
  }
  const fallbackPath = destJpgPath.replace(/\.jpg$/i, ext || '.jpg');
  fs.copyFileSync(srcPath, fallbackPath);
  return fallbackPath;
}

async function extractVideoPosterToJpg(videoPath, destJpgPath) {
  try {
    const res = await runProcess(
      'ffmpeg',
      ['-hide_banner', '-loglevel', 'error', '-y', '-ss', '0.5', '-i', videoPath, '-frames:v', '1', '-q:v', '2', destJpgPath],
      { timeoutMs: 25000 }
    );
    if (res.code === 0 && fs.existsSync(destJpgPath) && fs.statSync(destJpgPath).size > 512) {
      return destJpgPath;
    }
    // Retry at 0s for very short clips
    const retry = await runProcess(
      'ffmpeg',
      ['-hide_banner', '-loglevel', 'error', '-y', '-i', videoPath, '-frames:v', '1', '-q:v', '2', destJpgPath],
      { timeoutMs: 25000 }
    );
    if (retry.code === 0 && fs.existsSync(destJpgPath) && fs.statSync(destJpgPath).size > 512) {
      return destJpgPath;
    }
  } catch {
    // ignore poster failure
  }
  return null;
}

function clearOldSlides(framesDir) {
  if (!fs.existsSync(framesDir)) return;
  for (const name of fs.readdirSync(framesDir)) {
    if (/^(?:slide|frame)_\d+\.(?:jpg|jpeg|png|webp)$/i.test(name)) {
      try {
        fs.unlinkSync(path.join(framesDir, name));
      } catch {
        // ignore
      }
    }
  }
}

export async function organizeSlidesToFrames(localMediaFiles, framesDir) {
  fs.mkdirSync(framesDir, { recursive: true });
  clearOldSlides(framesDir);

  const saved = [];
  const videoSlides = [];
  const limited = localMediaFiles.slice(0, MAX_CAROUSEL_SLIDES);

  for (const item of limited) {
    const idx = saved.length + 1;
    const baseName = `slide_${String(idx).padStart(2, '0')}.jpg`;
    const targetPath = path.join(framesDir, baseName);

    if (item.kind === 'image') {
      const outPath = await convertImageToJpg(item.filePath, targetPath);
      const outName = path.basename(outPath);
      saved.push({
        index: idx,
        file: `frames/${outName}`,
        absPath: outPath,
        timestampSec: 0,
        timestampLabel: `Slayt ${idx}`,
        source: 'instagram-carousel',
      });
    } else if (item.kind === 'video') {
      videoSlides.push({ index: idx, filePath: item.filePath });
      const outPath = await extractVideoPosterToJpg(item.filePath, targetPath);
      if (outPath) {
        saved.push({
          index: idx,
          file: `frames/${path.basename(outPath)}`,
          absPath: outPath,
          timestampSec: 0,
          timestampLabel: `Slayt ${idx} (Video)`,
          source: 'instagram-carousel-video',
        });
      }
    }
  }

  return { savedFrames: saved, videoSlides };
}

async function downloadRemoteMediaToTemp(imageUrls, videoUrls, tempDir) {
  fs.rmSync(tempDir, { recursive: true, force: true });
  fs.mkdirSync(tempDir, { recursive: true });

  const downloaded = [];
  const imgLimit = Math.min(imageUrls.length, MAX_CAROUSEL_SLIDES);

  for (let i = 0; i < imgLimit; i++) {
    const imgUrl = imageUrls[i];
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 14000);
    try {
      const { response: res } = await fetchWithSafeRedirects(imgUrl, {
        headers: { 'User-Agent': USER_AGENT, Referer: 'https://www.instagram.com/' },
        signal: controller.signal,
      });
      if (!res.ok) continue;

      const ctype = (res.headers.get('content-type') || '').toLowerCase();
      if (!ctype.includes('image/')) continue;
      const ext = ctype.includes('png') ? '.png' : ctype.includes('webp') ? '.webp' : '.jpg';
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 2048 || buf.length > 20 * 1024 * 1024) continue;

      const filePath = path.join(tempDir, `remote_img_${String(i + 1).padStart(2, '0')}${ext}`);
      fs.writeFileSync(filePath, buf);
      downloaded.push({ kind: 'image', filePath });
    } catch {
      // skip failed image
    } finally {
      clearTimeout(timer);
    }
  }

  const vidLimit = Math.min(videoUrls.length, Math.max(0, MAX_CAROUSEL_SLIDES - downloaded.length));
  for (let i = 0; i < vidLimit; i++) {
    const vidUrl = videoUrls[i];
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25000);
    try {
      const { response: res } = await fetchWithSafeRedirects(vidUrl, {
        headers: { 'User-Agent': USER_AGENT, Referer: 'https://www.instagram.com/' },
        signal: controller.signal,
      });
      if (!res.ok) continue;

      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 8192 || buf.length > 150 * 1024 * 1024) continue;

      const filePath = path.join(tempDir, `remote_vid_${String(i + 1).padStart(2, '0')}.mp4`);
      fs.writeFileSync(filePath, buf);
      downloaded.push({ kind: 'video', filePath });
    } catch {
      // skip failed video
    } finally {
      clearTimeout(timer);
    }
  }

  return downloaded;
}

async function transcribeMixedVideoSlides(videoSlides, itemDir, config, tracker) {
  const audioSlides = [];
  for (const slide of videoSlides) {
    try {
      const probe = await probeMedia(slide.filePath);
      if (probe.hasAudio) {
        audioSlides.push({ ...slide, probe });
      }
    } catch {
      // ignore unprobeable slide
    }
  }

  if (audioSlides.length === 0) {
    return null;
  }

  const providerName = config.asr?.provider || 'ffmpeg-whisper';
  tracker.update(
    'transcribing',
    52,
    `Karışık slayt (${audioSlides.length} sesli video) ${providerName} ile çözülüyor...`
  );

  const startedAt = Date.now();
  const texts = [];
  let lastMeta = null;
  let totalSegments = 0;

  for (const slide of audioSlides) {
    const res = await transcribeWithAsr({
      videoPath: slide.filePath,
      videoDir: itemDir,
      config,
      hasAudio: true,
    });
    lastMeta = res;
    totalSegments += Number(res.segmentCount) || 0;
    const cleaned = String(res.text || '').trim();
    if (cleaned) {
      texts.push(audioSlides.length > 1 ? `[Slayt ${slide.index}]\n${cleaned}` : cleaned);
    }
  }

  const mergedText = texts.join('\n\n');
  const durationMs = Date.now() - startedAt;
  const transcriptPath = path.join(itemDir, 'transcript.txt');
  fs.writeFileSync(transcriptPath, `${mergedText}\n`, 'utf8');

  tracker.completeStage('transcribing', durationMs, {
    engine: lastMeta?.engine || providerName,
    language: lastMeta?.language || null,
    segmentCount: totalSegments,
  });

  return {
    transcriptPath,
    transcription: {
      engine: lastMeta?.engine || providerName,
      label: `Karışık Slayt (${audioSlides.length} sesli video)`,
      provider: lastMeta?.provider || providerName,
      model: lastMeta?.model || config.asr?.model || null,
      device: lastMeta?.device || 'auto',
      language: lastMeta?.language || null,
      translated: Boolean(lastMeta?.translated),
      durationMs,
      segmentCount: totalSegments,
      charCount: mergedText.length,
      fallbackReason: lastMeta?.fallbackReason || null,
    },
  };
}

export async function runInstagramCarouselExtraction(url, config, opts = {}) {
  const startedAt = Date.now();
  const shortcode = extractInstagramShortcode(url);
  if (!shortcode) {
    throw new Error('Geçersiz Instagram gönderi bağlantısı.');
  }

  const inboxDir = config.resolvedPaths.inboxDir;
  fs.mkdirSync(inboxDir, { recursive: true });

  const videoId = opts.videoId ? sanitizeId(opts.videoId) : sanitizeId(`ig_${shortcode}`);
  const itemDir = path.join(inboxDir, videoId);
  fs.mkdirSync(itemDir, { recursive: true });

  const tracker = new StatusTracker(itemDir, videoId, url);
  const gdlDir = path.join(itemDir, '_gdl_tmp');
  const pwTempDir = path.join(itemDir, '_pw_tmp');

  try {
    const cookieSettings = getCookieSettings(config?.resolvedPaths?.rootDir, config);
    const hasCookies =
      (cookieSettings.mode === 'file' && cookieSettings.hasCookiesFile) ||
      cookieSettings.mode === 'browser' ||
      cookieSettings.hasCookiesFile;

    tracker.update('downloading', 18, 'Instagram kaydırmalı gönderi algılandı; slaytlar indiriliyor...');

    let localMediaFiles = [];
    let caption = '';
    let author = null;
    let extractorUsed = 'none';
    let loginWallDetected = false;
    let cookieLockDetected = false;
    let lastRawError = '';

    // ------------------------------------------------------------------
    // Layer 1 (Primary): gallery-dl or uvx gallery-dl
    // ------------------------------------------------------------------
    const gdlRes = await extractViaGalleryDl(url, gdlDir, config);
    if (gdlRes.cookieLock) {
      cookieLockDetected = true;
      lastRawError = gdlRes.rawError;
    }
    if (gdlRes.loginWall) {
      loginWallDetected = true;
      lastRawError = gdlRes.rawError;
    }
    if (gdlRes.caption) caption = gdlRes.caption;
    if (gdlRes.author) author = gdlRes.author;

    if (gdlRes.mediaFiles.length > 0) {
      localMediaFiles = gdlRes.mediaFiles;
      extractorUsed = gdlRes.usedLabel || 'gallery-dl';
    } else {
      if (gdlRes.rawError) lastRawError = gdlRes.rawError;

      // ------------------------------------------------------------------
      // Layer 2 (Fallback): Embed fast-path + Playwright Next-arrow walker
      // ------------------------------------------------------------------
      tracker.update(
        'downloading',
        32,
        gdlRes.available
          ? 'gallery-dl slayt alamadı; Playwright yedeği ile gönderi açılıyor...'
          : 'Playwright ile kaydırmalı gönderi slaytları taranıyor...'
      );

      let collectedImages = [];
      let collectedVideos = [];
      const seenImg = new Set();
      const seenVid = new Set();

      const embedRes = await fetchViaEmbed(shortcode);
      for (const img of embedRes.images) pushUniqueMediaUrl(collectedImages, seenImg, img);
      for (const vid of embedRes.videos) pushUniqueMediaUrl(collectedVideos, seenVid, vid);
      if (embedRes.caption.length > caption.length) caption = embedRes.caption;
      if (!author && embedRes.author) author = embedRes.author;
      if (embedRes.loginWall) loginWallDetected = true;

      if (collectedImages.length < 2) {
        const pwRes = await extractViaPlaywrightCarousel(url, shortcode, config);
        for (const img of pwRes.images) pushUniqueMediaUrl(collectedImages, seenImg, img);
        for (const vid of pwRes.videos) pushUniqueMediaUrl(collectedVideos, seenVid, vid);
        if (pwRes.caption.length > caption.length) caption = pwRes.caption;
        if (!author && pwRes.author) author = pwRes.author;
        if (pwRes.loginWall) loginWallDetected = true;
        if (pwRes.images.length > 0 || pwRes.videos.length > 0) {
          extractorUsed = 'playwright-carousel';
        }
      } else {
        extractorUsed = 'instagram-embed';
      }

      if (collectedImages.length > 0 || collectedVideos.length > 0) {
        localMediaFiles = await downloadRemoteMediaToTemp(collectedImages, collectedVideos, pwTempDir);
      }
    }

    if (localMediaFiles.length === 0 && !caption) {
      throw classifyCarouselFailure({
        cookieLock: cookieLockDetected,
        loginWall: loginWallDetected,
        rawError: lastRawError,
        hasCookies,
      });
    }

    // Organize slides sequentially as frames/slide_01.jpg, slide_02.jpg...
    tracker.update('keyframes', 44, `${localMediaFiles.length} slayt düzenleniyor (frames/slide_XX.jpg)...`);
    const framesDir = path.join(itemDir, 'frames');
    const { savedFrames, videoSlides } = await organizeSlidesToFrames(localMediaFiles, framesDir);

    if (savedFrames.length === 0 && !caption) {
      throw classifyCarouselFailure({
        cookieLock: cookieLockDetected,
        loginWall: loginWallDetected,
        rawError: lastRawError,
        hasCookies,
      });
    }

    // Mixed carousel (photo + video) -> run Whisper on audio video slides; photo-only -> cleanly skip Whisper
    let mixedTranscript = null;
    if (videoSlides.length > 0) {
      mixedTranscript = await transcribeMixedVideoSlides(videoSlides, itemDir, config, tracker);
    }

    if (!mixedTranscript) {
      tracker.update('transcribing', 58, 'Transkript: Atlandı (Görsel Slayt)');
      tracker.completeStage('transcribing', 0, {
        engine: 'skipped-image-carousel',
        reason: 'Görsel slayt (ses akışı yok)',
      });
    }

    // Build contact_sheet.jpg preview grid
    tracker.update('keyframes', 78, `${savedFrames.length} slayt için özet ızgara hazırlanıyor...`);
    let contactSheet = null;
    if (savedFrames.length > 0) {
      const cols = Math.min(4, Math.max(2, savedFrames.length));
      contactSheet = await buildContactSheet({
        frames: savedFrames,
        videoDir: itemDir,
        tileW: 480,
        tileH: 480,
        cols,
      });
    }

    // Clean temporary download folders & any leftover yt-dlp partial files
    fs.rmSync(gdlDir, { recursive: true, force: true });
    fs.rmSync(pwTempDir, { recursive: true, force: true });
    for (const stale of fs.readdirSync(itemDir)) {
      if (stale.startsWith('video.')) {
        try {
          fs.unlinkSync(path.join(itemDir, stale));
        } catch {
          // ignore
        }
      }
    }

    const links = collectLinks(caption || '', []);
    const title = author
      ? `Instagram Slayt (@${author})`
      : `Instagram Kaydırmalı Gönderi (${shortcode})`;

    const contentLines = [
      `BAŞLIK: ${title}`,
      author ? `HESAP: @${author}` : null,
      `TÜR: Instagram Kaydırmalı Slayt (${savedFrames.length} slayt${videoSlides.length > 0 ? `, ${videoSlides.length} video slaytı` : ''})`,
      `ÇIKARICI: ${extractorUsed}`,
      `URL: ${url}`,
      '---',
      '',
      caption || '(Gönderi açıklaması bulunamadı; slayt görselleri tekil olarak incelenmelidir.)',
    ].filter((l) => l !== null);

    const contentPath = path.join(itemDir, 'content.txt');
    fs.writeFileSync(contentPath, `${contentLines.join('\n')}\n`, 'utf8');

    const totalDurationMs = Date.now() - startedAt;
    const transcriptionMeta = mixedTranscript
      ? mixedTranscript.transcription
      : {
          engine: 'skipped-image-carousel',
          label: 'Atlandı (Görsel Slayt)',
          provider: 'none',
          model: null,
          device: 'none',
          language: null,
          translated: false,
          durationMs: 0,
          segmentCount: 0,
          charCount: (caption || '').length,
          fallbackReason: 'Görsel slayt (ses yok)',
        };

    const meta = {
      schemaVersion: 2,
      videoId,
      sourceType: 'carousel',
      sourceInput: url,
      originalUrl: url,
      platform: 'Instagram',
      title,
      channel: author || null,
      description: caption || '',
      durationSec: null,
      links,
      carousel: {
        slideCount: savedFrames.length,
        videoSlideCount: videoSlides.length,
        extractor: extractorUsed,
      },
      files: {
        content: 'content.txt',
        transcript: mixedTranscript ? 'transcript.txt' : null,
        contactSheet,
        framesDir: savedFrames.length > 0 ? 'frames' : null,
      },
      transcription: transcriptionMeta,
      keyframes: {
        count: savedFrames.length,
        strategy: 'instagram-carousel',
        contactSheet,
        frames: savedFrames.map(({ absPath, ...rest }) => rest),
      },
      processing: {
        startedAt: tracker.state.startedAt,
        completedAt: new Date().toISOString(),
        totalDurationMs,
        stagesMs: {
          acquire: totalDurationMs - (transcriptionMeta.durationMs || 0),
          transcribe: transcriptionMeta.durationMs || 0,
        },
      },
    };

    const metaPath = path.join(itemDir, 'meta.json');
    fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2), 'utf8');

    tracker.update('ready', 100, `Slayt paketi hazır (${savedFrames.length} slayt)!`, {
      totalDurationMs,
      engine: transcriptionMeta.engine,
      frameCount: savedFrames.length,
      metaPath,
    });

    return {
      videoId,
      videoDir: itemDir,
      metaPath,
      contentPath,
      transcriptPath: mixedTranscript?.transcriptPath || null,
      meta,
    };
  } catch (err) {
    fs.rmSync(gdlDir, { recursive: true, force: true });
    fs.rmSync(pwTempDir, { recursive: true, force: true });
    tracker.update('error', tracker.state.progress, err.message || String(err));
    throw err;
  }
}
