import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { runProcess } from '../scripts/lib/exec.mjs';
import {
  buildContactSheet,
  extractKeyframesAndSheet,
  getTileDimensions,
  toEvenDimension,
} from '../scripts/lib/keyframes.mjs';

async function hasFfmpeg() {
  const res = await runProcess('ffmpeg', ['-version'], { timeoutMs: 5000 });
  return res.code === 0;
}

test('toEvenDimension and getTileDimensions always return even dimensions including short landscape videos', () => {
  assert.equal(toEvenDimension(315), 316);
  assert.equal(toEvenDimension(314), 314);
  assert.equal(toEvenDimension(1), 2);
  assert.equal(toEvenDimension(NaN, 64), 64);

  const cases = [
    [1020, 718, 560, 'landscape'],
    [1920, 1080, 560, 'landscape'],
    [1920, 1080, 480, 'landscape'],
    [1080, 1920, 560, 'portrait'],
    [720, 1280, 480, 'portrait'],
    [1000, 1000, 560, 'square'],
    [1280, 720, 555, 'landscape'],
    [null, null, 481, 'square'],
  ];

  for (const [w, h, baseW, expectedOrientation] of cases) {
    const dim = getTileDimensions(w, h, baseW);
    assert.equal(dim.orientation, expectedOrientation);
    assert.equal(dim.tileW % 2, 0, `tileW must be even for ${w}x${h}@${baseW}, got ${dim.tileW}`);
    assert.equal(dim.tileH % 2, 0, `tileH must be even for ${w}x${h}@${baseW}, got ${dim.tileH}`);
    assert.ok(dim.tileW >= 64 && dim.tileH >= 64);
  }

  // Exact regression check: short landscape 1020x718 @ baseWidth 560 previously produced 560x315
  const shortLandscape = getTileDimensions(1020, 718, 560);
  assert.equal(shortLandscape.tileW, 560);
  assert.equal(shortLandscape.tileH, 316);
});

test('extractKeyframesAndSheet and buildContactSheet handle 10-bit limited-range video and odd tile dimensions', async (t) => {
  if (!(await hasFfmpeg())) {
    t.skip('ffmpeg binary not available in test environment');
    return;
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'videoradar-keyframes-test-'));
  try {
    // 1. Generate a synthetic 10-bit limited-range (tv) 1020x718 short video (3s)
    const syntheticVideo = path.join(tmpDir, 'sample_10bit_tv.mkv');
    const genRes = await runProcess('ffmpeg', [
      '-hide_banner',
      '-nostdin',
      '-y',
      '-f',
      'lavfi',
      '-i',
      'testsrc2=size=1020x718:rate=10:duration=3',
      '-vf',
      'scale=1020:718:out_range=tv,format=yuv420p10le',
      '-c:v',
      'ffv1',
      syntheticVideo,
    ]);
    assert.equal(genRes.code, 0, `Synthetic 10-bit video creation failed: ${genRes.stderr.slice(-400)}`);

    // 2. Run extractKeyframesAndSheet with short-video config (tileBaseWidth = 560)
    const outDir = path.join(tmpDir, 'out_short');
    fs.mkdirSync(outDir, { recursive: true });
    const result = await extractKeyframesAndSheet({
      videoPath: syntheticVideo,
      videoDir: outDir,
      mediaInfo: { width: 1020, height: 718, durationSec: 3 },
      config: {
        keyframes: {
          shortVideoMinFrames: 3,
          shortVideoMaxFrames: 4,
          sceneThreshold: 0.25,
          frameWidth: 1280,
          contactSheetCols: 4,
          shortContactSheetTileWidth: 560,
        },
      },
    });

    assert.equal(result.contactSheet, 'contact_sheet.jpg');
    assert.ok(result.count >= 3, `Expected >= 3 frames, got ${result.count}`);
    const sheetPath = path.join(outDir, 'contact_sheet.jpg');
    assert.equal(fs.existsSync(sheetPath), true);
    assert.ok(fs.statSync(sheetPath).size > 2000);

    // 3. Direct buildContactSheet defensive check: even if caller passes odd 560x315, it must succeed
    const oddSheetDir = path.join(tmpDir, 'out_odd');
    fs.mkdirSync(oddSheetDir, { recursive: true });
    const frameInputs = result.frames.map((f) => ({
      ...f,
      absPath: path.join(outDir, f.file),
    }));
    const oddSheetName = await buildContactSheet({
      frames: frameInputs,
      videoDir: oddSheetDir,
      tileW: 560,
      tileH: 315,
      cols: 4,
    });
    assert.equal(oddSheetName, 'contact_sheet.jpg');
    const oddSheetPath = path.join(oddSheetDir, 'contact_sheet.jpg');
    assert.equal(fs.existsSync(oddSheetPath), true);
    assert.ok(fs.statSync(oddSheetPath).size > 2000);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
