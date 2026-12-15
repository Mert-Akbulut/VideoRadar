import { ffmpegWhisperProvider } from './providers/ffmpeg-whisper.mjs';
import { openaiCompatibleProvider } from './providers/openai-compatible.mjs';

const PROVIDERS = new Map([
  [ffmpegWhisperProvider.name, ffmpegWhisperProvider],
  [openaiCompatibleProvider.name, openaiCompatibleProvider],
]);

export function registerAsrProvider(provider) {
  if (!provider?.name || typeof provider.transcribe !== 'function') {
    throw new Error('Geçersiz ASR sağlayıcı tanımı.');
  }
  PROVIDERS.set(provider.name, provider);
}

export function listAsrProviders() {
  return Array.from(PROVIDERS.keys());
}

export async function transcribeWithAsr({ videoPath, videoDir, config, hasAudio = true }) {
  if (!hasAudio) {
    return {
      engine: 'none-no-audio',
      provider: 'none',
      model: null,
      device: 'none',
      language: null,
      translated: false,
      durationMs: 0,
      fallbackReason: 'Videoda ses akışı bulunamadı.',
      segmentCount: 0,
      segments: [],
      text: '',
    };
  }

  const providerName = config.asr?.provider || 'ffmpeg-whisper';
  const provider = PROVIDERS.get(providerName);
  if (!provider) {
    throw new Error(
      `Bilinmeyen ASR sağlayıcısı: "${providerName}". Mevcut sağlayıcılar: ${listAsrProviders().join(', ')}`
    );
  }

  return provider.transcribe({ videoPath, videoDir, config });
}
