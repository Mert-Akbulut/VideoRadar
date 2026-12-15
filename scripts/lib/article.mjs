import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Readability } from '@mozilla/readability';
import { parseHTML } from 'linkedom';
import { StatusTracker } from './status.mjs';
import { sanitizeId } from './media.mjs';
import { loadPlaywrightCookiesFromFile } from './cookies.mjs';
import { assertPublicHttpUrl, fetchWithSafeRedirects, UrlSafetyError } from './url-safety.mjs';

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const JS_SHELL_PATTERNS = [
  /enable javascript/i,
  /javascript is required/i,
  /please turn javascript on/i,
  /checking your browser/i,
  /just a moment\.\.\./i,
];

const CAPTCHA_PATTERNS = [
  /verify you are human/i,
  /are you a robot/i,
  /captcha/i,
  /cf-turnstile/i,
  /g-recaptcha/i,
  /hcaptcha/i,
];

export function buildArticleId(url, customId = null) {
  if (customId) return sanitizeId(customId);
  let hostSlug = 'web';
  try {
    hostSlug = sanitizeId(new URL(url).hostname.replace(/^www\./, '')).slice(0, 18) || 'web';
  } catch {
    // ignore
  }
  const hash = crypto.createHash('sha1').update(url).digest('hex').slice(0, 8);
  return sanitizeId(`art_${hostSlug}_${hash}`);
}

function resolveAbsoluteUrl(href, baseUrl) {
  if (!href) return null;
  try {
    const resolved = new URL(href, baseUrl);
    if (resolved.protocol === 'http:' || resolved.protocol === 'https:') {
      return resolved.href;
    }
  } catch {
    // invalid href
  }
  return null;
}

function getMetaContent(document, selectors) {
  for (const sel of selectors) {
    const el = document.querySelector(sel);
    const val = el?.getAttribute('content') || el?.textContent;
    if (val && val.trim()) return val.trim();
  }
  return null;
}

function parseJsonLdArticle(document) {
  const scripts = Array.from(document.querySelectorAll('script[type="application/ld+json"]'));
  for (const s of scripts) {
    try {
      const parsed = JSON.parse(s.textContent || '');
      const candidates = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.['@graph'])
          ? parsed['@graph']
          : [parsed];
      for (const node of candidates) {
        if (!node || typeof node !== 'object') continue;
        const typeStr = Array.isArray(node['@type'])
          ? node['@type'].join(' ')
          : String(node['@type'] || '');
        if (/(Article|NewsArticle|BlogPosting|Report|WebPage)/i.test(typeStr)) {
          const authorVal = Array.isArray(node.author) ? node.author[0] : node.author;
          const author = typeof authorVal === 'string' ? authorVal : authorVal?.name || null;
          const imgVal = Array.isArray(node.image) ? node.image[0] : node.image;
          const image = typeof imgVal === 'string' ? imgVal : imgVal?.url || null;
          return {
            title: node.headline || node.name || null,
            author,
            publishedAt: node.datePublished || node.dateCreated || null,
            siteName: node.publisher?.name || null,
            description: node.description || null,
            image,
          };
        }
      }
    } catch {
      // ignore invalid JSON-LD
    }
  }
  return {};
}

function extractArticleLinks(articleHtml, baseUrl) {
  if (!articleHtml) return [];
  const { document } = parseHTML(`<!doctype html><html><body>${articleHtml}</body></html>`);
  const anchors = Array.from(document.querySelectorAll('a[href]'));
  const seen = new Map();

  for (const a of anchors) {
    const abs = resolveAbsoluteUrl(a.getAttribute('href'), baseUrl);
    if (!abs) continue;
    if (!seen.has(abs)) {
      const label = (a.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 120);
      seen.set(abs, { url: abs, label: label || abs, source: 'article_body' });
    }
    if (seen.size >= 40) break;
  }
  return Array.from(seen.values());
}

function cleanPlainText(raw) {
  return String(raw || '')
    .replace(/\r/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function extractFromHtml(html, url) {
  const { document } = parseHTML(html);
  const jsonLd = parseJsonLdArticle(document);

  const metaTitle =
    getMetaContent(document, ['meta[property="og:title"]', 'meta[name="twitter:title"]', 'title']) ||
    jsonLd.title;
  const metaSite =
    getMetaContent(document, ['meta[property="og:site_name"]', 'meta[name="application-name"]']) ||
    jsonLd.siteName ||
    new URL(url).hostname.replace(/^www\./, '');
  const metaAuthor =
    getMetaContent(document, ['meta[name="author"]', 'meta[property="article:author"]']) ||
    jsonLd.author ||
    null;
  const metaPublished =
    getMetaContent(document, [
      'meta[property="article:published_time"]',
      'meta[name="publish-date"]',
      'meta[name="date"]',
      'time[datetime]',
    ]) ||
    jsonLd.publishedAt ||
    null;
  const metaDescription =
    getMetaContent(document, ['meta[property="og:description"]', 'meta[name="description"]']) ||
    jsonLd.description ||
    '';
  const rawCover =
    getMetaContent(document, ['meta[property="og:image"]', 'meta[name="twitter:image"]']) ||
    jsonLd.image ||
    null;
  const coverImageUrl = resolveAbsoluteUrl(rawCover, url);

  // Clone DOM cleanly by re-parsing for Readability since Readability mutates DOM nodes
  const { document: readabilityDoc } = parseHTML(html);
  // Set base URI via <base> if missing so Readability resolves relative links
  try {
    Object.defineProperty(readabilityDoc, 'documentURI', { value: url, configurable: true });
  } catch {
    // ignore
  }

  let parsed = null;
  try {
    parsed = new Readability(readabilityDoc).parse();
  } catch {
    parsed = null;
  }

  let textContent = cleanPlainText(parsed?.textContent || '');
  let links = extractArticleLinks(parsed?.content || '', url);

  // Fallback to <article> / <main> if Readability returns empty
  if (textContent.length < 180) {
    const mainEl = document.querySelector('article') || document.querySelector('main');
    if (mainEl) {
      for (const noise of mainEl.querySelectorAll('script, style, nav, aside, footer, form, noscript')) {
        noise.remove();
      }
      const fallbackText = cleanPlainText(mainEl.textContent || '');
      if (fallbackText.length > textContent.length) {
        textContent = fallbackText;
        links = extractArticleLinks(mainEl.innerHTML || '', url);
      }
    }
  }

  const title = (parsed?.title || metaTitle || url).replace(/\s+/g, ' ').trim();
  const author = (parsed?.byline || metaAuthor || '').replace(/\s+/g, ' ').trim() || null;
  const siteName = (parsed?.siteName || metaSite || '').replace(/\s+/g, ' ').trim() || null;
  const publishedAt = parsed?.publishedTime || metaPublished || null;

  return {
    title,
    siteName,
    author,
    publishedAt,
    description: metaDescription,
    coverImageUrl,
    textContent,
    links,
    excerpt: parsed?.excerpt || metaDescription || '',
  };
}

function needsPlaywrightFallback(httpStatus, html, extracted) {
  if ([401, 403, 429, 503].includes(httpStatus)) {
    return `HTTP ${httpStatus} yanıtı alındı`;
  }
  const textLen = (extracted?.textContent || '').length;
  if (textLen < 280) {
    return `Çıkarılan metin çok kısa (${textLen} karakter)`;
  }
  const sample = (html || '').slice(0, 12000);
  if (textLen < 600 && JS_SHELL_PATTERNS.some((re) => re.test(sample))) {
    return 'Sayfa JavaScript ile dinamik yükleniyor';
  }
  return null;
}

export function findLocalChromiumExecutable() {
  const candidates = [];

  const localAppData = process.env.LOCALAPPDATA;
  if (localAppData) {
    const pwCache = path.join(localAppData, 'ms-playwright');
    if (fs.existsSync(pwCache)) {
      for (const entry of fs.readdirSync(pwCache)) {
        if (entry.startsWith('chromium-')) {
          candidates.push(path.join(pwCache, entry, 'chrome-win', 'chrome.exe'));
          candidates.push(path.join(pwCache, entry, 'chrome-win64', 'chrome.exe'));
        }
        if (entry.startsWith('chromium_headless_shell-')) {
          candidates.push(path.join(pwCache, entry, 'chrome-headless-shell-win64', 'chrome-headless-shell.exe'));
          candidates.push(path.join(pwCache, entry, 'chrome-win', 'headless_shell.exe'));
        }
      }
    }
  }

  candidates.push(
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
  );

  for (const exe of candidates) {
    if (exe && fs.existsSync(exe)) return exe;
  }
  return null;
}

async function fetchHtmlWithPlaywright(url, config = null) {
  await assertPublicHttpUrl(url);
  const { chromium } = await import('playwright-core');
  const executablePath = findLocalChromiumExecutable();
  if (!executablePath) {
    throw new Error('Playwright yedek tarayıcısı bulunamadı (Chrome/Edge/ms-playwright).');
  }

  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ['--disable-gpu', '--no-sandbox'],
  });

  try {
    const context = await browser.newContext({
      userAgent: USER_AGENT,
      locale: 'tr-TR',
      viewport: { width: 1280, height: 800 },
    });
    if (/(?:instagram\.com|x\.com|twitter\.com)/i.test(url)) {
      const domainCookies = loadPlaywrightCookiesFromFile(
        ['instagram.com', 'x.com', 'twitter.com'],
        config?.resolvedPaths?.rootDir,
        config
      );
      if (domainCookies.length > 0) {
        await context.addCookies(domainCookies).catch(() => {});
      }
    }
    const page = await context.newPage();
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 25000 });
    await page.waitForLoadState('networkidle', { timeout: 6000 }).catch(() => {});
    await page.waitForTimeout(800);
    const finalUrl = page.url();
    await assertPublicHttpUrl(finalUrl);
    const html = await page.content();
    return { html, finalUrl };
  } finally {
    await browser.close();
  }
}

async function downloadCoverImage(imageUrl, videoDir) {
  if (!imageUrl) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const { response: res } = await fetchWithSafeRedirects(imageUrl, {
      headers: { 'User-Agent': USER_AGENT },
      signal: controller.signal,
    });
    if (!res.ok) return null;

    const ctype = (res.headers.get('content-type') || '').toLowerCase();
    let ext = '.jpg';
    if (ctype.includes('png')) ext = '.png';
    else if (ctype.includes('webp')) ext = '.webp';
    else if (!ctype.includes('image/')) return null;

    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 1024 || buf.length > 10 * 1024 * 1024) return null;

    const filename = `cover${ext}`;
    fs.writeFileSync(path.join(videoDir, filename), buf);
    return filename;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function runArticleExtraction(url, config, opts = {}) {
  const startedAt = Date.now();
  const inboxDir = config.resolvedPaths.inboxDir;
  fs.mkdirSync(inboxDir, { recursive: true });

  const itemId = buildArticleId(url, opts.videoId);
  const itemDir = path.join(inboxDir, itemId);
  fs.mkdirSync(itemDir, { recursive: true });

  const tracker = new StatusTracker(itemDir, itemId, url);

  try {
    tracker.update('downloading', 15, 'Makale / haber sayfası indiriliyor...');

    let finalUrl = url;
    let html = '';
    let httpStatus = 0;
    let fetchError = null;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 18000);
    try {
      const { response: res, finalUrl: resolvedFinalUrl } = await fetchWithSafeRedirects(url, {
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'tr-TR,tr;q=0.9,en-US;q=0.8,en;q=0.7',
        },
        signal: controller.signal,
      });
      httpStatus = res.status;
      finalUrl = resolvedFinalUrl || res.url || url;
      html = await res.text();
    } catch (err) {
      if (err instanceof UrlSafetyError) {
        throw err;
      }
      fetchError = err.message;
    } finally {
      clearTimeout(timer);
    }

    let extracted = html ? extractFromHtml(html, finalUrl) : null;
    let engine = 'readability-fetch';
    let fallbackReason = fetchError || needsPlaywrightFallback(httpStatus, html, extracted);

    if (fallbackReason && !opts.noPlaywright) {
      tracker.update(
        'transcribing',
        45,
        `Hafif çekim yetersiz (${fallbackReason}); yerel Playwright tarayıcısı ile temiz içerik alınıyor...`
      );
      try {
        const pw = await fetchHtmlWithPlaywright(url, config);
        finalUrl = pw.finalUrl || finalUrl;
        const pwExtracted = extractFromHtml(pw.html, finalUrl);
        if (pwExtracted.textContent.length > (extracted?.textContent?.length || 0)) {
          extracted = pwExtracted;
          html = pw.html;
          engine = 'playwright-readability';
        }
      } catch (pwErr) {
        fallbackReason = `${fallbackReason}; Playwright yedeği de başarısız: ${pwErr.message}`;
      }
    }

    if (!extracted || extracted.textContent.length < 120) {
      const hasCaptcha = CAPTCHA_PATTERNS.some((re) => re.test(html || ''));
      const hint = hasCaptcha
        ? 'Sayfa bot/CAPTCHA doğrulaması veya ödeme duvarı arkasında. Paneldeki "Metin / Ekran Görüntüsü" sekmesinden metni yapıştırarak analiz edebilirsiniz.'
        : 'Sayfadan yeterli makale metni çıkarılamadı. Metni kopyalayıp "Metin / Ekran Görüntüsü" sekmesinden ekleyebilirsiniz.';
      throw new Error(hint);
    }

    tracker.update('keyframes', 75, 'Kapak görseli ve kaynak bağlantıları kaydediliyor...');
    const coverFile = await downloadCoverImage(extracted.coverImageUrl, itemDir);

    const headerLines = [
      `BAŞLIK: ${extracted.title}`,
      extracted.siteName ? `SİTE: ${extracted.siteName}` : null,
      extracted.author ? `YAZAR: ${extracted.author}` : null,
      extracted.publishedAt ? `TARİH: ${extracted.publishedAt}` : null,
      `URL: ${finalUrl}`,
      '---',
      '',
      extracted.textContent,
    ].filter((line) => line !== null);

    const contentBody = `${headerLines.join('\n')}\n`;
    const contentPath = path.join(itemDir, 'content.txt');
    fs.writeFileSync(contentPath, contentBody, 'utf8');

    const totalDurationMs = Date.now() - startedAt;
    const wordCount = extracted.textContent.split(/\s+/).filter(Boolean).length;

    const meta = {
      schemaVersion: 2,
      videoId: itemId,
      sourceType: 'article',
      sourceInput: url,
      originalUrl: finalUrl,
      platform: extracted.siteName || 'Article',
      title: extracted.title,
      siteName: extracted.siteName,
      author: extracted.author,
      publishedAt: extracted.publishedAt,
      description: extracted.excerpt || extracted.description || '',
      channel: extracted.siteName || extracted.author || null,
      durationSec: null,
      links: extracted.links,
      coverImageUrl: extracted.coverImageUrl,
      files: {
        content: 'content.txt',
        coverImage: coverFile,
        framesDir: null,
      },
      transcription: {
        engine,
        provider: engine,
        model: null,
        device: 'none',
        language: 'auto',
        translated: false,
        durationMs: totalDurationMs,
        segmentCount: wordCount,
        charCount: extracted.textContent.length,
        fallbackReason: engine === 'playwright-readability' ? fallbackReason : null,
      },
      keyframes: {
        count: coverFile ? 1 : 0,
        strategy: coverFile ? 'cover-image' : 'none',
        contactSheet: coverFile,
        frames: coverFile
          ? [
              {
                index: 1,
                file: coverFile,
                timestampSec: 0,
                timestampLabel: 'Kapak',
                source: 'og:image',
              },
            ]
          : [],
      },
      processing: {
        startedAt: tracker.state.startedAt,
        completedAt: new Date().toISOString(),
        totalDurationMs,
        stagesMs: {
          acquire: totalDurationMs,
        },
      },
    };

    const metaPath = path.join(itemDir, 'meta.json');
    fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2), 'utf8');

    tracker.update('ready', 100, 'Makale analize hazır!', {
      totalDurationMs,
      engine,
      wordCount,
      metaPath,
    });

    return { videoId: itemId, videoDir: itemDir, metaPath, contentPath, meta };
  } catch (err) {
    tracker.update('error', tracker.state.progress, err.message || String(err));
    throw err;
  }
}
