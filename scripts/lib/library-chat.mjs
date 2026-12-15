import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { sanitizeId } from './media.mjs';

const SAFE_ID_RE = /^[a-z0-9_-]{1,80}$/i;
const ALLOWED_USER_NOTE_STATUSES = new Set(['saved', 'installed', 'rejected']);

export const STANDARD_ITEM_TAGS = [
  'AI / MCP',
  'Web',
  'Bulut / Sunucu',
  'Güvenlik',
  'Otomasyon',
  'Veritabanı',
  'Oyun / Grafik',
  'Verimlilik',
  'Diğer',
];

export const ACTION_TYPE_RANK = {
  installable_tool: 3,
  project_practice: 2,
  info_only: 1,
};

export const LIBRARY_CHAT_JSON_SCHEMA = {
  type: 'object',
  properties: {
    reply: { type: 'string' },
    referencedItems: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          canonicalId: { type: 'string' },
          name: { type: 'string' },
          reportId: { type: 'string' },
        },
        required: ['canonicalId', 'name', 'reportId'],
      },
    },
  },
  required: ['reply', 'referencedItems'],
};

function safeReadJson(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

export function normalizeItemTags(rawTags) {
  if (!Array.isArray(rawTags)) return ['Diğer'];
  const out = [];
  for (const t of rawTags) {
    const clean = String(t || '').trim();
    const match = STANDARD_ITEM_TAGS.find((std) => std.toLowerCase() === clean.toLowerCase());
    if (match && !out.includes(match)) out.push(match);
  }
  return out.length > 0 ? out.slice(0, 3) : ['Diğer'];
}

export function buildCompactAgentNoteFallback(item) {
  const candidate = String(
    item.agentNote || item.shouldInstallNote || item.setupConflict?.recommendation || ''
  )
    .replace(/\s+/g, ' ')
    .trim();
  if (candidate) {
    if (candidate.length <= 150) return candidate;
    const sent = candidate.match(/^(.+?[.!?])(?:\s+|$)/);
    if (sent && sent[1].length >= 24 && sent[1].length <= 150) return sent[1].trim();
    const slice = candidate.slice(0, 149);
    const sp = slice.lastIndexOf(' ');
    return `${(sp >= 50 ? slice.slice(0, sp) : slice).replace(/[,;:\-\s]+$/, '')}…`;
  }
  if (item.alreadyInstalled) {
    return 'Ortamında zaten mevcut; ekstra kurulum yapmadan kullanabilirsin.';
  }
  return '';
}

export function normalizeItemFields(item) {
  const canonicalId =
    item.canonicalId ||
    sanitizeId(item.name || 'item').replace(/_/g, '-');
  const actionType = ['installable_tool', 'project_practice', 'info_only'].includes(item.actionType)
    ? item.actionType
    : item.commands?.length || item.agentActionPrompt
      ? 'installable_tool'
      : 'info_only';
  return {
    ...item,
    canonicalId,
    actionType,
    alreadyInstalled: Boolean(item.alreadyInstalled),
    agentNote: buildCompactAgentNoteFallback(item),
    tags: normalizeItemTags(item.tags),
  };
}

export function computeEffectiveStatus(alreadyInstalled, userNoteEntry) {
  if (userNoteEntry?.status && ALLOWED_USER_NOTE_STATUSES.has(userNoteEntry.status)) {
    return { status: userNoteEntry.status, isAuto: false };
  }
  if (userNoteEntry?.manualClear === true) {
    return { status: null, isAuto: false };
  }
  if (Boolean(alreadyInstalled)) {
    return { status: 'installed', isAuto: true };
  }
  return { status: null, isAuto: false };
}

export const ALLOWED_CHAT_SCOPES = new Set(['all', 'installed', 'uninstalled', 'active_filter']);

const SCOPE_LABELS = {
  all: 'Tüm Arşiv',
  installed: 'Sadece Kurulu',
  uninstalled: 'Kurulmamış',
  active_filter: 'Aktif Filtre',
};

export function normalizeChatScope(rawScope, { excludeInstalled = false } = {}) {
  const clean = String(rawScope || '').trim().toLowerCase();
  if (ALLOWED_CHAT_SCOPES.has(clean)) return clean;
  if (excludeInstalled) return 'uninstalled';
  return 'all';
}

export function mapEffectiveStatusToTurkish(eff) {
  if (!eff || !eff.status) return 'yeni';
  if (eff.status === 'installed') return 'kurulu';
  if (eff.status === 'saved') return 'bakacagim';
  if (eff.status === 'rejected') return 'ise_yaramadi';
  return 'yeni';
}

export function isChatItemAutoHidden(item, effStatus) {
  if (effStatus === 'saved' || effStatus === 'installed') return false;
  if (effStatus === 'rejected') return true;
  if (item.usefulnessScore != null && Number(item.usefulnessScore) <= 5) return true;
  if (item.credibilityScore != null && Number(item.credibilityScore) <= 4) return true;
  return false;
}

export function buildLibraryChatCatalog({
  reportsDir,
  userNotes = {},
  scope = null,
  activeFilterCanonicalIds = [],
  focusedCanonicalId = null,
  selectedCanonicalIds = [],
  excludeInstalled = false,
  excludeSaved = false,
} = {}) {
  const resolvedScope = normalizeChatScope(scope, { excludeInstalled });
  const catalogMap = new Map();
  const explicitSet = new Set(
    [
      ...(Array.isArray(selectedCanonicalIds) ? selectedCanonicalIds : []),
      ...(focusedCanonicalId ? [focusedCanonicalId] : []),
    ]
      .map((id) => String(id || '').trim().toLowerCase())
      .filter(Boolean)
  );
  const activeFilterSet = new Set(
    (Array.isArray(activeFilterCanonicalIds) ? activeFilterCanonicalIds : [])
      .map((id) => String(id || '').trim().toLowerCase())
      .filter(Boolean)
  );

  if (reportsDir && fs.existsSync(reportsDir)) {
    const files = fs
      .readdirSync(reportsDir)
      .filter((f) => f.endsWith('.json'))
      .sort();

    for (const file of files) {
      const reportId = file.slice(0, -5);
      if (!SAFE_ID_RE.test(reportId)) continue;
      const report = safeReadJson(path.join(reportsDir, file));
      if (!report || !Array.isArray(report.items)) continue;

      const repCred = Number.isFinite(Number(report.credibilityScore)) ? Number(report.credibilityScore) : 0;
      const repUseful =
        report.usefulnessScore != null && Number.isFinite(Number(report.usefulnessScore))
          ? Number(report.usefulnessScore)
          : null;
      const analyzedAt = String(report.analyzedAt || '');

      for (const rawItem of report.items) {
        if (!rawItem || typeof rawItem !== 'object') continue;
        const item = normalizeItemFields(rawItem);
        const key = String(item.canonicalId || '').trim();
        if (!key) continue;

        const cleanSummary = String(item.summary || '')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 200);
        const cleanAgentNote = String(item.agentNote || '')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 150);

        if (!catalogMap.has(key)) {
          catalogMap.set(key, {
            canonicalId: key,
            name: String(item.name || key).trim(),
            summary: cleanSummary,
            agentNote: cleanAgentNote,
            tags: [...item.tags],
            actionType: item.actionType,
            credibilityScore: repCred,
            usefulnessScore: repUseful,
            alreadyInstalled: Boolean(item.alreadyInstalled),
            reportMeta: [{ reportId, analyzedAt, usefulness: repUseful ?? -1, credibility: repCred }],
          });
        } else {
          const existing = catalogMap.get(key);
          if (cleanSummary.length > existing.summary.length) existing.summary = cleanSummary;
          if (cleanAgentNote.length > existing.agentNote.length) existing.agentNote = cleanAgentNote;
          if ((ACTION_TYPE_RANK[item.actionType] || 0) > (ACTION_TYPE_RANK[existing.actionType] || 0)) {
            existing.actionType = item.actionType;
          }
          existing.credibilityScore = Math.max(existing.credibilityScore, repCred);
          if (repUseful != null) {
            existing.usefulnessScore =
              existing.usefulnessScore != null ? Math.max(existing.usefulnessScore, repUseful) : repUseful;
          }
          if (item.alreadyInstalled) existing.alreadyInstalled = true;
          for (const t of item.tags) {
            if (!existing.tags.includes(t)) existing.tags.push(t);
          }
          if (!existing.reportMeta.some((r) => r.reportId === reportId)) {
            existing.reportMeta.push({ reportId, analyzedAt, usefulness: repUseful ?? -1, credibility: repCred });
          }
        }
      }
    }
  }

  const catalog = [];
  const allCatalog = [];
  const rejectedNames = [];
  let hiddenLowCount = 0;
  let excludedInstalledCount = 0;
  let excludedSavedCount = 0;

  for (const entry of catalogMap.values()) {
    entry.reportMeta.sort(
      (a, b) =>
        b.usefulness - a.usefulness ||
        b.credibility - a.credibility ||
        String(b.analyzedAt).localeCompare(String(a.analyzedAt))
    );
    const noteEntry = userNotes[entry.canonicalId] || null;
    const eff = computeEffectiveStatus(entry.alreadyInstalled, noteEntry);
    const status = mapEffectiveStatusToTurkish(eff);
    const effectiveStatus = eff.status ? (eff.isAuto ? 'installed (oto)' : eff.status) : null;

    const itemObj = {
      canonicalId: entry.canonicalId,
      name: entry.name,
      actionType: entry.actionType,
      summary: entry.summary,
      agentNote: entry.agentNote,
      tags: entry.tags,
      credibilityScore: entry.credibilityScore,
      usefulnessScore: entry.usefulnessScore,
      status,
      autoInstalled: Boolean(eff.status === 'installed' && eff.isAuto),
      effectiveStatus,
      userNote: typeof noteEntry?.note === 'string' ? noteEntry.note : '',
      reportIds: entry.reportMeta.map((r) => r.reportId),
    };

    allCatalog.push(itemObj);

    const lowerKey = entry.canonicalId.toLowerCase();
    const isExplicitlySelected = explicitSet.has(lowerKey);
    if (status === 'ise_yaramadi') {
      rejectedNames.push(entry.name);
    }

    if (!isExplicitlySelected) {
      if (resolvedScope === 'installed') {
        if (status !== 'kurulu') continue;
      } else if (resolvedScope === 'uninstalled') {
        if (status === 'kurulu') {
          excludedInstalledCount += 1;
          continue;
        }
        if (excludeSaved && status === 'bakacagim') {
          excludedSavedCount += 1;
          continue;
        }
      } else if (resolvedScope === 'active_filter') {
        if (activeFilterSet.size > 0 && !activeFilterSet.has(lowerKey)) {
          continue;
        }
      }
    }

    const skipAutoHide =
      isExplicitlySelected ||
      resolvedScope === 'installed' ||
      (resolvedScope === 'active_filter' && activeFilterSet.has(lowerKey));

    if (skipAutoHide || !isChatItemAutoHidden(itemObj, eff.status)) {
      catalog.push(itemObj);
    } else {
      hiddenLowCount += 1;
    }
  }

  catalog.sort(
    (a, b) =>
      (Number(b.usefulnessScore) || 0) - (Number(a.usefulnessScore) || 0) ||
      (Number(b.credibilityScore) || 0) - (Number(a.credibilityScore) || 0)
  );

  return {
    scope: resolvedScope,
    catalog,
    allCatalog,
    rejectedNames,
    hiddenLowCount,
    excludedInstalledCount,
    excludedSavedCount,
  };
}

export function extractJsonObjectFromText(rawText) {
  const str = String(rawText || '').trim();
  if (!str) return null;
  const unfenced = str.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try {
    return JSON.parse(unfenced);
  } catch {
    const start = unfenced.indexOf('{');
    const end = unfenced.lastIndexOf('}');
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(unfenced.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

function inferReferencedItemsFromText(replyText, catalog, limit = 8) {
  const lowerReply = String(replyText || '').toLowerCase();
  if (!lowerReply) return [];
  const found = [];
  const seen = new Set();
  const sortedByNameLen = [...catalog].sort((a, b) => (b.name?.length || 0) - (a.name?.length || 0));
  for (const item of sortedByNameLen) {
    if (found.length >= limit) break;
    const rawName = String(item.name || '').trim();
    const primaryName = rawName.replace(/\s*\([^)]*\)/g, '').trim();
    const candidates = [rawName, primaryName].filter((n) => n.length >= 3);
    const matched = candidates.some((cand) => {
      const escaped = cand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`(?:^|[^\\p{L}\\p{N}])${escaped}(?:$|[^\\p{L}\\p{N}])`, 'iu').test(replyText);
    });
    if (matched && !seen.has(item.canonicalId) && item.reportIds?.[0]) {
      seen.add(item.canonicalId);
      found.push({
        canonicalId: item.canonicalId,
        name: item.name,
        reportId: item.reportIds[0],
      });
    }
  }
  return found;
}

export function sanitizeLibraryChatResult(parsedObj, rawText, catalog) {
  const byId = new Map();
  for (const item of catalog) {
    byId.set(item.canonicalId.toLowerCase(), item);
  }

  if (parsedObj && typeof parsedObj === 'object' && typeof parsedObj.reply === 'string' && parsedObj.reply.trim()) {
    const seen = new Set();
    const referencedItems = [];
    for (const ref of Array.isArray(parsedObj.referencedItems) ? parsedObj.referencedItems : []) {
      if (!ref || typeof ref !== 'object') continue;
      const key = String(ref.canonicalId || '').trim().toLowerCase();
      const matched = byId.get(key);
      if (!matched || seen.has(matched.canonicalId)) continue;
      seen.add(matched.canonicalId);

      const reqReportId = String(ref.reportId || '').trim();
      const reportId = matched.reportIds.includes(reqReportId) ? reqReportId : matched.reportIds[0] || '';
      if (!reportId) continue;

      referencedItems.push({
        canonicalId: matched.canonicalId,
        name: matched.name,
        reportId,
      });
    }

    const cleanReply = parsedObj.reply.trim();
    const finalRefs = referencedItems.length > 0 ? referencedItems : inferReferencedItemsFromText(cleanReply, catalog);

    return {
      reply: cleanReply,
      referencedItems: finalRefs,
    };
  }

  const fallbackText = String(rawText || '')
    .replace(/^```(?:json|markdown|md)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const finalReply =
    fallbackText || 'Kütüphane yanıtı oluşturulamadı; lütfen soruyu biraz daha netleştirip tekrar dene.';

  return {
    reply: finalReply,
    referencedItems: inferReferencedItemsFromText(finalReply, catalog),
  };
}

export function buildLibraryChatPrompt({
  messages,
  scope = 'all',
  focusedCanonicalId = null,
  selectedCanonicalIds = [],
  catalog = [],
  rejectedNames = [],
  profileContent = '',
}) {
  const recentMessages = messages.slice(-10);
  const selectedSet = new Set(selectedCanonicalIds.map((id) => String(id || '').trim().toLowerCase()));
  const selectedItems =
    selectedSet.size > 0
      ? catalog.filter((item) => selectedSet.has(item.canonicalId.toLowerCase()))
      : [];
  const focusedItem = focusedCanonicalId
    ? catalog.find((item) => item.canonicalId.toLowerCase() === String(focusedCanonicalId).trim().toLowerCase()) || null
    : null;

  const historyLines = recentMessages
    .map((m) => `${m.role === 'assistant' ? 'ASİSTAN' : 'KULLANICI'}: ${m.content}`)
    .join('\n\n');

  const scopeLabel = SCOPE_LABELS[scope] || 'Tüm Arşiv';
  let scopeRule = '';
  if (scope === 'all') {
    scopeRule =
      'AKTİF KAPSAM — "Tüm Arşiv": Katalogdaki her araçta açık `status` alanı (`kurulu`, `bakacagim`, `ise_yaramadi`, `yeni`) vardır. Hem kurulu araçları listeleyebilir hem de kurulmamış yeni öneriler yapabilirsin. Kullanıcıyı asla "filtreyi kapatıp tekrar sor" diye geri çevirme.';
  } else if (scope === 'installed') {
    scopeRule =
      'AKTİF KAPSAM — "Sadece Kurulu": Katalog yalnızca kullanıcının kurulu (`status: "kurulu"`) araçlarını içerir. Kurulu araçların nasıl kullanılacağını, hangilerinin manuel çalıştırılacağını ve aralarındaki örtüşmeleri bu liste üzerinden yanıtla.';
  } else if (scope === 'uninstalled') {
    scopeRule =
      'AKTİF KAPSAM — "Kurulmamış": Katalog yalnızca henüz kurulmamış (`yeni` veya `bakacagim`) araçları içerir. Kullanıcıya yeni kurabileceği yüksek faydalı araçları profilindeki mevcut kurulumla çakışma durumunu gözeterek öner.';
  } else if (scope === 'active_filter') {
    scopeRule =
      'AKTİF KAPSAM — "Aktif Filtre": Katalog şu an Arşiv ekranında filtrelenmiş olan araç alt kümesini içerir. Analizini bu alt küme üzerine odakla.';
  }

  const promptParts = [
    'Sen VideoRadar yerel kütüphane sohbet asistanısın.',
    '',
    'KESİN KURALLAR:',
    '1. Web araması yapma, hiçbir dosya okuma ve hiçbir harici araç çağırma! Yalnızca aşağıda verilen YEREL KÜTÜPHANE KATALOĞU, AKTİF SEÇİLİ ARAÇ ve KİŞİSEL PROFİL bilgilerini kullanarak tek turda hızlıca yanıt ver.',
    '2. Arşivde veya verilen katalogda bulunmayan hiçbir aracı arşivdeymiş gibi uydurma. Katalogda olmayan bir bilgi varsa açıkça "arşivinde kayıtlı değil" diye belirt.',
    '3. Çok turlu sohbet geçmişini (son 10 mesaj) dikkatle takip et: kullanıcı "ikincisini detaylandır", "önceki baktığımızla kıyasla", "bunu kurmalı mıyım?" gibi takip soruları sorduğunda bir önceki yanıttaki sırayı ve aktif seçili aracı doğru eşleştir.',
    '4. Katalogdaki `status` (`kurulu | bakacagim | ise_yaramadi | yeni`), `actionType` (`installable_tool | project_practice | info_only`) ve `userNote` alanlarını mutlaka dikkate al. `ise_yaramadi` olanları öneri dışı bırak.',
    '5. Yanıtını temiz, okunabilir Markdown (kısa başlıklar, madde listeleri, gerekirse kod/komut blokları) ile sade Türkçe yaz.',
    '6. Yanıtında bahsettiğin veya önerdiğin HER arşiv aracını mutlaka "referencedItems" dizisine ekle (`canonicalId`, `name` ve `reportId` değerlerini YALNIZCA aşağıda verilen YEREL KÜTÜPHANE KATALOĞU içinden birebir al; `reportId` olarak `reportIds[0]` kullan).',
    '7. Yalnızca şu JSON formatında yanıt ver: {"reply": "string", "referencedItems": [{"canonicalId": "string", "name": "string", "reportId": "string"}]}',
    scopeRule,
  ];

  if (focusedItem) {
    promptParts.push(
      '',
      'KULLANICININ ŞU AN ARŞİVDE İNCELEDİĞİ (AKTİF SEÇİLİ) ARAÇ ("bunu kurmalı mıyım?", "elimdekilerle çakışıyor mu?" gibi sorularda doğrudan bu aracı kastediyor):',
      JSON.stringify(focusedItem)
    );
  }

  if (selectedItems.length > 0) {
    promptParts.push(
      '',
      'KULLANICININ ÖZELLİKLE KIYASLAMAK İÇİN SEÇTİĞİ ARAÇLAR:',
      JSON.stringify(selectedItems)
    );
  }

  if (rejectedNames.length > 0) {
    promptParts.push(
      '',
      `KULLANICININ "İŞE YARAMADI" OLARAK ELEDİĞİ ARAÇLAR (ÖNERİ DIŞI): ${rejectedNames.slice(0, 40).join(', ')}`
    );
  }

  if (profileContent.trim()) {
    promptParts.push('', 'KULLANICI PROFİLİ (videoradar.profile.md):', profileContent.trim().slice(0, 3500));
  }

  promptParts.push(
    '',
    `YEREL KÜTÜPHANE KATALOĞU (Kapsam: ${scopeLabel} · ${catalog.length} araç):`,
    JSON.stringify(catalog),
    '',
    'SOHBET GEÇMİŞİ (SON 10 MESAJ):',
    historyLines
  );

  return promptParts.join('\n');
}

export function runLibraryChatAgy(
  {
    messages,
    scope = 'all',
    focusedCanonicalId = null,
    selectedCanonicalIds = [],
    catalog,
    allCatalog = null,
    rejectedNames = [],
    profileContent = '',
    rootDir = process.cwd(),
  },
  abortSignal = null
) {
  const prompt = buildLibraryChatPrompt({
    messages,
    scope,
    focusedCanonicalId,
    selectedCanonicalIds,
    catalog,
    rejectedNames,
    profileContent,
  });

  return new Promise((resolve, reject) => {
    const agyCmd = process.platform === 'win32' ? 'agy.exe' : 'agy';
    const agyArgs = [
      '--input-format',
      'stream-json',
      '--output-format',
      'stream-json',
      '--effort',
      'low',
      '--disable-slash-commands',
      '--print-timeout',
      '90s',
      '--json-schema',
      JSON.stringify(LIBRARY_CHAT_JSON_SCHEMA),
    ];

    const child = spawn(agyCmd, agyArgs, {
      cwd: rootDir,
      shell: false,
      windowsHide: true,
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    let stdoutBuf = '';
    let stderrTail = '';
    let resultPayload = null;
    let streamedText = '';
    let settled = false;

    const cleanup = () => {
      clearTimeout(timer);
      if (abortSignal) {
        abortSignal.removeEventListener('abort', onAbort);
      }
    };

    const killChild = () => {
      try {
        child.kill('SIGTERM');
        setTimeout(() => {
          try {
            child.kill('SIGKILL');
          } catch {
            // ignore
          }
        }, 2500).unref();
      } catch {
        // ignore
      }
    };

    const onAbort = () => {
      if (settled) return;
      settled = true;
      cleanup();
      killChild();
      reject(new Error('İstek iptal edildi.'));
    };

    if (abortSignal) {
      if (abortSignal.aborted) {
        onAbort();
        return;
      }
      abortSignal.addEventListener('abort', onAbort, { once: true });
    }

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      killChild();
      reject(new Error('Kütüphane sohbeti zaman aşımına uğradı; lütfen tekrar deneyin.'));
    }, 95000);

    child.stdout.on('data', (chunk) => {
      stdoutBuf += chunk.toString('utf8');
      const lines = stdoutBuf.split(/\r?\n/);
      stdoutBuf = lines.pop() ?? '';
      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line || !line.startsWith('{')) continue;
        try {
          const evt = JSON.parse(line);
          if (
            evt.event === 'step_update' &&
            evt.step_update?.step_type === 'agent_response' &&
            evt.step_update?.text_delta
          ) {
            streamedText += String(evt.step_update.text_delta);
          } else if (evt.event === 'result' && evt.result) {
            resultPayload = evt.result;
          }
        } catch {
          // ignore non-json lines
        }
      }
    });

    child.stderr.on('data', (chunk) => {
      stderrTail = (stderrTail + chunk.toString('utf8')).slice(-2000);
    });

    child.on('error', (err) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error(`Antigravity CLI başlatılamadı: ${err.message}`));
    });

    child.on('close', (code) => {
      if (settled) return;
      if (stdoutBuf.trim().startsWith('{')) {
        try {
          const evt = JSON.parse(stdoutBuf.trim());
          if (evt.event === 'result' && evt.result) {
            resultPayload = evt.result;
          }
        } catch {
          // ignore
        }
      }

      settled = true;
      cleanup();

      const rawText = String(resultPayload?.response || streamedText || '').trim();
      const parsed =
        (resultPayload?.structured_output && typeof resultPayload.structured_output === 'object'
          ? resultPayload.structured_output
          : null) || extractJsonObjectFromText(rawText);

      if (parsed || rawText) {
        const refScope = scope === 'all' ? allCatalog || catalog : catalog;
        resolve(sanitizeLibraryChatResult(parsed, rawText, refScope));
        return;
      }

      const detail = resultPayload?.error || stderrTail.trim() || `çıkış kodu ${code}`;
      reject(new Error(`Kütüphane sohbeti yanıt üretemedi (${String(detail).slice(0, 160)}).`));
    });

    try {
      const msgLine = JSON.stringify({ event: 'user', message: { content: prompt } });
      child.stdin.write(`${msgLine}\n`, 'utf8');
      child.stdin.end();
    } catch (err) {
      if (!settled) {
        settled = true;
        cleanup();
        killChild();
        reject(new Error(`Sohbete girdi gönderilemedi: ${err.message}`));
      }
    }
  });
}

export async function askLibraryChat({
  messages,
  scope = null,
  activeFilterCanonicalIds = [],
  focusedCanonicalId = null,
  selectedCanonicalIds = [],
  excludeInstalled = false,
  excludeSaved = false,
  reportsDir,
  userNotes = {},
  profilePath = null,
  rootDir = process.cwd(),
  abortSignal = null,
  runner = runLibraryChatAgy,
}) {
  const { scope: resolvedScope, catalog, allCatalog, rejectedNames } = buildLibraryChatCatalog({
    reportsDir,
    userNotes,
    scope,
    activeFilterCanonicalIds,
    focusedCanonicalId,
    selectedCanonicalIds,
    excludeInstalled: Boolean(excludeInstalled),
    excludeSaved: Boolean(excludeSaved),
  });

  const scannedTools = catalog.map((item) => ({
    canonicalId: item.canonicalId,
    name: item.name,
    status: item.status,
  }));

  if (allCatalog.length === 0) {
    return {
      reply: 'Arşivinde henüz incelenmiş bir araç veya yöntem bulunmuyor; önce birkaç video ya da makale analiz et.',
      referencedItems: [],
      scannedCount: 0,
      scannedTools: [],
      scope: resolvedScope,
    };
  }

  if (catalog.length === 0) {
    const label = SCOPE_LABELS[resolvedScope] || resolvedScope;
    return {
      reply: `"${label}" kapsamında eşleşen araç bulunamadı. Kapsamı "Tüm Arşiv" olarak seçerek tüm araçları sorgulayabilirsin.`,
      referencedItems: [],
      scannedCount: 0,
      scannedTools: [],
      scope: resolvedScope,
    };
  }

  const profileContent =
    profilePath && fs.existsSync(profilePath) ? fs.readFileSync(profilePath, 'utf8') : '';

  const answer = await runner(
    {
      messages: Array.isArray(messages) ? messages.slice(-10) : [],
      scope: resolvedScope,
      focusedCanonicalId,
      selectedCanonicalIds,
      catalog,
      allCatalog,
      rejectedNames,
      profileContent,
      rootDir,
    },
    abortSignal
  );

  return {
    ...answer,
    scannedCount: catalog.length,
    scannedTools,
    scope: resolvedScope,
  };
}
