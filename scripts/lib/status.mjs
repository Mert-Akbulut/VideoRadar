import fs from 'node:fs';
import path from 'node:path';

export class StatusTracker {
  constructor(videoDir, videoId, source) {
    this.videoDir = videoDir;
    this.statusPath = path.join(videoDir, 'status.json');
    this.state = {
      videoId,
      source,
      stage: 'queued',
      progress: 0,
      message: 'Hazırlanıyor...',
      startedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      stages: {},
      error: null,
    };
  }

  setDir(videoDir, videoId) {
    this.videoDir = videoDir;
    this.statusPath = path.join(videoDir, 'status.json');
    if (videoId) {
      this.state.videoId = videoId;
    }
    fs.mkdirSync(this.videoDir, { recursive: true });
    this._persist();
  }

  update(stage, progress, message, extra = {}) {
    const now = new Date().toISOString();
    this.state.stage = stage;
    this.state.progress = progress;
    this.state.message = message;
    this.state.updatedAt = now;
    this.state.stages[stage] = {
      ...(this.state.stages[stage] || {}),
      status: stage === 'error' ? 'error' : progress >= 100 || stage === 'ready' ? 'done' : 'active',
      message,
      updatedAt: now,
      ...extra,
    };
    if (stage === 'error') {
      this.state.error = message;
    }
    this._persist();
    console.log(`[VIDEORADAR_STATUS] ${JSON.stringify({
      videoId: this.state.videoId,
      stage,
      progress,
      message,
      ...extra,
    })}`);
  }

  completeStage(stage, durationMs, extra = {}) {
    const now = new Date().toISOString();
    this.state.stages[stage] = {
      ...(this.state.stages[stage] || {}),
      status: 'done',
      durationMs,
      completedAt: now,
      ...extra,
    };
    this.state.updatedAt = now;
    this._persist();
  }

  _persist() {
    if (!this.videoDir) return;
    fs.mkdirSync(this.videoDir, { recursive: true });
    const payload = JSON.stringify(this.state, null, 2);
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        fs.writeFileSync(this.statusPath, payload, 'utf8');
        return;
      } catch (err) {
        if ((err?.code === 'EPERM' || err?.code === 'EBUSY') && attempt < 3) {
          Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 40 * (attempt + 1));
          continue;
        }
        throw err;
      }
    }
  }
}
