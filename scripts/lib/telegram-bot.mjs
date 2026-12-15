const URL_EXTRACT_RE = /https?:\/\/[^\s<>"'`)\]}]+/gi;

export const TELEGRAM_MAX_FILE_BYTES = 20 * 1024 * 1024; // 20 MB Telegram Bot API download limit
export const TELEGRAM_ALBUM_DEBOUNCE_MS = 1500;
export const TELEGRAM_MAX_ALBUM_PHOTOS = 10;
export const TELEGRAM_MAX_MESSAGE_LENGTH = 4096;

export const TELEGRAM_VIDEO_TOO_BIG_MESSAGE =
  '⚠️ 20 MB üstü ham video Telegram Bot API sınırına takılır; bunun yerine video bağlantısını paylaşın.';

export const TELEGRAM_IMAGE_TOO_BIG_MESSAGE =
  '⚠️ 20 MB üstü görsel dosyası Telegram Bot API sınırına takılır; daha küçük bir görsel veya ekran görüntüsü gönderin.';

export function extractTelegramUrls(text) {
  if (typeof text !== 'string' || !text.trim()) return [];
  const matches = text.match(URL_EXTRACT_RE) || [];
  const seen = new Set();
  const out = [];

  for (const raw of matches) {
    let candidate = raw.replace(/[.,;!?]+$/g, '');
    while (
      candidate.endsWith(')') &&
      (candidate.match(/\(/g) || []).length < (candidate.match(/\)/g) || []).length
    ) {
      candidate = candidate.slice(0, -1);
    }
    try {
      const u = new URL(candidate);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') continue;
      if (!u.hostname || !u.hostname.includes('.')) continue;
      const href = u.href;
      if (!seen.has(href)) {
        seen.add(href);
        out.push(href);
      }
    } catch {
      // ignore invalid URL candidate
    }
  }
  return out;
}

export function evaluateChatAccess({ chatId, text = '', allowedChatId = '' }) {
  const incomingId = chatId != null ? String(chatId).trim() : '';
  const allowedId = allowedChatId != null ? String(allowedChatId).trim() : '';
  const trimmedText = String(text || '').trim();
  const isStartCmd = /^\/start(?:@[a-z0-9_]+)?(?:\s|$)/i.test(trimmedText);

  if (!incomingId) {
    return { action: 'ignore', reason: 'missing_chat_id' };
  }

  if (allowedId) {
    if (incomingId !== allowedId) {
      return { action: 'ignore', reason: 'unauthorized_chat' };
    }
    return { action: 'allow', reason: 'authorized' };
  }

  // allowedChatId is NOT configured yet: never start analysis; only reply with chat_id on /start
  if (isStartCmd) {
    return {
      action: 'reply_chat_id',
      reason: 'setup_chat_id',
      replyText: [
        `VideoRadar kurulumu için Chat ID numaranız: ${incomingId}`,
        'Bu numarayı yerel panelde Ayarlar → Entegrasyonlar → İzinli Chat ID alanına yapıştırıp kaydedin.',
        'Güvenlik gereği Chat ID tanımlanmadan link analizi başlatılmaz.',
      ].join('\n'),
    };
  }

  return { action: 'ignore', reason: 'chat_id_not_configured' };
}

export function classifyTelegramMedia(msg) {
  if (!msg || typeof msg !== 'object') return null;

  const caption = String(msg.caption || '').trim();
  const mediaGroupId = msg.media_group_id ? String(msg.media_group_id) : null;
  const messageId = typeof msg.message_id === 'number' ? msg.message_id : 0;

  if (Array.isArray(msg.photo) && msg.photo.length > 0) {
    const best = msg.photo[msg.photo.length - 1];
    if (best?.file_id) {
      return {
        kind: 'photo',
        fileId: String(best.file_id),
        fileUniqueId: best.file_unique_id ? String(best.file_unique_id) : null,
        fileSize: Number.isFinite(Number(best.file_size)) ? Number(best.file_size) : null,
        mimeType: 'image/jpeg',
        fileName: null,
        mediaGroupId,
        caption,
        messageId,
      };
    }
  }

  if (msg.video && msg.video.file_id) {
    return {
      kind: 'video',
      fileId: String(msg.video.file_id),
      fileUniqueId: msg.video.file_unique_id ? String(msg.video.file_unique_id) : null,
      fileSize: Number.isFinite(Number(msg.video.file_size)) ? Number(msg.video.file_size) : null,
      mimeType: String(msg.video.mime_type || 'video/mp4'),
      fileName: msg.video.file_name ? String(msg.video.file_name) : null,
      duration: Number.isFinite(Number(msg.video.duration)) ? Number(msg.video.duration) : null,
      mediaGroupId,
      caption,
      messageId,
    };
  }

  if (msg.document && msg.document.file_id) {
    const mime = String(msg.document.mime_type || '').toLowerCase();
    if (mime.startsWith('image/')) {
      return {
        kind: 'photo',
        fileId: String(msg.document.file_id),
        fileUniqueId: msg.document.file_unique_id ? String(msg.document.file_unique_id) : null,
        fileSize: Number.isFinite(Number(msg.document.file_size)) ? Number(msg.document.file_size) : null,
        mimeType: mime,
        fileName: msg.document.file_name ? String(msg.document.file_name) : null,
        mediaGroupId,
        caption,
        messageId,
      };
    }
    if (mime.startsWith('video/')) {
      return {
        kind: 'video',
        fileId: String(msg.document.file_id),
        fileUniqueId: msg.document.file_unique_id ? String(msg.document.file_unique_id) : null,
        fileSize: Number.isFinite(Number(msg.document.file_size)) ? Number(msg.document.file_size) : null,
        mimeType: mime,
        fileName: msg.document.file_name ? String(msg.document.file_name) : null,
        duration: null,
        mediaGroupId,
        caption,
        messageId,
      };
    }
  }

  return null;
}

export function isTelegramFileTooBig(fileSize, maxBytes = TELEGRAM_MAX_FILE_BYTES) {
  return fileSize != null && Number.isFinite(Number(fileSize)) && Number(fileSize) > maxBytes;
}

export function splitTelegramMessage(text, maxLen = TELEGRAM_MAX_MESSAGE_LENGTH) {
  const clean = String(text || '').trim();
  if (!clean) return [];
  const limit = Math.max(200, Math.min(TELEGRAM_MAX_MESSAGE_LENGTH, Number(maxLen) || TELEGRAM_MAX_MESSAGE_LENGTH));
  if (clean.length <= limit) return [clean];

  const chunks = [];
  let remaining = clean;

  while (remaining.length > limit) {
    let splitIdx = remaining.lastIndexOf('\n\n', limit);
    if (splitIdx < Math.floor(limit * 0.4)) {
      splitIdx = remaining.lastIndexOf('\n', limit);
    }
    if (splitIdx < Math.floor(limit * 0.4)) {
      splitIdx = remaining.lastIndexOf(' ', limit);
    }
    if (splitIdx <= 0) {
      splitIdx = limit;
    }

    const part = remaining.slice(0, splitIdx).trim();
    if (part) chunks.push(part);
    remaining = remaining.slice(splitIdx).trim();
  }

  if (remaining) chunks.push(remaining);
  return chunks;
}

export function formatTelegramHelpMessage() {
  return [
    '🤖 VideoRadar Bot Yardım:',
    '• Link, ekran görüntüsü (tek veya albüm) ya da kısa MP4 (≤20 MB) gönder → otomatik analiz edip özet döner.',
    '• /sor <soru> → Yerel kütüphanende kurulu olmayan araçları ara ve kıyasla (hepsi için: /sor tümü <soru>).',
    '• /durum → Aktif analiz kuyruğunu ve son 3 raporu göster.',
  ].join('\n');
}

export function formatTelegramLibraryAnswer(answer, panelBaseUrl = 'http://localhost:3050') {
  const rawReply = String(answer?.reply || '').trim();
  const baseReply =
    rawReply || 'Kütüphane yanıtı oluşturulamadı; lütfen soruyu biraz daha netleştirip tekrar dene.';
  const refs = Array.isArray(answer?.referencedItems) ? answer.referencedItems.slice(0, 5) : [];
  if (refs.length === 0) return baseReply;

  const base = String(panelBaseUrl || 'http://localhost:3050').replace(/\/+$/, '');
  const refLines = refs.map(
    (r) => `• ${compactSingleLine(r.name || r.canonicalId, 60)} → ${base}/?report=${encodeURIComponent(r.reportId)}`
  );
  return `${baseReply}\n\n📎 İlgili raporlar:\n${refLines.join('\n')}`;
}

function compactSingleLine(str, maxLen = 200) {
  const clean = String(str || '').replace(/\s+/g, ' ').trim();
  if (!clean) return '';
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1).trimEnd()}…`;
}

export function formatTelegramResultSummary({
  displayTitle,
  credibilityScore,
  usefulnessScore,
  usefulnessReason,
  executiveSummary,
  videoId,
  panelBaseUrl = 'http://localhost:3050',
  isDuplicate = false,
}) {
  const title = compactSingleLine(displayTitle || videoId || 'Rapor', 90);
  const cred = credibilityScore != null ? `${credibilityScore}/10` : '—/10';
  const useful = usefulnessScore != null ? `${usefulnessScore}/10` : '—/10';
  const reason = compactSingleLine(usefulnessReason || executiveSummary || 'Özet panelde hazır.', 210);
  const base = String(panelBaseUrl || 'http://localhost:3050').replace(/\/+$/, '');
  const reportLink = videoId ? `${base}/?report=${encodeURIComponent(videoId)}` : base;

  const lines = [
    `${isDuplicate ? '📌 Zaten arşivde: ' : '✅ '}${title}`,
    `Gerçeklik ${cred} · Fayda ${useful}`,
    reason,
    `Panel: ${reportLink}`,
  ];
  return lines.join('\n');
}

export function formatTelegramErrorMessage(errorText, sourceHint = '') {
  const reason = compactSingleLine(errorText || 'İçerik işlenirken bir hata oluştu.', 180);
  const prefix = sourceHint ? `❌ (${compactSingleLine(sourceHint, 40)}) ` : '❌ ';
  return `${prefix}${reason}`;
}

export function formatTelegramStatusMessage({ runningCount = 0, queuedCount = 0, recentReports = [] }) {
  const header = `📡 VideoRadar Durum: ${runningCount} çalışıyor · ${queuedCount} sırada`;
  if (!Array.isArray(recentReports) || recentReports.length === 0) {
    return `${header}\nHenüz tamamlanan rapor yok.`;
  }
  const top3 = recentReports.slice(0, 3).map((r, idx) => {
    const title = compactSingleLine(r.displayTitle || r.videoId, 52);
    const cred = r.credibilityScore != null ? r.credibilityScore : '—';
    const useful = r.usefulnessScore != null ? r.usefulnessScore : '—';
    return `${idx + 1}. ${title} (G:${cred}/10 · F:${useful}/10)`;
  });
  return [header, 'Son raporlar:', ...top3].join('\n');
}

export class TelegramBotController {
  constructor({
    panelBaseUrl = 'http://localhost:3050',
    onSubmitUrls,
    onSubmitPhotos,
    onSubmitVideo,
    onAskLibrary,
    onGetStatus,
    albumDebounceMs = TELEGRAM_ALBUM_DEBOUNCE_MS,
    downloadFile = null,
    logger = console,
  }) {
    this.panelBaseUrl = panelBaseUrl;
    this.onSubmitUrls = onSubmitUrls;
    this.onSubmitPhotos = onSubmitPhotos;
    this.onSubmitVideo = onSubmitVideo;
    this.onAskLibrary = onAskLibrary;
    this.onGetStatus = onGetStatus;
    this.albumDebounceMs = Math.max(50, Number(albumDebounceMs) || TELEGRAM_ALBUM_DEBOUNCE_MS);
    this._customDownloadFile = typeof downloadFile === 'function' ? downloadFile : null;
    this.logger = logger;

    this.config = { enabled: false, botToken: '', allowedChatId: '' };
    this.running = false;
    this.connected = false;
    this.botUsername = null;
    this.lastPollAt = null;
    this.lastError = null;
    this.offset = 0;
    this.backoffMs = 0;

    this._pollAbort = null;
    this._loopPromise = null;
    this._sleepTimer = null;
    this._sleepResolve = null;
    this._pendingJobs = new Map(); // jobId -> { chatId, sourceUrl }
    this._albumBuffers = new Map(); // `${chatId}:${mediaGroupId}` -> { chatId, mediaGroupId, items, timer }
    this._generation = 0;
  }

  getStatus() {
    return {
      running: this.running,
      connected: this.connected,
      botUsername: this.botUsername,
      lastPollAt: this.lastPollAt,
      lastError: this.lastError,
      backoffMs: this.backoffMs,
    };
  }

  reconfigure(nextConfig = {}) {
    const next = {
      enabled: Boolean(nextConfig.enabled),
      botToken: String(nextConfig.botToken || '').trim(),
      allowedChatId: String(nextConfig.allowedChatId || '').trim(),
    };

    const tokenChanged = next.botToken !== this.config.botToken;
    const enabledChanged = next.enabled !== this.config.enabled;
    this.config = next;

    if (!next.enabled || !next.botToken) {
      this.stop();
      this.lastError = null;
      return;
    }

    if (!this.running || tokenChanged || enabledChanged) {
      this.stop();
      this.start();
    }
  }

  start() {
    if (!this.config.enabled || !this.config.botToken) return;
    if (this.running) return;
    this.running = true;
    this.connected = false;
    this.botUsername = null;
    this.lastError = null;
    this.backoffMs = 0;
    const gen = ++this._generation;
    this._loopPromise = this._runLoop(gen);
  }

  stop() {
    this.running = false;
    this.connected = false;
    this._generation += 1;
    if (this._pollAbort) {
      try {
        this._pollAbort.abort();
      } catch {
        // ignore
      }
      this._pollAbort = null;
    }
    if (this._sleepTimer) {
      clearTimeout(this._sleepTimer);
      this._sleepTimer = null;
    }
    if (this._sleepResolve) {
      const r = this._sleepResolve;
      this._sleepResolve = null;
      r();
    }
    for (const buf of this._albumBuffers.values()) {
      if (buf.timer) clearTimeout(buf.timer);
    }
    this._albumBuffers.clear();
  }

  _sleep(ms) {
    return new Promise((resolve) => {
      this._sleepResolve = resolve;
      this._sleepTimer = setTimeout(() => {
        this._sleepTimer = null;
        this._sleepResolve = null;
        resolve();
      }, ms);
    });
  }

  async _callApi(method, payload = null, timeoutMs = 15000, externalController = null) {
    const token = this.config.botToken;
    if (!token) throw new Error('Telegram bot token ayarlı değil.');

    const controller = externalController || new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const url = `https://api.telegram.org/bot${token}/${method}`;
      const init = payload
        ? {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
            signal: controller.signal,
          }
        : {
            method: 'GET',
            signal: controller.signal,
          };

      const res = await fetch(url, init);
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        const desc = data?.description || `HTTP ${res.status}`;
        const err = new Error(`Telegram API (${method}): ${desc}`);
        err.statusCode = res.status;
        throw err;
      }
      return data.result;
    } finally {
      clearTimeout(timer);
    }
  }

  async _downloadFile(fileId, { maxBytes = TELEGRAM_MAX_FILE_BYTES, timeoutMs = 45000 } = {}) {
    if (this._customDownloadFile) {
      return this._customDownloadFile(fileId, { maxBytes, timeoutMs });
    }

    const token = this.config.botToken;
    if (!token) throw new Error('Telegram bot token ayarlı değil.');

    const fileInfo = await this._callApi('getFile', { file_id: fileId }, 15000);
    if (isTelegramFileTooBig(fileInfo?.file_size, maxBytes)) {
      const err = new Error('Dosya 20 MB Telegram Bot API sınırını aşıyor.');
      err.code = 'TELEGRAM_FILE_TOO_BIG';
      throw err;
    }
    if (!fileInfo?.file_path) {
      throw new Error('Telegram dosya yolu alınamadı.');
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const downloadUrl = `https://api.telegram.org/file/bot${token}/${fileInfo.file_path}`;
      const res = await fetch(downloadUrl, { signal: controller.signal });
      if (!res.ok) {
        throw new Error(`Telegram dosya indirilemedi (HTTP ${res.status}).`);
      }

      const contentLen = Number(res.headers.get('content-length') || 0);
      if (contentLen > maxBytes) {
        const err = new Error('Dosya 20 MB Telegram Bot API sınırını aşıyor.');
        err.code = 'TELEGRAM_FILE_TOO_BIG';
        throw err;
      }

      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length > maxBytes) {
        const err = new Error('Dosya 20 MB Telegram Bot API sınırını aşıyor.');
        err.code = 'TELEGRAM_FILE_TOO_BIG';
        throw err;
      }

      return {
        buffer: buf,
        filePath: String(fileInfo.file_path),
        fileSize: buf.length,
      };
    } finally {
      clearTimeout(timer);
    }
  }

  async sendMessage(chatId, text) {
    if (!chatId || !text || !this.config.botToken) return false;
    const chunks = splitTelegramMessage(text, TELEGRAM_MAX_MESSAGE_LENGTH);
    if (chunks.length === 0) return false;

    let allOk = true;
    for (const chunk of chunks) {
      try {
        await this._callApi(
          'sendMessage',
          {
            chat_id: chatId,
            text: chunk,
            disable_web_page_preview: true,
          },
          12000
        );
      } catch (err) {
        allOk = false;
        this.logger.warn?.(`[TELEGRAM_SEND_ERR] ${err.message}`);
      }
    }
    return allOk;
  }

  notifyJobFinished(job, report = null) {
    if (!job?.jobId) return;
    const tracked = this._pendingJobs.get(job.jobId);
    if (!tracked) return;
    this._pendingJobs.delete(job.jobId);

    if (job.stage === 'done' && report) {
      const summary = formatTelegramResultSummary({
        displayTitle: report.displayTitle || report.video?.title || job.videoId,
        credibilityScore: report.credibilityScore,
        usefulnessScore: report.usefulnessScore,
        usefulnessReason: report.usefulnessReason,
        executiveSummary: report.executiveSummary,
        videoId: job.videoId,
        panelBaseUrl: this.panelBaseUrl,
        isDuplicate: false,
      });
      this.sendMessage(tracked.chatId, summary);
    } else if (job.stage === 'error') {
      const msg = formatTelegramErrorMessage(job.error || job.message || 'Analiz başarısız oldu.');
      this.sendMessage(tracked.chatId, msg);
    }
  }

  async _verifyBot(gen) {
    const me = await this._callApi('getMe', null, 12000);
    if (gen !== this._generation) return false;
    this.botUsername = me?.username || null;
    this.connected = true;
    this.lastError = null;
    this.logger.log?.(
      `  Telegram : Bağlı (@${this.botUsername || 'bot'})${this.config.allowedChatId ? '' : ' — Chat ID kurulumu bekleniyor'}`
    );
    return true;
  }

  _queueAlbumPhoto(chatId, media) {
    const key = `${chatId}:${media.mediaGroupId}`;
    let entry = this._albumBuffers.get(key);
    if (!entry) {
      entry = {
        chatId,
        mediaGroupId: media.mediaGroupId,
        items: [],
        timer: null,
      };
      this._albumBuffers.set(key, entry);
    }

    if (entry.items.length < TELEGRAM_MAX_ALBUM_PHOTOS) {
      entry.items.push(media);
    }

    if (entry.timer) {
      clearTimeout(entry.timer);
    }

    entry.timer = setTimeout(() => {
      this._albumBuffers.delete(key);
      entry.items.sort((a, b) => (a.messageId || 0) - (b.messageId || 0));
      const captions = [];
      for (const it of entry.items) {
        if (it.caption && !captions.includes(it.caption)) {
          captions.push(it.caption);
        }
      }
      this._processPhotoBatch({
        chatId: entry.chatId,
        items: entry.items,
        caption: captions.join('\n').trim(),
        mediaGroupId: entry.mediaGroupId,
      }).catch((err) => {
        this.logger.warn?.(`[TELEGRAM_ALBUM_ERR] ${err.message}`);
      });
    }, this.albumDebounceMs);
  }

  async _processPhotoBatch({ chatId, items, caption = '', mediaGroupId = null }) {
    if (!this.onSubmitPhotos) return;
    const limited = (Array.isArray(items) ? items : []).slice(0, TELEGRAM_MAX_ALBUM_PHOTOS);
    if (limited.length === 0) return;

    const downloaded = [];
    let skippedTooBig = 0;

    for (const item of limited) {
      if (isTelegramFileTooBig(item.fileSize, TELEGRAM_MAX_FILE_BYTES)) {
        skippedTooBig += 1;
        continue;
      }
      try {
        const fileData = await this._downloadFile(item.fileId, {
          maxBytes: TELEGRAM_MAX_FILE_BYTES,
          timeoutMs: 30000,
        });
        downloaded.push({
          buffer: fileData.buffer,
          filePath: fileData.filePath,
          fileName: item.fileName || null,
          mimeType: item.mimeType || 'image/jpeg',
        });
      } catch (err) {
        if (err?.code === 'TELEGRAM_FILE_TOO_BIG' || /file is too big/i.test(err?.message || '')) {
          skippedTooBig += 1;
        } else {
          this.logger.warn?.(`[TELEGRAM_PHOTO_DL_ERR] ${err.message}`);
        }
      }
    }

    if (downloaded.length === 0) {
      const msg =
        skippedTooBig > 0
          ? TELEGRAM_IMAGE_TOO_BIG_MESSAGE
          : formatTelegramErrorMessage('Gönderilen görsel(ler) Telegram üzerinden indirilemedi.');
      await this.sendMessage(chatId, msg);
      return;
    }

    try {
      const result = await this.onSubmitPhotos({
        photos: downloaded,
        caption,
        mediaGroupId,
        chatId,
      });
      const job = result?.job || null;
      if (job?.jobId) {
        this._pendingJobs.set(job.jobId, {
          chatId,
          sourceUrl: mediaGroupId ? `telegram:album:${mediaGroupId}` : 'telegram:photo',
        });
        const confirmMsg =
          downloaded.length === 1
            ? '⏳ Görsel alındı; analiz bitince özet buraya gelecek.'
            : `⏳ ${downloaded.length} görsellik albüm tek slayt analizine alındı; bitince özet buraya gelecek.`;
        await this.sendMessage(chatId, confirmMsg);
      }
    } catch (err) {
      await this.sendMessage(chatId, formatTelegramErrorMessage(err?.message || 'Görsel paketi oluşturulamadı.'));
    }
  }

  async _processVideoMessage(chatId, media) {
    if (isTelegramFileTooBig(media.fileSize, TELEGRAM_MAX_FILE_BYTES)) {
      await this.sendMessage(chatId, TELEGRAM_VIDEO_TOO_BIG_MESSAGE);
      return;
    }
    if (!this.onSubmitVideo) return;

    try {
      const fileData = await this._downloadFile(media.fileId, {
        maxBytes: TELEGRAM_MAX_FILE_BYTES,
        timeoutMs: 60000,
      });
      const result = await this.onSubmitVideo({
        buffer: fileData.buffer,
        filePath: fileData.filePath,
        fileName: media.fileName || null,
        mimeType: media.mimeType || 'video/mp4',
        caption: media.caption || '',
        chatId,
      });
      const job = result?.job || null;
      if (job?.jobId) {
        this._pendingJobs.set(job.jobId, { chatId, sourceUrl: 'telegram:video' });
        await this.sendMessage(chatId, '⏳ Video indirildi; Whisper + analiz kuyruğuna alındı, bitince özet buraya gelecek.');
      }
    } catch (err) {
      if (err?.code === 'TELEGRAM_FILE_TOO_BIG' || /file is too big/i.test(err?.message || '')) {
        await this.sendMessage(chatId, TELEGRAM_VIDEO_TOO_BIG_MESSAGE);
        return;
      }
      await this.sendMessage(chatId, formatTelegramErrorMessage(err?.message || 'Video indirilemedi.'));
    }
  }

  async _handleSorCommand(chatId, question) {
    const cleanQuestion = String(question || '').trim();
    if (!cleanQuestion) {
      await this.sendMessage(chatId, 'Örnek kullanım: /sor ücretsiz hosting için elimde ne var? (Kurulu olanlar dahil: /sor tümü ...)');
      return;
    }
    if (!this.onAskLibrary) {
      await this.sendMessage(chatId, '❌ Kütüphane sohbet motoru şu an bağlı değil.');
      return;
    }

    let effectiveQuestion = cleanQuestion;
    let excludeInstalled = true;
    const allPrefixMatch = cleanQuestion.match(/^(?:tümü|tumu)(?:\s+([\s\S]+))?$/i);
    if (allPrefixMatch) {
      excludeInstalled = false;
      effectiveQuestion = String(allPrefixMatch[1] || '').trim();
      if (!effectiveQuestion) {
        await this.sendMessage(chatId, 'Örnek kullanım: /sor tümü ücretsiz hosting için elimde ne var?');
        return;
      }
    }

    await this.sendMessage(chatId, '🔎 Kütüphanen taranıyor...');
    try {
      const answer = await this.onAskLibrary(effectiveQuestion, { chatId, excludeInstalled });
      const formatted = formatTelegramLibraryAnswer(answer, this.panelBaseUrl);
      await this.sendMessage(chatId, formatted);
    } catch (err) {
      await this.sendMessage(chatId, formatTelegramErrorMessage(err?.message || 'Kütüphane sorgusu başarısız oldu.'));
    }
  }

  async _handleUpdate(update) {
    const msg = update?.message;
    if (!msg) return;

    const chatId = msg.chat?.id;
    const text = msg.text || msg.caption || '';
    const access = evaluateChatAccess({
      chatId,
      text,
      allowedChatId: this.config.allowedChatId,
    });

    if (access.action === 'ignore') {
      return;
    }
    if (access.action === 'reply_chat_id') {
      await this.sendMessage(chatId, access.replyText);
      return;
    }

    const trimmed = text.trim();
    if (/^\/start(?:@[a-z0-9_]+)?(?:\s|$)/i.test(trimmed)) {
      await this.sendMessage(
        chatId,
        'VideoRadar hazır. Link, ekran görüntüsü (tek/albüm) veya kısa MP4 (≤20 MB) gönderin; kütüphane sorgusu için /sor, yardım için /yardim yazın.'
      );
      return;
    }

    if (/^\/(?:yardim|yardım|help)(?:@[a-z0-9_]+)?(?:\s|$)/i.test(trimmed)) {
      await this.sendMessage(chatId, formatTelegramHelpMessage());
      return;
    }

    if (/^\/durum(?:@[a-z0-9_]+)?(?:\s|$)/i.test(trimmed)) {
      const statusData = this.onGetStatus ? this.onGetStatus() : { runningCount: 0, queuedCount: 0, recentReports: [] };
      await this.sendMessage(chatId, formatTelegramStatusMessage(statusData));
      return;
    }

    const sorMatch = trimmed.match(/^\/sor(?:@[a-z0-9_]+)?(?:\s+([\s\S]+))?$/i);
    if (sorMatch) {
      const question = sorMatch[1] || '';
      // Run asynchronously so long /sor queries do not stall incoming updates or album timers
      this._handleSorCommand(chatId, question).catch((err) => {
        this.logger.warn?.(`[TELEGRAM_SOR_ERR] ${err.message}`);
      });
      return;
    }

    // Media handling: photo, image document, album (media_group_id), short video (<= 20 MB)
    const media = classifyTelegramMedia(msg);
    if (media) {
      if (media.kind === 'photo') {
        if (media.mediaGroupId) {
          this._queueAlbumPhoto(chatId, media);
        } else {
          await this._processPhotoBatch({
            chatId,
            items: [media],
            caption: media.caption,
            mediaGroupId: null,
          });
        }
        return;
      }
      if (media.kind === 'video') {
        await this._processVideoMessage(chatId, media);
        return;
      }
    }

    const urls = extractTelegramUrls(trimmed);
    if (urls.length === 0) {
      await this.sendMessage(
        chatId,
        'Mesajda geçerli bir link veya desteklenen medya bulunamadı. Link, ekran görüntüsü, kısa video gönderin veya /yardim yazın.'
      );
      return;
    }

    if (!this.onSubmitUrls) return;
    const result = this.onSubmitUrls(urls, { source: 'telegram', chatId });
    const startedJobs = result?.jobs || [];
    const duplicates = result?.duplicates || [];

    for (const dup of duplicates) {
      const dupText = formatTelegramResultSummary({
        displayTitle: dup.displayTitle,
        credibilityScore: dup.credibilityScore,
        usefulnessScore: dup.usefulnessScore,
        usefulnessReason: dup.usefulnessReason,
        executiveSummary: dup.executiveSummary,
        videoId: dup.videoId,
        panelBaseUrl: this.panelBaseUrl,
        isDuplicate: true,
      });
      await this.sendMessage(chatId, dupText);
    }

    if (startedJobs.length > 0) {
      for (const job of startedJobs) {
        this._pendingJobs.set(job.jobId, { chatId, sourceUrl: job.source });
      }
      const confirmMsg =
        startedJobs.length === 1
          ? '⏳ Kuyruğa alındı; analiz bitince özet buraya gelecek.'
          : `⏳ ${startedJobs.length} bağlantı sırayla kuyruğa alındı; bittikçe özetler gelecek.`;
      await this.sendMessage(chatId, confirmMsg);
    }
  }

  async _runLoop(gen) {
    while (this.running && gen === this._generation) {
      try {
        if (!this.connected) {
          const ok = await this._verifyBot(gen);
          if (!ok) break;
        }

        const controller = new AbortController();
        this._pollAbort = controller;
        const updates = await this._callApi(
          'getUpdates',
          {
            offset: this.offset,
            timeout: 25,
            allowed_updates: ['message'],
          },
          35000,
          controller
        );
        this._pollAbort = null;

        if (!this.running || gen !== this._generation) break;

        this.lastPollAt = new Date().toISOString();
        this.lastError = null;
        this.backoffMs = 0;

        if (Array.isArray(updates)) {
          for (const upd of updates) {
            if (typeof upd.update_id === 'number' && upd.update_id >= this.offset) {
              this.offset = upd.update_id + 1;
            }
            try {
              await this._handleUpdate(upd);
            } catch (err) {
              this.logger.warn?.(`[TELEGRAM_UPDATE_ERR] ${err.message}`);
            }
          }
        }
      } catch (err) {
        this._pollAbort = null;
        if (!this.running || gen !== this._generation) break;

        // Abort during clean shutdown shouldn't log noisy errors
        if (err?.name === 'AbortError' && !this.running) break;

        this.connected = false;
        this.lastError = err?.message || 'Bağlantı hatası';
        this.backoffMs = this.backoffMs ? Math.min(60000, this.backoffMs * 2) : 2000;
        this.logger.warn?.(
          `[TELEGRAM_POLL_RETRY] ${this.lastError} (${Math.round(this.backoffMs / 1000)} sn sonra tekrar denenecek)`
        );
        await this._sleep(this.backoffMs);
      }
    }
  }
}
