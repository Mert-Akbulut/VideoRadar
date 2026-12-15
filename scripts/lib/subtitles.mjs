import fs from 'node:fs';
import path from 'node:path';
import { formatTimestamp } from './exec.mjs';

function parseClockToSeconds(clock) {
  const clean = clock.trim().replace(',', '.');
  const parts = clean.split(':').map(Number);
  if (parts.some((n) => Number.isNaN(n))) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0] || 0;
}

function decodeHtmlEntities(text) {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function cleanCueText(raw) {
  return decodeHtmlEntities(
    raw
      .replace(/<\d{2}:\d{2}:\d{2}\.\d{3}>/g, ' ')
      .replace(/<\/?[^>]+>/g, ' ')
      .replace(/\{[^}]*\}/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  );
}

export function parseSubtitleFile(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
  const blocks = raw.split(/\r?\n\r?\n+/);
  const rawSegments = [];

  for (const block of blocks) {
    const lines = block
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) continue;

    const tsIndex = lines.findIndex((l) => l.includes('-->'));
    if (tsIndex === -1) continue;

    const tsMatch = lines[tsIndex].match(
      /(\d{1,2}:\d{2}(?::\d{2})?[.,]\d{1,3})\s*-->\s*(\d{1,2}:\d{2}(?::\d{2})?[.,]\d{1,3})/
    );
    if (!tsMatch) continue;

    const start = parseClockToSeconds(tsMatch[1]);
    const end = parseClockToSeconds(tsMatch[2]);
    const textLines = lines.slice(tsIndex + 1).map(cleanCueText).filter(Boolean);
    if (textLines.length === 0) continue;

    const text = textLines.join(' ').replace(/\s+/g, ' ').trim();
    if (!text) continue;

    rawSegments.push({ start, end, text });
  }

  // Deduplicate rolling YouTube auto-caption overlaps
  const deduped = [];
  for (const seg of rawSegments) {
    if (deduped.length === 0) {
      deduped.push(seg);
      continue;
    }
    const prev = deduped[deduped.length - 1];
    const prevNorm = prev.text.toLowerCase();
    const currNorm = seg.text.toLowerCase();

    if (currNorm === prevNorm) {
      prev.end = Math.max(prev.end, seg.end);
      continue;
    }
    if (currNorm.startsWith(prevNorm) && seg.start - prev.start <= 6) {
      prev.text = seg.text;
      prev.end = Math.max(prev.end, seg.end);
      continue;
    }
    if (prevNorm.endsWith(currNorm) && seg.start - prev.start <= 4) {
      continue;
    }
    // Strip overlapping prefix from rolling two-line cues
    const prevWords = prev.text.split(' ');
    const currWords = seg.text.split(' ');
    let overlap = 0;
    const maxCheck = Math.min(prevWords.length, currWords.length, 12);
    for (let k = maxCheck; k >= 3; k--) {
      const tail = prevWords.slice(-k).join(' ').toLowerCase();
      const head = currWords.slice(0, k).join(' ').toLowerCase();
      if (tail === head) {
        overlap = k;
        break;
      }
    }
    const finalText = overlap > 0 ? currWords.slice(overlap).join(' ').trim() : seg.text;
    if (finalText) {
      deduped.push({ start: seg.start, end: seg.end, text: finalText });
    }
  }

  return deduped;
}

export function formatTranscriptLines(segments) {
  return segments
    .map((s) => `[${formatTimestamp(s.start)} - ${formatTimestamp(s.end)}] ${s.text}`)
    .join('\n');
}

function extractLangFromFilename(filename) {
  // e.g. video.tr.vtt, video.en-orig.vtt, video.en.srt
  const parts = filename.split('.');
  if (parts.length < 3) return 'unknown';
  return parts[parts.length - 2].toLowerCase();
}

export function tryExtractExistingSubtitles(videoDir, infoJson, config) {
  const startedAt = Date.now();
  if (config.subtitles?.enabled === false) return null;

  const entries = fs.readdirSync(videoDir);
  const subFiles = entries.filter((f) => /\.(vtt|srt)$/i.test(f));
  if (subFiles.length === 0) return null;

  const manualKeys = new Set(Object.keys(infoJson?.subtitles || {}).map((k) => k.toLowerCase()));
  const preferred = (config.subtitles?.preferredLanguages || ['tr', 'en']).map((l) => l.toLowerCase());
  const videoLang = (infoJson?.language || '').toLowerCase().split('-')[0];

  const scored = subFiles.map((file) => {
    const langTag = extractLangFromFilename(file);
    const baseLang = langTag.split('-')[0];
    const isManual = manualKeys.has(langTag) || manualKeys.has(baseLang);
    const isOrig = langTag.includes('orig');

    let score = 0;
    if (isManual) score += 100;
    if (videoLang && baseLang === videoLang) score += 40;
    if (isOrig) score += 20;

    const prefIdx = preferred.indexOf(baseLang);
    if (prefIdx !== -1) {
      score += (preferred.length - prefIdx) * 10;
    }

    return { file, langTag, baseLang, isManual, score };
  });

  scored.sort((a, b) => b.score - a.score);

  for (const candidate of scored) {
    const fullPath = path.join(videoDir, candidate.file);
    try {
      const segments = parseSubtitleFile(fullPath);
      const plainText = segments.map((s) => s.text).join(' ').replace(/\[[^\]]+\]/g, '').trim();
      if (segments.length === 0 || plainText.length < 15) {
        continue;
      }
      return {
        engine: candidate.isManual ? 'yt-dlp-subtitles-manual' : 'yt-dlp-subtitles-auto',
        provider: 'yt-dlp-subtitles',
        model: null,
        device: 'none',
        language: candidate.langTag,
        translated: false,
        durationMs: Date.now() - startedAt,
        fallbackReason: null,
        sourceFile: candidate.file,
        segmentCount: segments.length,
        segments,
        text: formatTranscriptLines(segments),
      };
    } catch {
      // Try next candidate
    }
  }

  return null;
}
