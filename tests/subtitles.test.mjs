import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  formatTranscriptLines,
  parseSubtitleFile,
  tryExtractExistingSubtitles,
} from '../scripts/lib/subtitles.mjs';

function withTempDir(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'videoradar-subtitles-test-'));
  try {
    return fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test('parseSubtitleFile parses VTT and SRT cues, strips tags/BOM, and decodes HTML entities', () => {
  withTempDir((dir) => {
    const vttPath = path.join(dir, 'sample.tr.vtt');
    fs.writeFileSync(
      vttPath,
      [
        '\uFEFFWEBVTT',
        'Kind: captions',
        '',
        '00:00:01.000 --> 00:00:03.500 align:start position:0%',
        '<c>Merhaba</c> <00:00:01.500>&amp; hoş&nbsp;geldiniz',
        '',
        '01:02:03.250 --> 01:02:06.000',
        '{\\an8}&quot;VideoRadar&quot; &lt;test&gt; &#39;ok&#39;',
      ].join('\n'),
      'utf8'
    );

    const vttSegments = parseSubtitleFile(vttPath);
    assert.equal(vttSegments.length, 2);
    assert.deepEqual(vttSegments[0], {
      start: 1,
      end: 3.5,
      text: 'Merhaba & hoş geldiniz',
    });
    assert.deepEqual(vttSegments[1], {
      start: 3723.25,
      end: 3726,
      text: '"VideoRadar" <test> \'ok\'',
    });

    const srtPath = path.join(dir, 'sample.en.srt');
    fs.writeFileSync(
      srtPath,
      [
        '1',
        '00:00:05,500 --> 00:00:08,000',
        '<i>First line</i>',
        'Second line',
      ].join('\r\n'),
      'utf8'
    );

    const srtSegments = parseSubtitleFile(srtPath);
    assert.deepEqual(srtSegments, [
      { start: 5.5, end: 8, text: 'First line Second line' },
    ]);
  });
});

test('parseSubtitleFile deduplicates rolling YouTube auto-caption repeats and overlapping prefixes', () => {
  withTempDir((dir) => {
    const vttPath = path.join(dir, 'rolling.en.vtt');
    fs.writeFileSync(
      vttPath,
      [
        'WEBVTT',
        '',
        '00:00:01.000 --> 00:00:02.000',
        'hello world today',
        '',
        // Exact repeat -> extends previous end
        '00:00:02.000 --> 00:00:03.000',
        'hello world today',
        '',
        // Growing prefix within 6s -> replaces previous text & extends end
        '00:00:03.500 --> 00:00:05.000',
        'hello world today we test subtitles',
        '',
        // Trailing suffix repeat within 4s -> skipped
        '00:00:04.500 --> 00:00:05.500',
        'we test subtitles',
        '',
        // Rolling 3-word overlap prefix -> overlapping prefix stripped
        '00:00:06.000 --> 00:00:08.500',
        'we test subtitles cleanly and reliably',
      ].join('\n'),
      'utf8'
    );

    const segments = parseSubtitleFile(vttPath);
    assert.equal(segments.length, 2);
    assert.deepEqual(segments[0], {
      start: 1,
      end: 5,
      text: 'hello world today we test subtitles',
    });
    assert.deepEqual(segments[1], {
      start: 6,
      end: 8.5,
      text: 'cleanly and reliably',
    });

    const formatted = formatTranscriptLines(segments);
    assert.equal(
      formatted,
      '[00:01 - 00:05] hello world today we test subtitles\n[00:06 - 00:08] cleanly and reliably'
    );
  });
});

test('tryExtractExistingSubtitles respects enabled flag, manual/language priority, and skips near-empty caption files', () => {
  withTempDir((dir) => {
    const validTr = 'WEBVTT\n\n00:00:00.000 --> 00:00:04.000\nBu Türkçe manuel altyazı yeterince uzun bir metindir.\n';
    const validEn = 'WEBVTT\n\n00:00:00.000 --> 00:00:04.000\nThis English automatic caption has enough text.\n';
    const musicOnly = 'WEBVTT\n\n00:00:00.000 --> 00:00:04.000\n[Music] [Applause]\n';

    fs.writeFileSync(path.join(dir, 'video.en.vtt'), validEn, 'utf8');
    fs.writeFileSync(path.join(dir, 'video.tr.vtt'), musicOnly, 'utf8');

    // Disabled in config -> null
    assert.equal(tryExtractExistingSubtitles(dir, {}, { subtitles: { enabled: false } }), null);

    // Manual tr is music-only (< 15 plain chars) -> skipped, falls back to auto en
    const fallbackRes = tryExtractExistingSubtitles(
      dir,
      { language: 'tr', subtitles: { tr: [{ ext: 'vtt' }] } },
      { subtitles: { enabled: true, preferredLanguages: ['tr', 'en'] } }
    );
    assert.ok(fallbackRes);
    assert.equal(fallbackRes.sourceFile, 'video.en.vtt');
    assert.equal(fallbackRes.engine, 'yt-dlp-subtitles-auto');
    assert.equal(fallbackRes.language, 'en');

    // Replace tr with real manual subtitle -> wins over auto en
    fs.writeFileSync(path.join(dir, 'video.tr.vtt'), validTr, 'utf8');
    const manualRes = tryExtractExistingSubtitles(
      dir,
      { language: 'en', subtitles: { tr: [{ ext: 'vtt' }] } },
      { subtitles: { enabled: true, preferredLanguages: ['en', 'tr'] } }
    );
    assert.ok(manualRes);
    assert.equal(manualRes.sourceFile, 'video.tr.vtt');
    assert.equal(manualRes.engine, 'yt-dlp-subtitles-manual');
    assert.equal(manualRes.segmentCount, 1);
  });
});
