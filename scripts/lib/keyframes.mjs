import fs from 'node:fs';
import path from 'node:path';
import { formatTimestamp, runProcess } from './exec.mjs';

async function detectSceneTimestamps(videoPath, threshold) {
  const res = await runProcess(
    'ffmpeg',
    [
      '-hide_banner',
      '-nostdin',
      '-i',
      videoPath,
      '-vf',
      `select='gt(scene,${threshold})',showinfo`,
      '-fps_mode',
      'vfr',
      '-f',
      'null',
      '-',
    ],
    { timeoutMs: 240000 }
  );

  const scenes = [];
  const regex = /pts_time:([0-9]+(?:\.[0-9]+)?)/g;
  let match;
  while ((match = regex.exec(res.stderr)) !== null) {
    const t = Number(match[1]);
    if (Number.isFinite(t) && t >= 0) {
      scenes.push(t);
    }
  }
  return scenes;
}

function selectTargetTimestamps(sceneTimes, durationSec, minFrames, maxFrames) {
  const safeDuration = Math.max(durationSec || 1, 0.5);
  const startMargin = Math.min(0.4, safeDuration * 0.04);
  const endMargin = Math.max(startMargin + 0.1, safeDuration - Math.min(0.4, safeDuration * 0.04));

  // Deduplicate scene timestamps that are too close to each other
  const minGap = Math.max(0.5, safeDuration / (maxFrames * 1.45));
  const filteredScenes = [];
  for (const t of [...sceneTimes].sort((a, b) => a - b)) {
    if (t < 0 || t > safeDuration) continue;
    if (filteredScenes.length === 0 || t - filteredScenes[filteredScenes.length - 1] >= minGap) {
      filteredScenes.push(t);
    }
  }

  let selected = [];

  if (filteredScenes.length >= minFrames) {
    // Keep coverage from start to end while downsampling to maxFrames if needed
    const pool = [...filteredScenes];
    if (pool[0] > safeDuration * 0.12) pool.unshift(startMargin);
    if (pool[pool.length - 1] < safeDuration * 0.88) pool.push(endMargin);

    if (pool.length <= maxFrames) {
      selected = pool.map((t) => ({
        t,
        source: filteredScenes.includes(t) ? 'scene' : 'anchor',
      }));
    } else {
      // Evenly pick maxFrames across the detected scene pool
      for (let i = 0; i < maxFrames; i++) {
        const idx = Math.round((i * (pool.length - 1)) / (maxFrames - 1));
        const t = pool[idx];
        if (!selected.some((item) => Math.abs(item.t - t) < 0.05)) {
          selected.push({
            t,
            source: filteredScenes.includes(t) ? 'scene' : 'anchor',
          });
        }
      }
    }
  } else {
    // Hybrid: keep all valid scene changes and fill largest gaps to reach target count
    const desiredCount = Math.min(
      maxFrames,
      Math.max(minFrames, safeDuration >= 90 ? 10 : safeDuration >= 45 ? 8 : minFrames)
    );

    const points = filteredScenes.map((t) => ({ t, source: 'scene' }));
    if (!points.some((p) => p.t <= startMargin + minGap * 0.5)) {
      points.push({ t: startMargin, source: 'interval' });
    }
    if (!points.some((p) => p.t >= endMargin - minGap * 0.5)) {
      points.push({ t: endMargin, source: 'interval' });
    }
    points.sort((a, b) => a.t - b.t);

    while (points.length < desiredCount) {
      let bestGap = -1;
      let bestMid = safeDuration / 2;
      for (let i = 0; i < points.length - 1; i++) {
        const gap = points[i + 1].t - points[i].t;
        if (gap > bestGap) {
          bestGap = gap;
          bestMid = (points[i].t + points[i + 1].t) / 2;
        }
      }
      if (bestGap < 0.08) break;
      points.push({ t: Number(bestMid.toFixed(2)), source: 'interval' });
      points.sort((a, b) => a.t - b.t);
    }

    selected = points.slice(0, maxFrames);
  }

  // Clamp and round timestamps
  return selected
    .map((item) => ({
      t: Number(Math.min(Math.max(item.t, 0), Math.max(0, safeDuration - 0.05)).toFixed(2)),
      source: item.source,
    }))
    .sort((a, b) => a.t - b.t);
}

export function toEvenDimension(value, min = 2) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= min) return min % 2 === 0 ? min : min + 1;
  return Math.max(min, Math.round(num / 2) * 2);
}

export function getTileDimensions(width, height, baseWidth = 480) {
  const safeBase = toEvenDimension(baseWidth, 64);
  if (width && height) {
    const ratio = width / height;
    if (ratio < 0.8) {
      // Portrait (Shorts / Reels / TikTok 9:16)
      const w = toEvenDimension(Math.min(safeBase, 360), 64);
      const h = toEvenDimension((w * 16) / 9, 64);
      return { tileW: w, tileH: h, orientation: 'portrait' };
    }
    if (ratio > 1.2) {
      // Landscape (YouTube 16:9)
      const w = safeBase;
      const h = toEvenDimension((w * 9) / 16, 64);
      return { tileW: w, tileH: h, orientation: 'landscape' };
    }
  }
  const size = toEvenDimension(Math.min(safeBase, 420), 64);
  return { tileW: size, tileH: size, orientation: 'square' };
}

function findSystemFontPath() {
  const candidates = [
    'C:/Windows/Fonts/consolab.ttf',
    'C:/Windows/Fonts/consola.ttf',
    'C:/Windows/Fonts/arialbd.ttf',
    'C:/Windows/Fonts/arial.ttf',
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      return p.replace(/:/g, '\\:');
    }
  }
  return null;
}

export async function buildContactSheet({ frames, videoDir, tileW, tileH, cols }) {
  const contactSheetPath = path.join(videoDir, 'contact_sheet.jpg');
  if (frames.length === 0) return null;

  const safeTileW = toEvenDimension(tileW, 64);
  const safeTileH = toEvenDimension(tileH, 64);
  const rows = Math.min(4, Math.ceil(frames.length / cols));
  const layoutCols = Math.min(cols, frames.length);
  const fontPath = findSystemFontPath();

  const inputs = [];
  const filterParts = [];
  const labels = [];

  for (let i = 0; i < frames.length; i++) {
    const frame = frames[i];
    inputs.push('-i', frame.absPath);
    const labelText = `#${String(frame.index).padStart(2, '0')} ${frame.timestampLabel}`.replace(/:/g, '\\:');

    const scalePad = `[${i}:v]scale=${safeTileW}:${safeTileH}:force_original_aspect_ratio=decrease:out_range=pc,pad=${safeTileW}:${safeTileH}:(ow-iw)/2:(oh-ih)/2:color=#0b0f17,setsar=1,format=yuvj420p`;
    if (fontPath) {
      filterParts.push(
        `${scalePad},drawbox=x=8:y=8:w=138:h=30:color=black@0.72:t=fill,drawtext=fontfile='${fontPath}':text='${labelText}':fontcolor=white:fontsize=18:x=16:y=15[v${i}]`
      );
    } else {
      filterParts.push(`${scalePad}[v${i}]`);
    }
    labels.push(`[v${i}]`);
  }

  const stackFilter = `${labels.join('')}concat=n=${frames.length}:v=1:a=0,tile=${layoutCols}x${rows}:padding=8:margin=8:color=#070a10,format=yuvj420p[out]`;
  const filterComplex = `${filterParts.join(';')};${stackFilter}`;

  let res = await runProcess('ffmpeg', [
    '-hide_banner',
    '-nostdin',
    '-y',
    ...inputs,
    '-filter_complex',
    filterComplex,
    '-map',
    '[out]',
    '-frames:v',
    '1',
    '-update',
    '1',
    '-strict',
    '-1',
    '-pix_fmt',
    'yuvj420p',
    '-q:v',
    '3',
    contactSheetPath,
  ]);

  // Fallback without drawtext if font rendering fails
  if (res.code !== 0 || !fs.existsSync(contactSheetPath)) {
    const plainParts = frames.map(
      (_, i) =>
        `[${i}:v]scale=${safeTileW}:${safeTileH}:force_original_aspect_ratio=decrease:out_range=pc,pad=${safeTileW}:${safeTileH}:(ow-iw)/2:(oh-ih)/2:color=#0b0f17,setsar=1,format=yuvj420p[v${i}]`
    );
    const plainFilter = `${plainParts.join(';')};${stackFilter}`;
    res = await runProcess('ffmpeg', [
      '-hide_banner',
      '-nostdin',
      '-y',
      ...inputs,
      '-filter_complex',
      plainFilter,
      '-map',
      '[out]',
      '-frames:v',
      '1',
      '-update',
      '1',
      '-strict',
      '-1',
      '-pix_fmt',
      'yuvj420p',
      '-q:v',
      '3',
      contactSheetPath,
    ]);
  }

  if (res.code !== 0 || !fs.existsSync(contactSheetPath)) {
    throw new Error(`contact_sheet.jpg oluşturulamadı: ${res.stderr.slice(-500)}`);
  }

  return 'contact_sheet.jpg';
}

export async function extractKeyframesAndSheet({ videoPath, videoDir, mediaInfo, config }) {
  const startedAt = Date.now();
  const framesDir = path.join(videoDir, 'frames');
  fs.mkdirSync(framesDir, { recursive: true });

  // Clean old frames if re-running
  for (const existing of fs.readdirSync(framesDir)) {
    if (/\.(jpg|jpeg|png)$/i.test(existing)) {
      fs.unlinkSync(path.join(framesDir, existing));
    }
  }

  const durationSec = Number(mediaInfo?.durationSec || 0);
  const isShortVideo = durationSec > 0 && durationSec < 90;
  const minFrames = isShortVideo
    ? (config.keyframes?.shortVideoMinFrames ?? 6)
    : (config.keyframes?.minFrames ?? 8);
  const maxFrames = isShortVideo
    ? (config.keyframes?.shortVideoMaxFrames ?? 8)
    : (config.keyframes?.maxFrames ?? 12);
  const threshold = config.keyframes?.sceneThreshold ?? 0.25;
  const frameWidth = config.keyframes?.frameWidth ?? 1280;
  const cols = config.keyframes?.contactSheetCols ?? 4;
  const tileBaseWidth = isShortVideo
    ? (config.keyframes?.shortContactSheetTileWidth ?? 560)
    : (config.keyframes?.contactSheetTileWidth ?? 480);

  let sceneTimes = await detectSceneTimestamps(videoPath, threshold);
  // If scene threshold is too strict for a subtle slide deck / UI video, retry once with softer threshold
  if (sceneTimes.length < Math.floor(minFrames / 2) && threshold > 0.15) {
    sceneTimes = await detectSceneTimestamps(videoPath, 0.14);
  }

  const chosen = selectTargetTimestamps(
    sceneTimes,
    mediaInfo?.durationSec || 0,
    minFrames,
    maxFrames
  );

  const extracted = [];
  for (let i = 0; i < chosen.length; i++) {
    const idx = i + 1;
    const item = chosen[i];
    const filename = `frame_${String(idx).padStart(2, '0')}.jpg`;
    const absPath = path.join(framesDir, filename);

    const res = await runProcess('ffmpeg', [
      '-hide_banner',
      '-nostdin',
      '-y',
      '-ss',
      String(item.t),
      '-i',
      videoPath,
      '-frames:v',
      '1',
      '-update',
      '1',
      '-vf',
      `scale='min(${frameWidth},iw)':-2:out_range=pc,format=yuvj420p`,
      '-strict',
      '-1',
      '-pix_fmt',
      'yuvj420p',
      '-q:v',
      '2',
      absPath,
    ]);

    if (res.code === 0 && fs.existsSync(absPath)) {
      extracted.push({
        index: idx,
        file: `frames/${filename}`,
        absPath,
        timestampSec: item.t,
        timestampLabel: formatTimestamp(item.t),
        source: item.source,
      });
    }
  }

  const { tileW, tileH, orientation } = getTileDimensions(
    mediaInfo?.width,
    mediaInfo?.height,
    tileBaseWidth
  );
  const contactSheet = await buildContactSheet({
    frames: extracted,
    videoDir,
    tileW,
    tileH,
    cols,
  });

  const strategy =
    sceneTimes.length >= minFrames
      ? 'scene-change'
      : sceneTimes.length > 0
        ? 'hybrid-scene+interval'
        : 'uniform-interval';

  return {
    count: extracted.length,
    sceneDetectedCount: sceneTimes.length,
    strategy,
    orientation,
    durationMs: Date.now() - startedAt,
    contactSheet,
    frames: extracted.map(({ absPath, ...publicFields }) => publicFields),
  };
}
