import fs from 'node:fs';
import path from 'node:path';
import { runProcess } from '../../exec.mjs';
import { formatTranscriptLines } from '../../subtitles.mjs';

/**
 * Pluggable cloud ASR provider compatible with Groq / OpenAI / local Whisper HTTP servers.
 * Activated via videoradar.config.json ("asr.provider": "openai-compatible") or env VIDEORADAR_ASR_PROVIDER.
 */
export const openaiCompatibleProvider = {
  name: 'openai-compatible',

  async transcribe({ videoPath, videoDir, config }) {
    const startedAt = Date.now();
    const providerCfg = config.asr.providers['openai-compatible'] || {};
    const apiKeyEnv = providerCfg.apiKeyEnv || 'VIDEORADAR_ASR_API_KEY';
    const apiKey = process.env[apiKeyEnv];

    if (!apiKey) {
      throw new Error(
        `Bulut ASR için API anahtarı bulunamadı. Ortam değişkenini ayarlayın: ${apiKeyEnv}`
      );
    }

    const audioPath = path.join(videoDir, 'audio_asr.mp3');
    const extract = await runProcess('ffmpeg', [
      '-hide_banner',
      '-nostdin',
      '-y',
      '-i',
      videoPath,
      '-vn',
      '-ac',
      '1',
      '-ar',
      '16000',
      '-b:a',
      '64k',
      audioPath,
    ]);

    if (extract.code !== 0 || !fs.existsSync(audioPath)) {
      throw new Error(`Ses çıkarılamadı: ${extract.stderr.slice(-500)}`);
    }

    try {
      const audioBuffer = fs.readFileSync(audioPath);
      const form = new FormData();
      form.append('file', new Blob([audioBuffer], { type: 'audio/mpeg' }), 'audio.mp3');
      form.append('model', providerCfg.model || 'whisper-large-v3-turbo');
      form.append('response_format', 'verbose_json');

      // Keep original language; omit language param when auto so endpoint auto-detects
      const lang = config.asr.language || 'auto';
      if (lang && lang !== 'auto') {
        form.append('language', lang);
      }

      const endpoint = providerCfg.baseUrl || 'https://api.groq.com/openai/v1/audio/transcriptions';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
        body: form,
      });

      if (!response.ok) {
        const errBody = await response.text();
        throw new Error(`ASR API hatası (${response.status}): ${errBody.slice(0, 400)}`);
      }

      const data = await response.json();
      const rawSegments = Array.isArray(data.segments) ? data.segments : [];
      const segments =
        rawSegments.length > 0
          ? rawSegments
              .map((s) => ({
                start: Number(s.start) || 0,
                end: Number(s.end) || Number(s.start) || 0,
                text: String(s.text || '').replace(/\s+/g, ' ').trim(),
              }))
              .filter((s) => s.text)
          : data.text
            ? [{ start: 0, end: 0, text: String(data.text).trim() }]
            : [];

      return {
        engine: `openai-compatible:${providerCfg.model || 'whisper-large-v3-turbo'}`,
        provider: 'openai-compatible',
        model: providerCfg.model || 'whisper-large-v3-turbo',
        device: 'cloud',
        language: data.language || lang,
        translated: false,
        durationMs: Date.now() - startedAt,
        fallbackReason: null,
        segmentCount: segments.length,
        segments,
        text: formatTranscriptLines(segments),
      };
    } finally {
      if (fs.existsSync(audioPath)) {
        fs.unlinkSync(audioPath);
      }
    }
  },
};
