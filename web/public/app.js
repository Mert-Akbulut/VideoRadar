const CATEGORY_LABELS = {
  tech_ai: 'Yazılım & AI',
  news_media: 'Haber & Medya',
  general_claim: 'Genel İddia & Bilgi',
};

const SOURCE_TYPE_LABELS = {
  video: 'Video',
  carousel: 'Slayt',
  article: 'Haber / Makale',
};

const ACTION_TYPE_LABELS = {
  installable_tool: 'Kurulabilir Araç',
  project_practice: 'Pratik / Yöntem',
  info_only: 'Bilgi',
};

const STANDARD_ITEM_TAGS = [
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

const USER_STATUS_FILTER_OPTIONS = [
  { key: 'all', label: 'Tümü' },
  { key: 'saved', label: 'Bakacağım' },
  { key: 'installed', label: 'Kurulu' },
  { key: 'rejected', label: 'İşe Yaramadı' },
];

const SVG_ICONS = {
  moon: '<svg class="ui-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
  sun: '<svg class="ui-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>',
  compare: '<svg class="ui-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M12 3v18"/></svg>',
  checkSmall: '<svg class="ui-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
  notePlus: '<svg class="ui-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14"/><path d="M5 12h14"/></svg>',
  noteEdit: '<svg class="ui-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z"/></svg>',
  chevronDown: '<svg class="ui-icon status-chevron" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
  statusNone: '<svg class="ui-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke-dasharray="3 3"/></svg>',
  statusSaved: '<svg class="ui-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg>',
  statusSavedMini: '<svg class="ui-icon" width="12" height="12" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg>',
  statusInstalled: '<svg class="ui-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m9 12 2 2 4-4"/></svg>',
  statusRejected: '<svg class="ui-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/></svg>',
  video: '<svg class="ui-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="m9.5 8.5 6 3.5-6 3.5V8.5Z"/></svg>',
  carousel: '<svg class="ui-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="14" height="14" x="5" y="5" rx="2"/><path d="M2 8v8"/><path d="M22 8v8"/></svg>',
  article: '<svg class="ui-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"/><path d="M18 14h-8"/><path d="M15 18h-5"/><path d="M10 6h8v4h-8V6Z"/></svg>',
};

const USER_STATUS_BUTTONS = [
  {
    key: 'saved',
    label: 'Bakacağım',
    title: 'Daha sonra bakacağım',
    icon: SVG_ICONS.statusSaved,
  },
  {
    key: 'installed',
    label: 'Kurulu',
    title: 'Kurulu / Kullanıyorum',
    icon: SVG_ICONS.statusInstalled,
  },
  {
    key: 'rejected',
    label: 'İşe Yaramadı',
    title: 'İşe Yaramadı / Ele',
    icon: SVG_ICONS.statusRejected,
  },
];

const TAG_MONOGRAM_TONES = {
  'AI / MCP': 'mono-ai',
  Web: 'mono-web',
  'Bulut / Sunucu': 'mono-cloud',
  Güvenlik: 'mono-sec',
  Otomasyon: 'mono-auto',
  Veritabanı: 'mono-db',
  'Oyun / Grafik': 'mono-game',
  Verimlilik: 'mono-prod',
  Diğer: 'mono-other',
};

const VIDEO_HOSTS_RE = /(youtube\.com|youtu\.be|instagram\.com|tiktok\.com|vimeo\.com|twitch\.tv|dailymotion\.com|x\.com|twitter\.com)/i;

const STAGE_STEPS_VIDEO = [
  { key: 'downloading', label: '1. İndirme' },
  { key: 'transcribing', label: '2. Transkript' },
  { key: 'keyframes', label: '3. Kilit Kareler' },
  { key: 'analyzing', label: '4. Canlı Doğrulama' },
];

const STAGE_STEPS_ARTICLE = [
  { key: 'downloading', label: '1. Sayfa Çekim' },
  { key: 'transcribing', label: '2. Temiz Metin' },
  { key: 'keyframes', label: '3. Kapak & Link' },
  { key: 'analyzing', label: '4. Canlı Doğrulama' },
];

const STAGE_STEPS_CAROUSEL = [
  { key: 'downloading', label: '1. Slayt Çekim' },
  { key: 'transcribing', label: '2. Transkript Atlandı' },
  { key: 'keyframes', label: '3. Slayt Izgarası' },
  { key: 'analyzing', label: '4. Canlı Doğrulama' },
];

const PAGE_SIZE = 24;

const state = {
  view: 'radar',
  returnView: 'archive',
  archiveTab: 'tools',
  quickFilter: 'all',
  userStatusFilter: 'all',
  topicTag: '',
  channelFilter: '',
  showHiddenLowQuality: false,
  visibleCount: PAGE_SIZE,
  archiveViewState: null,
  returnHighlightTimer: null,
  cleanupRule: 'low_usefulness',
  cleanupSelectedIds: new Set(),
  pendingDeleteVideoId: null,
  analysisMode: 'deep',
  selectedVideoId: null,
  entries: [],
  channels: [],
  userNotes: {},
  lastBaseTools: [],
  lastFilteredCanonicalIds: [],
  lastVisibleTools: [],
  selectedToolCanonicalId: null,
  userNoteQueues: new Map(),
  userNoteFeedbackTimers: new WeakMap(),
  activeJobs: new Map(),
  asrConfig: null,
  demoMode: { enabled: false, usedScans: 0, maxScans: 5, remainingScans: 5 },
  radarSubmitting: false,
  detailCache: new Map(),
  lightbox: { items: [], index: 0 },
  profileLoaded: false,
  settingsTab: 'profile',
  integrations: null,
  selectedCookieMode: 'none',
  initialReportHandled: false,
  compareIds: [],
  chatOpen: false,
  chatLoading: false,
  chatLoaded: false,
  chatSessions: [],
  chatActiveSessionId: null,
  chatScope: 'all',
  chatMessages: [],
  chatFocusedToolDismissedFor: null,
  chatClearConfirmTimer: null,
  chatExpandedRefKeys: new Set(),
};

// Utilities
function escapeHtml(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeExternalUrl(raw) {
  try {
    const u = new URL(String(raw || ''));
    if (u.protocol === 'http:' || u.protocol === 'https:') return u.href;
  } catch {
    // invalid url
  }
  return null;
}

function stripStepPrefix(stepText) {
  return String(stepText || '')
    .replace(/^\s*(?:Adım\s*\d+\s*[:.\-–]?\s*|\d+\s*[.):\-–]\s*)+/i, '')
    .trim();
}

function formatDuration(sec) {
  if (sec == null || Number.isNaN(Number(sec))) return '—';
  const total = Math.max(0, Math.round(Number(sec)));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function formatMs(ms) {
  if (ms == null || Number.isNaN(Number(ms))) return '—';
  const num = Number(ms);
  return num >= 1000 ? `${(num / 1000).toFixed(1)} sn` : `${Math.round(num)} ms`;
}

function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${dd}.${mm}.${yyyy} ${hh}:${min}`;
}

function formatShortDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}.${mm}.${yyyy}`;
}

function formatShortStamp(analysisNumber, iso) {
  const num = Number(analysisNumber);
  const numPart = Number.isInteger(num) && num > 0 ? `#${num}` : null;
  const datePart = iso ? formatShortDate(iso) : null;
  if (numPart && datePart && datePart !== '—') return `${numPart} · ${datePart}`;
  if (numPart) return numPart;
  return datePart || '—';
}

function formatAnalysisStamp(analysisNumber, iso) {
  const num = Number(analysisNumber);
  const numPart = Number.isInteger(num) && num > 0 ? `#${num}` : null;
  const datePart = iso ? formatDate(iso) : null;
  if (numPart && datePart && datePart !== '—') return `${numPart} · ${datePart}`;
  if (numPart) return numPart;
  return datePart || '—';
}

function formatElapsed(startedAt, completedAt = null) {
  if (!startedAt) return '0 sn';
  const endMs = completedAt ? new Date(completedAt).getTime() : Date.now();
  const sec = Math.max(0, Math.round((endMs - new Date(startedAt).getTime()) / 1000));
  if (sec < 60) return `${sec} sn`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m} dk ${String(s).padStart(2, '0')} sn`;
}

function formatChannelTag(channel, platform, sourceType) {
  const ch = (channel || '').trim();
  const plat = (platform || '').trim();
  if ((sourceType === 'video' || sourceType === 'carousel') && ch) {
    const handle = ch.startsWith('@') ? ch : `@${ch}`;
    return plat && plat.toLowerCase() !== ch.toLowerCase() ? `${handle} · ${plat}` : handle;
  }
  if (ch && plat && ch.toLowerCase() !== plat.toLowerCase()) return `${ch} · ${plat}`;
  return ch || plat || 'Kaynak';
}

function categoryLabel(key) {
  return CATEGORY_LABELS[key] || 'Genel İddia & Bilgi';
}

function sourceTypeLabel(st) {
  return SOURCE_TYPE_LABELS[st] || 'Video';
}

function actionTypeLabel(at) {
  return ACTION_TYPE_LABELS[at] || 'Bilgi';
}

function statusBadgeClass(status) {
  switch (status) {
    case 'Doğru':
    case 'FAYDALI':
    case 'Yüksek Fayda':
    case 'installable_tool':
      return 'badge-ok';
    case 'Kısmen Doğru':
    case 'KOŞULLU':
    case 'Koşullu Fayda':
    case 'Orta':
      return 'badge-warn';
    case 'Abartı':
    case 'ABARTI':
    case 'Yüksek':
    case 'Düşük Fayda':
      return 'badge-hype';
    case 'Yanlış':
    case 'RİSKLİ':
    case 'Clickbait':
    case 'Senin İçin Gereksiz':
      return 'badge-bad';
    case 'project_practice':
      return 'badge-source';
    default:
      return 'badge-neutral';
  }
}

function scoreTone(score) {
  const n = Number(score);
  if (!Number.isFinite(n) || n <= 0) return 'none';
  if (n >= 8) return 'high';
  if (n >= 5) return 'mid';
  return 'low';
}

function scoreBadgeClass(score) {
  const tone = scoreTone(score);
  if (tone === 'high') return 'badge-ok';
  if (tone === 'mid') return 'badge-warn';
  if (tone === 'low') return 'badge-bad';
  return 'badge-neutral';
}

function renderInlineScore(label, score, hasValue = true) {
  const tone = hasValue ? scoreTone(score) : 'none';
  const val = hasValue ? `${score}/10` : '—';
  return `<span class="meta-score"><span class="score-dot tone-${tone}" aria-hidden="true"></span><span>${escapeHtml(label)}</span> <strong class="tabular-nums">${escapeHtml(val)}</strong></span>`;
}

function renderScoreMeter(label, score, hasValue = true) {
  const numeric = hasValue ? Math.min(10, Math.max(0, Number(score) || 0)) : 0;
  const tone = hasValue ? scoreTone(numeric) : 'none';
  const pct = hasValue ? Math.round((numeric / 10) * 100) : 0;
  const val = hasValue ? `${numeric}/10` : '—';
  return `
    <div class="score-meter">
      <div class="score-meter-row">
        <span class="score-meter-label">${escapeHtml(label)}</span>
        <strong class="score-meter-val tabular-nums">${escapeHtml(val)}</strong>
      </div>
      <div class="score-meter-track" aria-hidden="true">
        <span class="score-meter-fill tone-${tone}" style="width:${pct}%"></span>
      </div>
    </div>
  `;
}

function renderPlatformIcon(sourceType) {
  if (sourceType === 'article') return SVG_ICONS.article;
  if (sourceType === 'carousel') return SVG_ICONS.carousel;
  return SVG_ICONS.video;
}

function buildMonogramLetters(name) {
  const raw = String(name || '').trim();
  const withoutParens = raw.replace(/\s*\([^)]*\)/g, ' ').trim();
  const source = withoutParens || raw;
  const words = source
    .split(/[\s/_&+:|,.-]+/)
    .map((w) => w.replace(/[^\p{L}\p{N}]+/gu, ''))
    .filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  if (words.length === 1) {
    const w = words[0];
    return (w.length >= 2 ? w.slice(0, 2) : w).toUpperCase();
  }
  return 'VR';
}

const SPECIFIC_DOMAIN_MONOGRAM_TAGS = [
  'Oyun / Grafik',
  'Güvenlik',
  'Otomasyon',
  'Veritabanı',
  'Bulut / Sunucu',
];

function renderToolMonogram(name, tags = []) {
  const letters = buildMonogramLetters(name);
  const tagList = Array.isArray(tags) ? tags : [];
  let primaryTag = tagList.length > 0 ? tagList[0] : 'Diğer';
  if (primaryTag === 'AI / MCP' && tagList.length > 1) {
    const specific = SPECIFIC_DOMAIN_MONOGRAM_TAGS.find((t) => tagList.includes(t));
    if (specific) primaryTag = specific;
  }
  const toneCls = TAG_MONOGRAM_TONES[primaryTag] || 'mono-other';
  return `<span class="tool-monogram ${toneCls}" aria-hidden="true">${escapeHtml(letters)}</span>`;
}

function renderScoreRing(score, hasValue = true) {
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const numeric = hasValue ? Math.min(10, Math.max(0, Number(score) || 0)) : 0;
  const offset = circumference - (numeric / 10) * circumference;
  const tone = hasValue ? scoreTone(numeric) : 'none';

  return `
    <div class="ring-wrap">
      <svg class="ring-svg" viewBox="0 0 88 88" aria-hidden="true">
        <circle class="ring-bg" cx="44" cy="44" r="${radius}" />
        <circle
          class="ring-progress tone-${tone}"
          cx="44"
          cy="44"
          r="${radius}"
          stroke-dasharray="${circumference.toFixed(2)}"
          stroke-dashoffset="${offset.toFixed(2)}"
        />
      </svg>
      <div class="ring-value">
        <strong>${hasValue ? numeric : '—'}</strong>
        <span>/10</span>
      </div>
    </div>
  `;
}

function showToast(message, action = null) {
  const region = document.getElementById('toast-region');
  const el = document.createElement('div');
  el.className = 'toast';
  const span = document.createElement('span');
  span.textContent = message;
  el.appendChild(span);

  if (action?.label && typeof action.onClick === 'function') {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-primary btn-sm';
    btn.textContent = action.label;
    btn.addEventListener('click', () => {
      action.onClick();
      el.remove();
    });
    el.appendChild(btn);
  }

  region.appendChild(el);
  setTimeout(() => el.remove(), action ? 7500 : 3600);
}

async function copyText(text, label = 'Kopyalandı') {
  try {
    await navigator.clipboard.writeText(text);
    showToast(`${label}: ${text.length > 72 ? `${text.slice(0, 72)}...` : text}`);
  } catch {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    document.execCommand('copy');
    area.remove();
    showToast(`${label}: ${text.length > 72 ? `${text.slice(0, 72)}...` : text}`);
  }
}

// Theme
function syncThemeButton() {
  const current = document.documentElement.getAttribute('data-theme') || 'dark';
  const label = document.getElementById('theme-toggle-label');
  const iconWrap = document.getElementById('theme-toggle-icon');
  if (label) {
    label.textContent = current === 'dark' ? 'Aydınlık Tema' : 'Koyu Tema';
  }
  if (iconWrap) {
    iconWrap.innerHTML = current === 'dark' ? SVG_ICONS.sun : SVG_ICONS.moon;
  }
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'dark';
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  try {
    localStorage.setItem('videoradar-theme', next);
  } catch {
    // ignore
  }
  syncThemeButton();
}

// Navigation (2 main tabs: radar, archive + inline report view with full scroll/filter restoration)
function getCurrentScrollTop() {
  return Math.round(window.scrollY || document.documentElement.scrollTop || 0);
}

function syncArchiveTabButtons() {
  document.querySelectorAll('[data-archive-tab]').forEach((b) => {
    const active = b.dataset.archiveTab === state.archiveTab;
    b.classList.toggle('is-active', active);
    b.setAttribute('aria-selected', String(active));
  });
}

function syncQuickFilterButtons() {
  document.querySelectorAll('[data-quick-filter]').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.quickFilter === state.quickFilter);
  });
}

function captureArchiveViewState(clickedReportId = null, clickedCanonicalId = null) {
  return {
    archiveTab: state.archiveTab,
    quickFilter: state.quickFilter,
    userStatusFilter: state.userStatusFilter,
    topicTag: state.topicTag,
    channelFilter: state.channelFilter,
    showHiddenLowQuality: state.showHiddenLowQuality,
    searchQuery: document.getElementById('archive-search')?.value || '',
    sourceTypeFilter: document.getElementById('filter-source-type')?.value || '',
    minUseful: document.getElementById('filter-min-useful')?.value || '0',
    minCred: document.getElementById('filter-min-cred')?.value || '0',
    sortMode: document.getElementById('filter-sort')?.value || 'newest',
    visibleCount: Math.max(PAGE_SIZE, Number(state.visibleCount) || PAGE_SIZE),
    scrollY: getCurrentScrollTop(),
    clickedCanonicalId: clickedCanonicalId || null,
    clickedReportId: clickedReportId || null,
  };
}

function restoreArchiveViewSnapshot(snap) {
  if (!snap) return;
  state.archiveTab = snap.archiveTab || 'tools';
  state.quickFilter = snap.quickFilter || 'all';
  state.userStatusFilter = snap.userStatusFilter || 'all';
  state.topicTag = snap.topicTag || '';
  state.channelFilter = snap.channelFilter || '';
  state.showHiddenLowQuality = Boolean(snap.showHiddenLowQuality);
  state.visibleCount = Math.max(PAGE_SIZE, Number(snap.visibleCount) || PAGE_SIZE);

  const searchEl = document.getElementById('archive-search');
  const srcEl = document.getElementById('filter-source-type');
  const minUsefulEl = document.getElementById('filter-min-useful');
  const minCredEl = document.getElementById('filter-min-cred');
  const sortEl = document.getElementById('filter-sort');
  if (searchEl) searchEl.value = snap.searchQuery || '';
  if (srcEl) srcEl.value = snap.sourceTypeFilter || '';
  if (minUsefulEl) minUsefulEl.value = snap.minUseful || '0';
  if (minCredEl) minCredEl.value = snap.minCred || '0';
  if (sortEl) sortEl.value = snap.sortMode || 'newest';

  syncArchiveTabButtons();
  syncQuickFilterButtons();
}

function applyReturnScrollAndHighlight(snap) {
  if (!snap) return;
  const targetY = Math.max(0, Number(snap.scrollY) || 0);

  const jumpInstant = () => {
    try {
      window.scrollTo({ top: targetY, left: 0, behavior: 'instant' });
    } catch {
      window.scrollTo(0, targetY);
    }
  };

  // Highlight the previously opened card immediately for 1.5s
  let targetCard = null;
  if (snap.clickedCanonicalId) {
    for (const el of document.querySelectorAll('[data-tool-card]')) {
      if (el.dataset.canonicalId === snap.clickedCanonicalId) {
        targetCard = el;
        break;
      }
    }
  }
  if (!targetCard && snap.clickedReportId) {
    for (const el of document.querySelectorAll('[data-source-card]')) {
      if (el.dataset.sourceCard === snap.clickedReportId) {
        targetCard = el;
        break;
      }
    }
  }
  if (targetCard) {
    if (state.returnHighlightTimer) clearTimeout(state.returnHighlightTimer);
    document.querySelectorAll('.is-return-highlight').forEach((el) => el.classList.remove('is-return-highlight'));
    targetCard.classList.add('is-return-highlight');
    state.returnHighlightTimer = setTimeout(() => {
      targetCard.classList.remove('is-return-highlight');
      state.returnHighlightTimer = null;
    }, 1500);
  }

  // Jump immediately after synchronous render (prevents 1-frame flash at top) and reinforce after layout paint
  jumpInstant();
  requestAnimationFrame(jumpInstant);
}

function setView(viewName, { pushHistory = false } = {}) {
  state.view = viewName;
  const activeTab = viewName === 'report' ? state.returnView : viewName;
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.view === activeTab);
  });
  document.querySelectorAll('.view').forEach((sec) => {
    const active = sec.id === `view-${viewName}`;
    sec.hidden = !active;
    sec.classList.toggle('is-active', active);
  });

  if (pushHistory && (viewName === 'radar' || viewName === 'archive')) {
    try {
      const targetHash = viewName === 'archive' ? '#archive' : '#radar';
      window.history.pushState({ view: viewName }, '', `${window.location.pathname}${window.location.search}${targetHash}`);
    } catch {
      // ignore history errors
    }
  }

  if (viewName === 'radar') {
    renderRadar();
  } else if (viewName === 'archive') {
    renderArchive();
  } else if (viewName === 'report') {
    const backBtn = document.getElementById('report-back-btn');
    if (backBtn) {
      backBtn.textContent = state.returnView === 'radar' ? '← Radara Dön' : '← Arşive Dön';
    }
    loadAndRenderReport(state.selectedVideoId, false);
  }
}

function openReport(videoId, fromView = null, { pushHistory = true, clickedCanonicalId = null } = {}) {
  const originView = fromView || (state.view === 'radar' || state.view === 'archive' ? state.view : state.returnView);
  state.returnView = originView === 'radar' ? 'radar' : 'archive';

  if (state.view === 'archive') {
    state.archiveViewState = captureArchiveViewState(videoId, clickedCanonicalId);
  }

  state.selectedVideoId = videoId;
  state.detailCache.delete(videoId);
  setView('report');
  try {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  } catch {
    window.scrollTo(0, 0);
  }

  if (pushHistory) {
    try {
      window.history.pushState(
        { view: 'report', videoId, returnView: state.returnView },
        '',
        `${window.location.pathname}${window.location.search}#report/${encodeURIComponent(videoId)}`
      );
    } catch {
      // ignore
    }
  }
}

function returnFromReport({ fromPopstate = false } = {}) {
  if (!fromPopstate && window.history.state?.view === 'report') {
    window.history.back();
    return;
  }

  const targetView = state.returnView === 'radar' ? 'radar' : 'archive';
  if (targetView === 'archive' && state.archiveViewState) {
    const snap = { ...state.archiveViewState };
    restoreArchiveViewSnapshot(snap);
    if (snap.clickedCanonicalId) {
      state.selectedToolCanonicalId = snap.clickedCanonicalId;
    }
    setView('archive');
    applyReturnScrollAndHighlight(snap);
  } else {
    setView(targetView);
  }

  if (!fromPopstate) {
    try {
      const targetHash = targetView === 'archive' ? '#archive' : '#radar';
      window.history.replaceState({ view: targetView }, '', `${window.location.pathname}${window.location.search}${targetHash}`);
    } catch {
      // ignore
    }
  }
}

// Overview Loading
async function loadOverview(silent = false) {
  try {
    const res = await fetch('/api/overview');
    if (!res.ok) throw new Error('Sunucu yanıt vermedi.');
    const data = await res.json();
    state.entries = data.entries || [];
    state.channels = data.channels || [];
    state.userNotes = data.userNotes && typeof data.userNotes === 'object' ? data.userNotes : {};
    state.asrConfig = data.asrConfig || null;
    if (data.demoMode && typeof data.demoMode === 'object') {
      applyDemoModeState(data.demoMode);
    }

    for (const job of data.activeJobs || []) {
      state.activeJobs.set(job.jobId, job);
    }

    updateSidebarMeta();
    syncDemoModeUi();
    renderRadar();
    renderArchive();
    if (!state.initialReportHandled) {
      state.initialReportHandled = true;
      const reportParam = new URLSearchParams(window.location.search).get('report');
      if (reportParam && /^[a-z0-9_-]{1,80}$/i.test(reportParam)) {
        try {
          const cleanUrl = new URL(window.location.href);
          cleanUrl.searchParams.delete('report');
          window.history.replaceState({}, '', cleanUrl.pathname + cleanUrl.search);
        } catch {
          // ignore
        }
        openReport(reportParam, 'archive');
        return;
      }
      const hashMatch = (window.location.hash || '').match(/^#report\/([a-z0-9_-]{1,80})$/i);
      if (hashMatch) {
        openReport(hashMatch[1], 'archive', { pushHistory: false });
        return;
      }
    }
    if (state.view === 'report' && state.selectedVideoId) {
      await loadAndRenderReport(state.selectedVideoId, true, { autoMarkRead: false });
    }
  } catch (err) {
    if (!silent) showToast(`Veriler alınamadı: ${err.message}`);
  }
}

function applyLocalReportReadState(videoId, isRead, readAt = null) {
  const cleanRead = Boolean(isRead);
  const cleanReadAt = cleanRead ? readAt || new Date().toISOString() : null;
  const entry = state.entries.find((e) => e.videoId === videoId);
  if (entry) {
    entry.isRead = cleanRead;
    entry.readAt = cleanReadAt;
  }
  const cached = state.detailCache.get(videoId);
  if (cached) {
    cached.isRead = cleanRead;
    cached.readAt = cleanReadAt;
    if (cached.report) {
      cached.report.readAt = cleanReadAt;
    }
  }
}

function syncOpenReportReadButton(videoId, isRead) {
  if (state.view !== 'report' || state.selectedVideoId !== videoId) return;
  const btn = document.querySelector(`[data-toggle-report-read="${CSS.escape(videoId)}"]`);
  if (!btn) return;
  btn.dataset.nextRead = isRead ? 'false' : 'true';
  btn.textContent = isRead ? 'Okunmadı yap' : 'Okundu işaretle';
  btn.setAttribute('aria-pressed', String(Boolean(isRead)));
}

function applyDemoModeState(rawDemoMode) {
  if (!rawDemoMode || typeof rawDemoMode !== 'object') return;
  const maxScans = Number.isInteger(rawDemoMode.maxScans) && rawDemoMode.maxScans > 0 ? rawDemoMode.maxScans : 5;
  const usedScans = Number.isInteger(rawDemoMode.usedScans) && rawDemoMode.usedScans >= 0 ? rawDemoMode.usedScans : 0;
  const remainingScans =
    Number.isInteger(rawDemoMode.remainingScans) && rawDemoMode.remainingScans >= 0
      ? rawDemoMode.remainingScans
      : Math.max(0, maxScans - usedScans);
  state.demoMode = {
    enabled: Boolean(rawDemoMode.enabled),
    usedScans,
    maxScans,
    remainingScans,
  };
  syncDemoModeUi();
}

function isDemoQuotaExhausted() {
  return Boolean(state.demoMode?.enabled && state.demoMode.remainingScans <= 0);
}

function isReadTrackingEnabled() {
  return !state.demoMode?.enabled;
}

function syncDemoModeUi() {
  const badge = document.getElementById('demo-mode-badge');
  const badgeText = document.getElementById('demo-mode-badge-text');
  const notice = document.getElementById('demo-quota-notice');
  const submitBtn = document.getElementById('radar-submit-btn');
  const fileBtn = document.getElementById('file-pick-btn');

  if (!state.demoMode?.enabled) {
    if (badge) badge.hidden = true;
    if (notice) {
      notice.hidden = true;
      notice.textContent = '';
    }
    if (submitBtn && !state.radarSubmitting) {
      submitBtn.disabled = false;
      submitBtn.removeAttribute('aria-disabled');
      submitBtn.removeAttribute('title');
    }
    if (fileBtn) {
      fileBtn.disabled = false;
      fileBtn.removeAttribute('aria-disabled');
    }
    return;
  }

  const { usedScans, maxScans, remainingScans } = state.demoMode;
  const exhausted = remainingScans <= 0;

  if (badge && badgeText) {
    badge.hidden = false;
    badge.classList.toggle('is-exhausted', exhausted);
    badgeText.textContent = `Demo Modu · Kalan tarama: ${remainingScans}/${maxScans}`;
  }

  if (notice) {
    if (exhausted) {
      notice.textContent = `Canlı demo tarama kotası doldu (${usedScans}/${maxScans}). Mevcut arşiv ve raporları incelemeye devam edebilirsiniz.`;
      notice.hidden = false;
    } else {
      notice.hidden = true;
      notice.textContent = '';
    }
  }

  if (submitBtn) {
    const shouldDisable = state.radarSubmitting || exhausted;
    submitBtn.disabled = shouldDisable;
    if (exhausted) {
      submitBtn.setAttribute('aria-disabled', 'true');
      submitBtn.title = `Canlı demo tarama kotası doldu (${usedScans}/${maxScans}).`;
    } else {
      submitBtn.removeAttribute('aria-disabled');
      submitBtn.removeAttribute('title');
    }
  }

  if (fileBtn) {
    fileBtn.disabled = exhausted;
    if (exhausted) fileBtn.setAttribute('aria-disabled', 'true');
    else fileBtn.removeAttribute('aria-disabled');
  }
}

async function setReportReadState(videoId, read, { silent = false } = {}) {
  if (!videoId || !isReadTrackingEnabled()) return;
  const entry = state.entries.find((e) => e.videoId === videoId);
  const prevRead = Boolean(entry?.isRead);
  const prevReadAt = entry?.readAt || null;
  const targetRead = Boolean(read);

  applyLocalReportReadState(videoId, targetRead, targetRead ? new Date().toISOString() : null);
  syncOpenReportReadButton(videoId, targetRead);
  renderRadar();
  renderArchive();

  try {
    const res = await fetch(`/api/reports/${encodeURIComponent(videoId)}/read`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ read: targetRead }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      throw new Error(data.error || 'Okundu durumu kaydedilemedi.');
    }
    applyLocalReportReadState(videoId, Boolean(data.isRead), data.readAt || null);
    syncOpenReportReadButton(videoId, Boolean(data.isRead));
    renderRadar();
    renderArchive();
    if (!silent) {
      showToast(data.isRead ? 'Rapor okundu olarak işaretlendi.' : 'Rapor okunmadı olarak işaretlendi.');
    }
  } catch (err) {
    if (!silent) {
      applyLocalReportReadState(videoId, prevRead, prevReadAt);
      syncOpenReportReadButton(videoId, prevRead);
      renderRadar();
      renderArchive();
      showToast(`Hata: ${err.message}`);
    }
  }
}

function formatAsrSummary() {
  if (!state.asrConfig) return '';
  const gpuLabel = state.asrConfig.useGpu ? 'GPU/Auto' : 'CPU';
  return `${state.asrConfig.provider} · ${state.asrConfig.model} (${gpuLabel})`;
}

function syncSseTooltip() {
  const indicator = document.getElementById('sse-indicator');
  if (!indicator) return;
  const statusText = indicator.classList.contains('is-online') ? 'Canlı bağlantı hazır' : 'Sunucuya bağlanıyor';
  const asr = formatAsrSummary();
  indicator.title = asr ? `${statusText} · ASR: ${asr}` : statusText;
}

function computeArchiveMetrics() {
  const reportedEntries = state.entries.filter((e) => e.hasReport);
  const uniqueTools = new Map();
  for (const entry of reportedEntries) {
    const hasUseful = entry.usefulnessScore != null && Number.isFinite(Number(entry.usefulnessScore));
    const usefulVal = hasUseful ? Number(entry.usefulnessScore) : 0;
    for (const item of entry.items || []) {
      const key = item.canonicalId || (item.name || '').toLowerCase();
      if (!key) continue;
      if (!uniqueTools.has(key)) {
        uniqueTools.set(key, {
          canonicalId: key,
          alreadyInstalled: Boolean(item.alreadyInstalled),
          hasUseful,
          maxUseful: usefulVal,
        });
      } else {
        const cur = uniqueTools.get(key);
        if (item.alreadyInstalled) cur.alreadyInstalled = true;
        if (hasUseful) {
          cur.maxUseful = cur.hasUseful ? Math.max(cur.maxUseful, usefulVal) : usefulVal;
          cur.hasUseful = true;
        }
      }
    }
  }

  let highUsefulCount = 0;
  let installedCount = 0;
  for (const t of uniqueTools.values()) {
    if (t.hasUseful && t.maxUseful >= 7) highUsefulCount += 1;
    if (getEffectiveStatus(t.canonicalId, t.alreadyInstalled).status === 'installed') {
      installedCount += 1;
    }
  }

  return {
    totalReports: reportedEntries.length,
    totalTools: uniqueTools.size,
    highUsefulCount,
    installedCount,
  };
}

function updateSidebarMeta() {
  const runningJobs = Array.from(state.activeJobs.values()).filter(
    (j) => !['done', 'error'].includes(j.stage)
  ).length;

  const activeEl = document.getElementById('nav-active-count');
  activeEl.hidden = runningJobs === 0;
  activeEl.textContent = String(runningJobs);

  const metrics = computeArchiveMetrics();
  const archiveCountEl = document.getElementById('nav-archive-count');
  if (archiveCountEl) {
    archiveCountEl.textContent = String(metrics.totalTools);
    archiveCountEl.title = 'Toplam incelenen araç';
  }

  const asr = formatAsrSummary();
  if (asr) {
    const settingsAsrEl = document.getElementById('settings-asr-meta');
    if (settingsAsrEl) settingsAsrEl.textContent = asr;
  }
  syncSseTooltip();
}

// =========================================================
// TAB 1: RADAR (Multi-URL Box + Thin Live Strip + Recent 5)
// =========================================================
function autoResizeRadarInput() {
  const el = document.getElementById('urls-input');
  if (!el) return;
  el.style.height = 'auto';
  const nextHeight = Math.min(Math.max(el.scrollHeight, 56), 240);
  el.style.height = `${nextHeight}px`;
}

function updateUrlDetectPill() {
  const input = document.getElementById('urls-input');
  const pill = document.getElementById('url-detect-pill');
  if (!input || !pill) return;
  const raw = input.value.trim();
  if (!raw) {
    pill.textContent = '';
    pill.hidden = true;
    return;
  }
  const tokens = raw.split(/[\r\n\s]+/).filter(Boolean);
  let videos = 0;
  let articles = 0;
  for (const t of tokens) {
    try {
      const u = new URL(t);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') continue;
      if (VIDEO_HOSTS_RE.test(u.hostname) || /\.(mp4|mov|mkv|webm)$/i.test(u.pathname)) videos++;
      else articles++;
    } catch {
      // ignore non-url token
    }
  }
  const parts = [];
  if (videos > 0) parts.push(`${videos} video`);
  if (articles > 0) parts.push(`${articles} haber/makale`);
  pill.textContent = parts.length > 0 ? parts.join(' · ') : 'Geçerli URL bekleniyor';
  pill.hidden = false;
}

function stageOrder(stage) {
  if (stage === 'queued' || stage === 'downloading') return 0;
  if (stage === 'transcribing') return 1;
  if (stage === 'keyframes' || stage === 'ready') return 2;
  if (stage === 'queued_analysis' || stage === 'analyzing') return 3;
  if (stage === 'done') return 4;
  return -1;
}

function renderRadarKpis() {
  const totalReportsEl = document.getElementById('kpi-total-reports');
  const totalToolsEl = document.getElementById('kpi-total-tools');
  const highUsefulEl = document.getElementById('kpi-high-usefulness');
  const installedEl = document.getElementById('kpi-installed-tools');
  if (!totalReportsEl || !totalToolsEl || !highUsefulEl || !installedEl) return;

  const metrics = computeArchiveMetrics();
  totalReportsEl.textContent = String(metrics.totalReports);
  totalToolsEl.textContent = String(metrics.totalTools);
  highUsefulEl.textContent = String(metrics.highUsefulCount);
  installedEl.textContent = String(metrics.installedCount);
}

function renderRadar() {
  renderRadarKpis();

  // 1. Thin Live Pipeline Strip — HIDDEN when idle!
  const stripWrap = document.getElementById('live-strip-wrap');
  const container = document.getElementById('live-job-container');
  const badge = document.getElementById('pipeline-live-badge');

  const visibleJobs = Array.from(state.activeJobs.values())
    .filter((j) => j.stage !== 'done')
    .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());

  if (visibleJobs.length === 0) {
    stripWrap.hidden = true;
    container.innerHTML = '';
  } else {
    stripWrap.hidden = false;
    const queuedCount = visibleJobs.filter((j) => j.stage === 'queued_analysis').length;
    badge.textContent =
      queuedCount > 0 ? `${visibleJobs.length} aktif · ${queuedCount} sırada` : `${visibleJobs.length} aktif işlem`;

    container.innerHTML = visibleJobs
      .slice(0, 5)
      .map((job) => {
        const isError = job.stage === 'error';
        const isQueued = job.stage === 'queued_analysis';
        const order = stageOrder(job.stage);
        const stepDefs =
          job.sourceType === 'article'
            ? STAGE_STEPS_ARTICLE
            : job.sourceType === 'carousel'
              ? STAGE_STEPS_CAROUSEL
              : STAGE_STEPS_VIDEO;

        const stepsHtml = stepDefs
          .map((step, idx) => {
            let cls = 'step-node';
            if (isError && idx === Math.max(0, Math.min(3, order))) cls += ' is-error';
            else if (order > idx) cls += ' is-done';
            else if (order === idx) cls += ' is-active';
            return `<div class="${cls}">${escapeHtml(step.label)}</div>`;
          })
          .join('');

        const elapsedText = formatElapsed(job.startedAt, isError ? job.updatedAt : null);
        const logs = Array.isArray(job.logs) ? job.logs : [];
        const logLinesHtml = logs
          .slice(-8)
          .map(
            (entry) => `
            <div class="live-log-line ${entry.level === 'error' ? 'is-error' : ''}">
              <span class="live-log-time">${String(Math.floor((entry.elapsedSec || 0) / 60)).padStart(2, '0')}:${String((entry.elapsedSec || 0) % 60).padStart(2, '0')}</span>
              ${entry.tool ? `<span class="live-log-tool">[${escapeHtml(entry.tool)}]</span>` : ''}
              <span>${escapeHtml(entry.label)}</span>
            </div>
          `
          )
          .join('');

        // On active jobs show live log directly; on error show concise plain Turkish ONCE + collapsible technical log ONCE!
        const activeLogsHtml = !isError && logs.length > 0
          ? `<div class="live-log-box" data-testid="live-agy-log">${logLinesHtml}</div>`
          : '';

        const cmd = `/video-factcheck ${job.videoId}`;
        const techDetailsContent = [
          logLinesHtml ? `<div class="live-log-box">${logLinesHtml}</div>` : '',
          job.rawError ? `<pre class="raw-error-pre">${escapeHtml(job.rawError)}</pre>` : '',
        ]
          .filter(Boolean)
          .join('');

        const errorBlock = isError
          ? `
            <div class="inline-alert" data-testid="pipeline-error-summary" style="margin-top:0;">${escapeHtml(job.error || 'İşlem sırasında bir hata oluştu.')}</div>
            <div class="cmd-actions" style="align-items:center;">
              <button type="button" class="btn btn-secondary btn-sm" data-run-agy="${escapeHtml(job.videoId)}">Tekrar Dene</button>
              ${
                techDetailsContent
                  ? `<details class="manual-fallback" data-testid="tech-log-details"><summary>Teknik Logu Göster</summary>${techDetailsContent}</details>`
                  : ''
              }
              <details class="manual-fallback">
                <summary>Manuel komut</summary>
                <div class="manual-fallback-body">
                  <code class="cmd-code">${escapeHtml(cmd)}</code>
                  <button type="button" class="btn btn-ghost btn-sm" data-copy-cmd="${escapeHtml(cmd)}">Kopyala</button>
                </div>
              </details>
            </div>
          `
          : '';

        const metaRightHtml = isError
          ? `${job.exitCode != null ? `<span class="badge badge-bad">Çıkış kodu: ${job.exitCode}</span>` : ''}`
          : `<span>${escapeHtml(job.message || '')}</span>`;

        return `
          <div class="pipeline-card" data-job-id="${escapeHtml(job.jobId)}">
            <div class="pipeline-head">
              <span class="pipeline-id">${escapeHtml(job.videoId)} · ${escapeHtml(sourceTypeLabel(job.sourceType))}</span>
              <div class="cmd-actions">
                <span class="mono-tag">${job.analysisMode === 'deep' ? 'Derin' : 'Hızlı'}</span>
                ${isQueued && job.queuePosition ? `<span class="badge badge-warn">Sırada #${job.queuePosition}</span>` : ''}
                <span class="pipeline-pct">%${Math.round(job.progress || 0)}</span>
              </div>
            </div>
            <div class="step-rail">${stepsHtml}</div>
            <div class="progress-track">
              <div class="progress-fill" style="width:${Math.min(100, Math.max(0, job.progress || 0))}%"></div>
            </div>
            <div class="live-meta-row">
              <span data-elapsed-for="${escapeHtml(job.jobId)}">Geçen süre: ${escapeHtml(elapsedText)}</span>
              ${metaRightHtml}
            </div>
            ${activeLogsHtml}
            ${errorBlock}
          </div>
        `;
      })
      .join('');
  }

  // 2. Recent Completed Reports (6 cards: balanced 3x2 grid on desktop)
  const grid = document.getElementById('recent-reports-grid');
  const recent = state.entries.filter((e) => e.hasReport).slice(0, 6);
  if (recent.length === 0) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column:1 / -1;">
        <h2>Henüz tamamlanan rapor yok</h2>
        <p>Yukarıya bir video veya makale bağlantısı yapıştırıp <strong>Analiz Et</strong> butonuna basın.</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = recent
    .map((e) => {
      const hasUseful = e.usefulnessScore != null;
      const hasCred = e.credibilityScore != null;
      const stamp = formatShortStamp(e.analysisNumber, e.analyzedAt || e.updatedAt);
      const hasPreview = Boolean(e.previewImage);
      const platformBadgeLabel = e.platform || sourceTypeLabel(e.sourceType);
      const coverHtml = `
        <div class="recent-card-cover ${hasPreview ? 'has-thumb' : 'is-fallback'}">
          <div class="cover-fallback-band" aria-hidden="true">
            <span class="cover-fallback-icon">${renderPlatformIcon(e.sourceType)}</span>
            <span class="cover-fallback-label">${escapeHtml(platformBadgeLabel)}</span>
          </div>
          ${hasPreview ? `<img class="recent-cover-img" src="${escapeHtml(e.previewImage)}" alt="" loading="lazy" />` : ''}
          <div class="cover-overlay-meta" aria-hidden="true">
            <span class="cover-type-chip">${renderPlatformIcon(e.sourceType)}<span>${escapeHtml(sourceTypeLabel(e.sourceType))}</span></span>
            <span class="cover-stamp-chip tabular-nums">${escapeHtml(stamp)}</span>
          </div>
        </div>
      `;

      const isUnread = isReadTrackingEnabled() && Boolean(e.hasReport && !e.isRead);
      return `
        <button type="button" class="recent-card m-focus-ring ${isUnread ? 'is-unread' : ''}" data-open-report="${escapeHtml(e.videoId)}" data-from-view="radar">
          ${coverHtml}
          <div class="recent-card-body">
            <div class="recent-card-head">
              <div class="recent-card-title-row">
                ${isUnread ? '<span class="unread-dot" role="img" title="Okunmadı" aria-label="Okunmadı"></span>' : ''}
                <h3 class="recent-card-title">${escapeHtml(e.displayTitle)}</h3>
              </div>
              <div class="recent-card-sub">${escapeHtml(formatChannelTag(e.channel, e.platform, e.sourceType))}</div>
            </div>
            <p class="recent-card-reason">${escapeHtml(e.usefulnessReason || e.executiveSummary || '')}</p>
            <div class="recent-card-meters">
              ${renderScoreMeter('Gerçeklik', e.credibilityScore, hasCred)}
              ${renderScoreMeter('Fayda', e.usefulnessScore, hasUseful)}
            </div>
          </div>
        </button>
      `;
    })
    .join('');
}

// =========================================================
// TAB 2: ARŞİV (Unified List + Quick Pills + Grouping + Channels)
// =========================================================
function entryMatchesQuickFilter(entry, filter) {
  if (filter === 'all') return true;
  if (!entry.hasReport) return false;
  if (filter === 'high_usefulness') return Number(entry.usefulnessScore) >= 7;
  if (filter === 'installable') {
    return (entry.items || []).some((it) => it.actionType === 'installable_tool' && !it.alreadyInstalled);
  }
  if (filter === 'practice_info') {
    return (entry.items || []).some((it) => it.actionType === 'project_practice' || it.actionType === 'info_only');
  }
  if (filter === 'already_installed') {
    return (entry.items || []).some((it) => it.alreadyInstalled === true);
  }
  return true;
}

function itemMatchesQuickFilter(item, entry, filter) {
  if (filter === 'all') return true;
  if (filter === 'high_usefulness') return Number(entry.usefulnessScore) >= 7;
  if (filter === 'installable') return item.actionType === 'installable_tool' && !item.alreadyInstalled;
  if (filter === 'practice_info') return item.actionType === 'project_practice' || item.actionType === 'info_only';
  if (filter === 'already_installed') return item.alreadyInstalled === true;
  return true;
}

function getUserNoteEntry(canonicalId) {
  const entry = canonicalId ? state.userNotes[canonicalId] : null;
  const readAt = typeof entry?.readAt === 'string' && entry.readAt ? entry.readAt : null;
  return {
    status: entry?.status || null,
    note: typeof entry?.note === 'string' ? entry.note : '',
    manualClear: Boolean(entry?.manualClear),
    readAt,
    isRead: Boolean(readAt),
    updatedAt: entry?.updatedAt || null,
  };
}

function renderRowStatusDotInner(cls) {
  return cls === 'is-saved' ? SVG_ICONS.statusSavedMini : '';
}

function getEffectiveStatus(canonicalId, alreadyInstalled = false) {
  const entry = getUserNoteEntry(canonicalId);
  if (entry.status) {
    return { status: entry.status, isAuto: false };
  }
  if (entry.manualClear) {
    return { status: null, isAuto: false };
  }
  if (alreadyInstalled) {
    return { status: 'installed', isAuto: true };
  }
  return { status: null, isAuto: false };
}

const AGENT_NOTE_COLLAPSE_THRESHOLD = 240;

function resolveFullAgentNote(agentNote = '', fallbackNote = '', alreadyInstalled = false) {
  const raw = String(agentNote || fallbackNote || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (raw) return raw;
  if (alreadyInstalled) {
    return 'Ortamında zaten mevcut; ekstra kurulum yapmadan doğrudan kullanabilirsin.';
  }
  return 'Özel bir AGY notu yok; detaylar için rapor özetini inceleyebilirsin.';
}

function resolveCompactAgentNote(agentNote = '', fallbackNote = '', alreadyInstalled = false, maxLen = 190) {
  const raw = resolveFullAgentNote(agentNote, fallbackNote, alreadyInstalled);
  if (raw.length <= maxLen) return raw;
  const sent = raw.match(/^(.+?[.!?])(?:\s+|$)/);
  if (sent && sent[1].length >= 40 && sent[1].length <= maxLen) return sent[1].trim();
  const slice = raw.slice(0, maxLen - 1);
  const sp = slice.lastIndexOf(' ');
  return `${(sp >= 60 ? slice.slice(0, sp) : slice).replace(/[,;:\-\s]+$/, '')}…`;
}

function getStatusTriggerPresentation(effective) {
  const def = USER_STATUS_BUTTONS.find((b) => b.key === effective.status);
  if (!def) {
    return {
      cls: 'is-unset',
      icon: SVG_ICONS.statusNone,
      label: 'Durum',
      title: 'Kişisel durum seç',
    };
  }
  return {
    cls: `is-${def.key} is-active`,
    icon: def.icon,
    label: def.label,
    title: def.title,
  };
}

function renderPersonalStatusStrip(canonicalId, { alreadyInstalled = false, agentNote = '', fallbackNote = '' } = {}) {
  if (!canonicalId) return '';
  const entry = getUserNoteEntry(canonicalId);
  const effective = getEffectiveStatus(canonicalId, alreadyInstalled);
  const safeId = escapeHtml(canonicalId);
  const fullAgentNote = resolveFullAgentNote(agentNote, fallbackNote, alreadyInstalled);
  const isLongAgentNote = fullAgentNote.length > AGENT_NOTE_COLLAPSE_THRESHOLD;
  const shortAgentNote = isLongAgentNote
    ? resolveCompactAgentNote(fullAgentNote, '', alreadyInstalled, 190)
    : fullAgentNote;
  const agentNoteHtml = isLongAgentNote
    ? `
      <div class="agent-note-row" data-agent-note="1">
        <p class="agent-note-body">
          <span class="agent-note-label">AGY</span>
          <span class="agent-note-text" data-agent-note-short="1">${escapeHtml(shortAgentNote)}</span>
          <span class="agent-note-text" data-agent-note-full="1" hidden>${escapeHtml(fullAgentNote)}</span>
        </p>
        <button type="button" class="agent-note-toggle m-focus-ring" data-agent-note-toggle="1" aria-expanded="false">Devamını gör</button>
      </div>
    `
    : `
      <div class="agent-note-row" data-agent-note="1">
        <p class="agent-note-body">
          <span class="agent-note-label">AGY</span>
          <span class="agent-note-text">${escapeHtml(fullAgentNote)}</span>
        </p>
      </div>
    `;
  const hasNote = Boolean(entry.note);
  const trigger = getStatusTriggerPresentation(effective);
  const triggerAutoBadge =
    effective.status === 'installed' && effective.isAuto
      ? `<span class="auto-installed-tag" title="Rapor verisinden otomatik tespit edildi; kapatmak için menüden tıklayın">Oto</span>`
      : '';

  const menuItemsHtml = USER_STATUS_BUTTONS.map((btn) => {
    const active = effective.status === btn.key;
    const isAutoBtn = btn.key === 'installed' && effective.isAuto;
    const autoBadge = isAutoBtn
      ? `<span class="auto-installed-tag" title="Rapor verisinden otomatik tespit edildi">Oto</span>`
      : '';
    return `
      <button
        type="button"
        class="status-menu-item is-${btn.key} ${active ? 'is-active' : ''} ${isAutoBtn ? 'is-auto-installed' : ''}"
        role="menuitemradio"
        aria-checked="${String(active)}"
        data-user-status-btn="${btn.key}"
        data-canonical-id="${safeId}"
        title="${escapeHtml(btn.title)}"
      >
        <span class="status-menu-item-left">${btn.icon}<span>${escapeHtml(btn.label)}</span>${autoBadge}</span>
        <span class="status-menu-check" aria-hidden="true">${active ? SVG_ICONS.checkSmall : ''}</span>
      </button>
    `;
  }).join('');

  return `
    <div class="user-status-strip" data-user-note-strip="${safeId}" data-already-installed="${String(Boolean(alreadyInstalled))}">
      ${agentNoteHtml}

      <button
        type="button"
        class="user-note-display m-focus-ring"
        data-user-note-edit="1"
        data-user-note-display="1"
        data-canonical-id="${safeId}"
        title="Notu düzenlemek için tıkla"
        ${hasNote ? '' : 'hidden'}
      >
        ${SVG_ICONS.noteEdit}
        <span class="user-note-display-text">${escapeHtml(entry.note)}</span>
      </button>

      <div class="user-note-editor" data-user-note-editor="1" hidden>
        <input
          type="text"
          class="user-note-input"
          maxlength="280"
          data-user-note-input="1"
          data-canonical-id="${safeId}"
          value="${escapeHtml(entry.note)}"
          placeholder="Kısa notun (Enter ile kaydet, Esc ile vazgeç)..."
          aria-label="Senin Notun"
        />
      </div>

      <div class="card-controls-row">
        <div class="status-picker" data-status-picker="${safeId}">
          <button
            type="button"
            class="status-picker-trigger m-btn m-focus-ring ${trigger.cls}"
            data-status-picker-trigger="${safeId}"
            aria-haspopup="menu"
            aria-expanded="false"
            title="${escapeHtml(trigger.title)}"
          >
            <span class="status-picker-icon" aria-hidden="true">${trigger.icon}</span>
            <span class="status-picker-label">${escapeHtml(trigger.label)}</span>
            ${triggerAutoBadge}
            ${SVG_ICONS.chevronDown}
          </button>
          <div class="status-picker-menu m-popover" data-status-picker-menu="${safeId}" role="menu">
            ${menuItemsHtml}
          </div>
        </div>
        <div class="card-controls-right">
          <span class="user-note-saved-badge" data-user-note-feedback="1" aria-live="polite" hidden>Kaydedildi</span>
          <button
            type="button"
            class="user-note-add-btn m-btn m-focus-ring"
            data-user-note-edit="1"
            data-user-note-add="1"
            data-canonical-id="${safeId}"
            title="Kişisel not ekle"
            ${hasNote ? 'hidden' : ''}
          >
            ${SVG_ICONS.notePlus}
            <span>Not</span>
          </button>
        </div>
      </div>
    </div>
  `;
}

function renderUserStatusFilterBar(baseTools) {
  const bar = document.getElementById('user-status-filter-bar');
  if (!bar) return;
  bar.hidden = false;

  const counts = {
    all: baseTools.length,
    saved: 0,
    installed: 0,
    rejected: 0,
  };
  for (const g of baseTools) {
    const st = getEffectiveStatus(g.canonicalId, g.alreadyInstalled).status;
    if (st && Object.prototype.hasOwnProperty.call(counts, st)) {
      counts[st] += 1;
    }
  }

  bar.innerHTML = [
    `<span class="user-status-filter-label">Kişisel Durum:</span>`,
    ...USER_STATUS_FILTER_OPTIONS.map((opt) => {
      const active = state.userStatusFilter === opt.key;
      const cls = opt.key === 'all' ? '' : `is-${opt.key}`;
      return `<button type="button" class="user-status-filter-btn ${cls} ${active ? 'is-active' : ''}" data-user-status-filter="${opt.key}" aria-pressed="${String(active)}">${escapeHtml(opt.label)} <span class="topic-tag-count">${counts[opt.key]}</span></button>`;
    }),
  ].join('');
}

function syncUserNoteStripsInDom(canonicalId, showSaved = false) {
  const entry = getUserNoteEntry(canonicalId);
  const strips = document.querySelectorAll('[data-user-note-strip]');
  for (const strip of strips) {
    if (strip.dataset.userNoteStrip !== canonicalId) continue;

    const alreadyInstalled = strip.dataset.alreadyInstalled === 'true';
    const effective = getEffectiveStatus(canonicalId, alreadyInstalled);

    // Sync single compact status picker trigger
    const triggerBtn = strip.querySelector('[data-status-picker-trigger]');
    if (triggerBtn) {
      const pres = getStatusTriggerPresentation(effective);
      triggerBtn.className = `status-picker-trigger m-btn m-focus-ring ${pres.cls}`;
      triggerBtn.title = pres.title;
      const iconEl = triggerBtn.querySelector('.status-picker-icon');
      const labelEl = triggerBtn.querySelector('.status-picker-label');
      if (iconEl) iconEl.innerHTML = pres.icon;
      if (labelEl) labelEl.textContent = pres.label;

      const isAutoInstalled = effective.status === 'installed' && effective.isAuto;
      const existingAuto = triggerBtn.querySelector('.auto-installed-tag');
      if (isAutoInstalled && !existingAuto) {
        const tag = document.createElement('span');
        tag.className = 'auto-installed-tag';
        tag.title = 'Rapor verisinden otomatik tespit edildi; kapatmak için menüden tıklayın';
        tag.textContent = 'Oto';
        const chevron = triggerBtn.querySelector('.status-chevron');
        if (chevron) triggerBtn.insertBefore(tag, chevron);
        else triggerBtn.appendChild(tag);
      } else if (!isAutoInstalled && existingAuto) {
        existingAuto.remove();
      }
    }

    strip.querySelectorAll('[data-user-status-btn]').forEach((btn) => {
      const key = btn.dataset.userStatusBtn;
      const active = effective.status === key;
      const isAutoBtn = key === 'installed' && effective.isAuto;
      btn.classList.toggle('is-active', active);
      btn.classList.toggle('is-auto-installed', isAutoBtn);
      if (btn.classList.contains('status-seg-btn')) {
        btn.setAttribute('aria-pressed', String(active));
      } else {
        btn.setAttribute('aria-checked', String(active));
      }

      const checkEl = btn.querySelector('.status-menu-check');
      if (checkEl) checkEl.innerHTML = active ? SVG_ICONS.checkSmall : '';

      if (key === 'installed') {
        const leftWrap = btn.querySelector('.status-menu-item-left') || btn;
        const existingTag = leftWrap.querySelector('.auto-installed-tag');
        if (isAutoBtn && !existingTag) {
          const tag = document.createElement('span');
          tag.className = 'auto-installed-tag';
          tag.title = 'Rapor verisinden otomatik tespit edildi';
          tag.textContent = 'Oto';
          leftWrap.appendChild(tag);
        } else if (!isAutoBtn && existingTag) {
          existingTag.remove();
        }
      }
    });

    const input = strip.querySelector('[data-user-note-input]');
    const isInspectorNote = input?.dataset.inspectorNote === '1';
    const editor = strip.querySelector('[data-user-note-editor]');
    const displayBtn = strip.querySelector('[data-user-note-display]');
    const displayText = displayBtn?.querySelector('.user-note-display-text');
    const addBtn = strip.querySelector('[data-user-note-add]');
    const isEditing = Boolean(editor && !editor.hidden && input && document.activeElement === input);

    if (input && document.activeElement !== input) {
      input.value = entry.note;
    }
    if (displayText) {
      displayText.textContent = entry.note;
    }
    if (!isInspectorNote && !isEditing) {
      if (editor) editor.hidden = true;
      const hasNote = Boolean(entry.note);
      if (displayBtn) displayBtn.hidden = !hasNote;
      if (addBtn) addBtn.hidden = hasNote;
    }

    const toolCard = strip.closest('.tool-card');
    if (toolCard) {
      toolCard.classList.toggle('is-user-rejected', effective.status === 'rejected' && state.userStatusFilter === 'all');
    }

    if (showSaved) {
      const badge = strip.querySelector('[data-user-note-feedback]');
      if (badge) {
        badge.hidden = false;
        const prevTimer = state.userNoteFeedbackTimers.get(badge);
        if (prevTimer) clearTimeout(prevTimer);
        const timer = setTimeout(() => {
          badge.hidden = true;
        }, 1800);
        state.userNoteFeedbackTimers.set(badge, timer);
      }
    }
  }

  // Sync left Master list row status dot & dimmed rejected state
  document.querySelectorAll('.tool-list-row[data-canonical-id]').forEach((row) => {
    if (row.dataset.canonicalId !== canonicalId) return;
    const toolObj = (state.lastVisibleTools || []).find((t) => t.canonicalId === canonicalId);
    const effective = getEffectiveStatus(canonicalId, Boolean(toolObj?.alreadyInstalled));
    row.classList.toggle('is-user-rejected', effective.status === 'rejected' && state.userStatusFilter === 'all');
    const dot = row.querySelector('.row-status-dot');
    if (dot) {
      const statusMeta = getRowStatusDotMeta(effective);
      dot.className = `row-status-dot ${statusMeta.cls}`;
      dot.title = statusMeta.label;
      dot.setAttribute('aria-label', statusMeta.label);
      dot.innerHTML = renderRowStatusDotInner(statusMeta.cls);
    }
  });
}

function persistUserNote(canonicalId, nextStatus, rawNote, { skipIfUnchanged = false, manualClear = false } = {}) {
  if (!canonicalId) return Promise.resolve();
  const normalizedStatus = ['saved', 'installed', 'rejected'].includes(nextStatus) ? nextStatus : null;
  const normalizedNote = String(rawNote ?? '').replace(/[\r\n]+/g, ' ').trim().slice(0, 280);
  const normalizedManualClear = normalizedStatus !== null ? false : Boolean(manualClear);

  const prev = getUserNoteEntry(canonicalId);
  const statusChanged = prev.status !== normalizedStatus || prev.manualClear !== normalizedManualClear;
  if (skipIfUnchanged && !statusChanged && prev.note === normalizedNote) {
    return Promise.resolve();
  }

  // Optimistic update prevents duplicate PUT on rapid Enter -> blur transitions
  if (normalizedStatus === null && normalizedNote === '' && !normalizedManualClear && !prev.readAt) {
    delete state.userNotes[canonicalId];
  } else {
    state.userNotes[canonicalId] = {
      status: normalizedStatus,
      note: normalizedNote,
      manualClear: normalizedManualClear,
      readAt: prev.readAt || null,
      updatedAt: new Date().toISOString(),
    };
  }

  const prevQueue = state.userNoteQueues.get(canonicalId) || Promise.resolve();
  const nextQueue = prevQueue
    .catch(() => {})
    .then(async () => {
      const res = await fetch('/api/user-notes', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          canonicalId,
          status: normalizedStatus,
          note: normalizedNote,
          manualClear: normalizedManualClear,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Kişisel not kaydedilemedi.');
      }

      if (data.userNotes && typeof data.userNotes === 'object') {
        state.userNotes = data.userNotes;
      } else if (data.deleted || !data.entry) {
        delete state.userNotes[canonicalId];
      } else {
        state.userNotes[canonicalId] = data.entry;
      }

      const inToolsTab = state.view === 'archive' && state.archiveTab === 'tools';
      renderRadarKpis();
      syncChatScopeCounts();
      if (inToolsTab && statusChanged && state.userStatusFilter !== 'all') {
        renderArchive();
        showToast('Kişisel durum kaydedildi.');
      } else {
        syncUserNoteStripsInDom(canonicalId, true);
        if (inToolsTab && Array.isArray(state.lastBaseTools)) {
          renderUserStatusFilterBar(state.lastBaseTools);
        }
      }
    })
    .catch((err) => {
      showToast(`Kaydedilemedi: ${err.message}`);
      loadOverview(true);
    });

  state.userNoteQueues.set(canonicalId, nextQueue);
  return nextQueue;
}

function applyLocalToolReadState(canonicalId, isRead, readAt = null) {
  if (!canonicalId) return;
  const prev = getUserNoteEntry(canonicalId);
  const cleanReadAt = isRead ? readAt || prev.readAt || new Date().toISOString() : null;
  if (!cleanReadAt && prev.status === null && prev.note === '' && !prev.manualClear) {
    delete state.userNotes[canonicalId];
  } else {
    state.userNotes[canonicalId] = {
      status: prev.status,
      note: prev.note,
      manualClear: prev.manualClear,
      readAt: cleanReadAt,
      updatedAt: prev.updatedAt,
    };
  }
}

function syncToolReadInDom(canonicalId, isRead) {
  if (!canonicalId) return;
  const unread = isReadTrackingEnabled() && !isRead;

  document.querySelectorAll('.tool-list-row[data-canonical-id]').forEach((row) => {
    if (row.dataset.canonicalId !== canonicalId) return;
    row.classList.toggle('is-unread', unread);
    const titleLine = row.querySelector('.tool-row-title-line');
    if (!titleLine) return;
    const existingDot = titleLine.querySelector('.unread-dot');
    if (unread && !existingDot) {
      const dot = document.createElement('span');
      dot.className = 'unread-dot';
      dot.setAttribute('role', 'img');
      dot.title = 'Okunmadı';
      dot.setAttribute('aria-label', 'Okunmadı');
      titleLine.insertBefore(dot, titleLine.firstChild);
    } else if (!unread && existingDot) {
      existingDot.remove();
    }
  });

  const btn = document.querySelector(`[data-toggle-tool-read="${CSS.escape(canonicalId)}"]`);
  if (btn) {
    btn.dataset.nextRead = isRead ? 'false' : 'true';
    btn.textContent = isRead ? 'Okunmadı yap' : 'Okundu işaretle';
    btn.setAttribute('aria-pressed', String(Boolean(isRead)));
  }
}

function setToolReadState(canonicalId, read, { silent = false } = {}) {
  if (!canonicalId || !isReadTrackingEnabled()) return Promise.resolve();
  const prev = getUserNoteEntry(canonicalId);
  const targetRead = Boolean(read);

  applyLocalToolReadState(canonicalId, targetRead, targetRead ? new Date().toISOString() : null);
  syncToolReadInDom(canonicalId, targetRead);

  const prevQueue = state.userNoteQueues.get(canonicalId) || Promise.resolve();
  const nextQueue = prevQueue
    .catch(() => {})
    .then(async () => {
      const res = await fetch('/api/user-notes/read', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ canonicalId, read: targetRead }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Araç okundu durumu kaydedilemedi.');
      }
      if (data.userNotes && typeof data.userNotes === 'object') {
        state.userNotes = data.userNotes;
      } else {
        applyLocalToolReadState(canonicalId, Boolean(data.isRead), data.readAt || null);
      }
      syncToolReadInDom(canonicalId, Boolean(data.isRead));
      if (!silent) {
        showToast(data.isRead ? 'Araç okundu olarak işaretlendi.' : 'Araç okunmadı olarak işaretlendi.');
      }
    })
    .catch((err) => {
      if (!silent) {
        applyLocalToolReadState(canonicalId, prev.isRead, prev.readAt);
        syncToolReadInDom(canonicalId, prev.isRead);
        showToast(`Hata: ${err.message}`);
      }
    });

  state.userNoteQueues.set(canonicalId, nextQueue);
  return nextQueue;
}

// =========================================================
// LIBRARY AI CHAT (Persistent Multi-turn Assistant + Master-Detail Sync)
// =========================================================
const CHAT_SCOPE_LABELS = {
  all: 'Tüm Arşiv',
  installed: 'Sadece Kurulu',
  uninstalled: 'Kurulmamış',
  active_filter: 'Aktif Filtre',
};

function formatInlineMarkdown(escapedText) {
  let out = escapedText;
  out = out.replace(/`([^`]+)`/g, '<code class="chat-inline-code">$1</code>');
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,!?:;]|$)/g, '$1<em>$2</em>');
  return out;
}

function formatChatMessageHtml(rawText) {
  const normalized = String(rawText || '').replace(/\r\n/g, '\n').trim();
  if (!normalized) return '';

  // Extract fenced code blocks safely before line parsing
  const codeBlocks = [];
  const withPlaceholders = normalized.replace(/```([a-z0-9_-]*)\n?([\s\S]*?)```/gi, (_, _lang, code) => {
    const idx = codeBlocks.length;
    codeBlocks.push(`<pre class="chat-code-block"><code>${escapeHtml(String(code || '').replace(/\n$/, ''))}</code></pre>`);
    return `\n@@CODEBLOCK_${idx}@@\n`;
  });

  const lines = withPlaceholders.split('\n');
  const htmlParts = [];
  let listType = null; // 'ul' | 'ol'
  let listItems = [];
  let paraLines = [];

  const flushPara = () => {
    if (paraLines.length === 0) return;
    htmlParts.push(`<p>${paraLines.map((l) => formatInlineMarkdown(escapeHtml(l))).join('<br />')}</p>`);
    paraLines = [];
  };

  const flushList = () => {
    if (!listType || listItems.length === 0) return;
    htmlParts.push(`<${listType} class="chat-md-list">${listItems.join('')}</${listType}>`);
    listType = null;
    listItems = [];
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    const codeMatch = trimmed.match(/^@@CODEBLOCK_(\d+)@@$/);
    if (codeMatch) {
      flushPara();
      flushList();
      htmlParts.push(codeBlocks[Number(codeMatch[1])] || '');
      continue;
    }

    if (!trimmed) {
      flushPara();
      flushList();
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      flushPara();
      flushList();
      const level = headingMatch[1].length;
      const cls = level <= 2 ? 'chat-md-h' : 'chat-md-h4';
      const tag = level <= 2 ? 'h3' : 'h4';
      htmlParts.push(`<${tag} class="${cls}">${formatInlineMarkdown(escapeHtml(headingMatch[2]))}</${tag}>`);
      continue;
    }

    const ulMatch = trimmed.match(/^[-*•]\s+(.+)$/);
    if (ulMatch) {
      flushPara();
      if (listType && listType !== 'ul') flushList();
      listType = 'ul';
      listItems.push(`<li>${formatInlineMarkdown(escapeHtml(ulMatch[1]))}</li>`);
      continue;
    }

    const olMatch = trimmed.match(/^\d+[.)]\s+(.+)$/);
    if (olMatch) {
      flushPara();
      if (listType && listType !== 'ol') flushList();
      listType = 'ol';
      listItems.push(`<li>${formatInlineMarkdown(escapeHtml(olMatch[1]))}</li>`);
      continue;
    }

    flushList();
    paraLines.push(rawLine);
  }

  flushPara();
  flushList();
  return htmlParts.join('');
}

function renderCompareSelectionBar() {
  const bar = document.getElementById('compare-selection-bar');
  if (!bar) return;
  const isTools = state.view === 'archive' && state.archiveTab === 'tools';
  if (!isTools || state.compareIds.length === 0) {
    bar.hidden = true;
    bar.innerHTML = '';
    return;
  }

  const nameById = new Map((state.lastBaseTools || []).map((t) => [t.canonicalId, t.name]));
  const names = state.compareIds.map((id) => nameById.get(id) || id);
  const ready = state.compareIds.length === 2;

  bar.hidden = false;
  bar.innerHTML = `
    <div class="compare-bar-info">
      <span class="badge badge-neutral">Kıyaslama (${state.compareIds.length}/2)</span>
      <span class="compare-bar-names">${names.map((n) => `<strong>${escapeHtml(n)}</strong>`).join(' · ')}</span>
      ${!ready ? '<span class="hint-text">Kıyaslamak için 1 araç daha seç</span>' : ''}
    </div>
    <div class="cmd-actions">
      <button type="button" class="btn btn-neutral-cta btn-sm" id="compare-launch-btn" data-launch-compare="1" ${ready ? '' : 'disabled'}>Seçili 2 Aracı Kıyasla</button>
      <button type="button" class="btn btn-ghost btn-sm" data-clear-compare="1">Temizle</button>
    </div>
  `;
}

function syncCompareButtonsInDom() {
  const selected = new Set(state.compareIds);
  document.querySelectorAll('[data-compare-toggle]').forEach((btn) => {
    const id = btn.dataset.compareToggle;
    const isSel = selected.has(id);
    btn.classList.toggle('is-active', isSel);
    btn.setAttribute('aria-pressed', String(isSel));
    btn.innerHTML = isSel
      ? `${SVG_ICONS.checkSmall}<span>Seçildi</span>`
      : `${SVG_ICONS.compare}<span>Kıyasla</span>`;
    const card = btn.closest('.tool-card');
    if (card) card.classList.toggle('is-compare-selected', isSel);
  });
  renderCompareSelectionBar();
}

function toggleCompareSelection(canonicalId) {
  if (!canonicalId) return;
  const idx = state.compareIds.indexOf(canonicalId);
  if (idx >= 0) {
    state.compareIds.splice(idx, 1);
  } else {
    if (state.compareIds.length >= 2) {
      state.compareIds.shift();
    }
    state.compareIds.push(canonicalId);
  }
  syncCompareButtonsInDom();
}

function getActiveChatSession() {
  return (state.chatSessions || []).find((s) => s.id === state.chatActiveSessionId) || state.chatSessions[0] || null;
}

function getActiveFocusedTool() {
  const cid = state.selectedToolCanonicalId;
  if (!cid || state.chatFocusedToolDismissedFor === cid) return null;
  return (
    (state.lastVisibleTools || []).find((t) => t.canonicalId === cid) ||
    (state.lastBaseTools || []).find((t) => t.canonicalId === cid) ||
    null
  );
}

function syncChatFocusedContextBar() {
  const bar = document.getElementById('library-chat-context-bar');
  const nameEl = document.getElementById('library-chat-context-name');
  if (!bar || !nameEl) return;
  const focused = getActiveFocusedTool();
  if (!focused) {
    bar.hidden = true;
    nameEl.textContent = '';
    return;
  }
  bar.hidden = false;
  nameEl.textContent = focused.name;
}

function syncChatScopeCounts() {
  const metrics = computeArchiveMetrics();
  const uninstalledCount = Math.max(0, metrics.totalTools - metrics.installedCount);
  const activeFilterCount = Array.isArray(state.lastFilteredCanonicalIds)
    ? state.lastFilteredCanonicalIds.length
    : metrics.totalTools;

  document.querySelectorAll('[data-chat-scope]').forEach((btn) => {
    const scope = btn.dataset.chatScope;
    if (scope === 'all') {
      btn.title = `Tüm arşiv (${metrics.totalTools} araç)`;
    } else if (scope === 'installed') {
      btn.title = `Sadece kurulu araçlar (${metrics.installedCount} araç)`;
    } else if (scope === 'uninstalled') {
      btn.title = `Henüz kurulmamış araçlar (${uninstalledCount} araç)`;
    } else if (scope === 'active_filter') {
      btn.textContent = `Aktif Filtre (${activeFilterCount})`;
      btn.title = `Arşivdeki aktif filtre sonucu (${activeFilterCount} araç)`;
    }
  });
}

function syncChatScopeChips() {
  document.querySelectorAll('[data-chat-scope]').forEach((btn) => {
    const active = btn.dataset.chatScope === state.chatScope;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-checked', String(active));
  });
  syncChatScopeCounts();
}

function resetClearChatConfirm() {
  if (state.chatClearConfirmTimer) {
    clearTimeout(state.chatClearConfirmTimer);
    state.chatClearConfirmTimer = null;
  }
  const btn = document.getElementById('library-chat-clear-btn');
  if (btn) {
    btn.classList.remove('is-confirming');
    btn.dataset.confirmArmed = '';
    const span = btn.querySelector('span');
    if (span) span.textContent = 'Temizle';
  }
}

function closeChatHistoryMenu() {
  const trigger = document.getElementById('library-chat-history-btn');
  const dropdown = document.getElementById('library-chat-history-dropdown');
  if (dropdown) dropdown.removeAttribute('data-state');
  if (trigger) trigger.setAttribute('aria-expanded', 'false');
}

function renderChatHistoryDropdown() {
  const dropdown = document.getElementById('library-chat-history-dropdown');
  const metaEl = document.getElementById('library-chat-session-meta');
  const histLabel = document.getElementById('library-chat-history-label');
  const active = getActiveChatSession();

  if (metaEl) {
    const count = state.chatMessages.length;
    const scopeLbl = CHAT_SCOPE_LABELS[state.chatScope] || 'Tüm Arşiv';
    const metaText = active
      ? `${active.title} · ${count} mesaj · ${scopeLbl}`
      : `Arşiv hafızası aktif · ${scopeLbl}`;
    metaEl.textContent = metaText;
    metaEl.title = metaText;
  }
  if (histLabel) {
    histLabel.textContent = state.chatSessions.length > 1 ? `Geçmiş (${state.chatSessions.length})` : 'Geçmiş';
  }
  if (!dropdown) return;

  if (!state.chatSessions.length) {
    dropdown.innerHTML = `<div class="empty-compact" style="border:none;padding:10px;">Henüz kayıtlı sohbet yok</div>`;
    return;
  }

  dropdown.innerHTML = state.chatSessions
    .map((s) => {
      const isAct = s.id === state.chatActiveSessionId;
      const msgCount = Array.isArray(s.messages) ? s.messages.length : 0;
      const stamp = formatShortDate(s.updatedAt || s.createdAt);
      const safeId = escapeHtml(s.id);
      return `
        <div class="chat-history-item-row">
          <button
            type="button"
            class="chat-history-item m-focus-ring ${isAct ? 'is-active' : ''}"
            role="menuitem"
            data-chat-select-session="${safeId}"
          >
            <span class="chat-history-item-title">${escapeHtml(s.title || 'Yeni Sohbet')}</span>
            <span class="chat-history-item-meta tabular-nums">${msgCount} mesaj · ${escapeHtml(stamp)}</span>
          </button>
          ${
            state.chatSessions.length > 1
              ? `<button type="button" class="chat-history-delete-btn m-focus-ring" data-chat-delete-session="${safeId}" title="Oturumu sil" aria-label="Oturumu sil">×</button>`
              : ''
          }
        </div>
      `;
    })
    .join('');
}

function applyChatStoreFromServer(data) {
  if (!data) return;
  if (Array.isArray(data.sessions)) {
    state.chatSessions = data.sessions;
  }
  if (data.activeSessionId) {
    state.chatActiveSessionId = data.activeSessionId;
  }
  const active = getActiveChatSession();
  state.chatMessages = Array.isArray(active?.messages) ? [...active.messages] : [];
  state.chatScope = active?.scope || 'all';
  state.chatLoaded = true;
  syncChatScopeChips();
  renderChatHistoryDropdown();
  renderLibraryChatMessages();
  syncChatFocusedContextBar();
}

async function loadLibraryChatSessions(force = false) {
  if (state.chatLoaded && !force) return;
  try {
    const res = await fetch('/api/library/chats');
    if (!res.ok) return;
    const data = await res.json();
    applyChatStoreFromServer(data);
  } catch {
    // non-fatal on initial boot
  }
}

async function createNewChatSession() {
  if (state.chatLoading) return;
  closeChatHistoryMenu();
  resetClearChatConfirm();
  try {
    const res = await fetch('/api/library/chats', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scope: state.chatScope || 'all' }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Yeni sohbet oluşturulamadı.');
    applyChatStoreFromServer(data);
    document.getElementById('library-chat-input')?.focus();
    showToast('Yeni sohbet oturumu açıldı.');
  } catch (err) {
    showToast(`Hata: ${err.message}`);
  }
}

async function switchChatSession(sessionId) {
  if (!sessionId || state.chatLoading) return;
  closeChatHistoryMenu();
  resetClearChatConfirm();
  try {
    const res = await fetch(`/api/library/chats/${encodeURIComponent(sessionId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ activate: true }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Oturum değiştirilemedi.');
    applyChatStoreFromServer(data);
  } catch (err) {
    showToast(`Hata: ${err.message}`);
  }
}

async function deleteChatSession(sessionId) {
  if (!sessionId || state.chatLoading) return;
  resetClearChatConfirm();
  try {
    const res = await fetch(`/api/library/chats/${encodeURIComponent(sessionId)}`, {
      method: 'DELETE',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Oturum silinemedi.');
    applyChatStoreFromServer(data);
    showToast('Sohbet oturumu silindi.');
  } catch (err) {
    showToast(`Hata: ${err.message}`);
  }
}

async function setChatScope(nextScope) {
  if (!['all', 'installed', 'uninstalled', 'active_filter'].includes(nextScope)) return;
  state.chatScope = nextScope;
  syncChatScopeChips();
  renderChatHistoryDropdown();
  if (state.chatActiveSessionId) {
    try {
      const res = await fetch(`/api/library/chats/${encodeURIComponent(state.chatActiveSessionId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scope: nextScope }),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.sessions)) {
          state.chatSessions = data.sessions;
          renderChatHistoryDropdown();
        }
      }
    } catch {
      // ignore background scope save failure
    }
  }
}

function inspectToolInArchive(canonicalId) {
  if (!canonicalId) return;
  closeLibraryChat();

  if (state.view !== 'archive') {
    setView('archive', { pushHistory: true });
  }
  if (state.archiveTab !== 'tools') {
    state.archiveTab = 'tools';
    syncArchiveTabButtons();
    renderArchive();
  }

  // If tool is already rendered in visible Master list, select immediately
  if ((state.lastVisibleTools || []).some((t) => t.canonicalId === canonicalId)) {
    selectArchiveTool(canonicalId, { focusRow: false, scrollIntoView: true });
    const toolObj = state.lastVisibleTools.find((t) => t.canonicalId === canonicalId);
    if (toolObj) showToast(`Arşivde seçildi: ${toolObj.name}`);
    return;
  }

  // If tool is in filtered list beyond visibleCount, expand pagination cleanly
  const idxInFiltered = (state.lastFilteredCanonicalIds || []).indexOf(canonicalId);
  if (idxInFiltered >= 0) {
    state.visibleCount = Math.max(state.visibleCount, idxInFiltered + 1);
    state.selectedToolCanonicalId = canonicalId;
    renderArchive();
    selectArchiveTool(canonicalId, { focusRow: false, scrollIntoView: true });
    const toolObj = (state.lastVisibleTools || []).find((t) => t.canonicalId === canonicalId);
    if (toolObj) showToast(`Arşivde seçildi: ${toolObj.name}`);
    return;
  }

  // Tool is currently filtered out (search/quickFilter/topicTag/auto-hidden): clear filters so user lands directly on it
  state.quickFilter = 'all';
  state.userStatusFilter = 'all';
  state.topicTag = '';
  state.channelFilter = '';
  state.showHiddenLowQuality = true;
  const searchEl = document.getElementById('archive-search');
  const srcEl = document.getElementById('filter-source-type');
  const minU = document.getElementById('filter-min-useful');
  const minC = document.getElementById('filter-min-cred');
  if (searchEl) searchEl.value = '';
  if (srcEl) srcEl.value = '';
  if (minU) minU.value = '0';
  if (minC) minC.value = '0';
  syncQuickFilterButtons();

  state.visibleCount = Math.max(state.visibleCount, 200);
  state.selectedToolCanonicalId = canonicalId;
  renderArchive();
  selectArchiveTool(canonicalId, { focusRow: false, scrollIntoView: true });
  const toolObj = (state.lastVisibleTools || []).find((t) => t.canonicalId === canonicalId);
  if (toolObj) showToast(`Arşivde seçildi: ${toolObj.name}`);
}

function renderLibraryChatMessages() {
  const box = document.getElementById('library-chat-messages');
  const quickChips = document.getElementById('library-chat-quick-chips');
  if (quickChips) {
    quickChips.hidden = state.chatMessages.length > 0;
  }
  if (!box) return;

  if (state.chatMessages.length === 0) {
    box.innerHTML = `
      <div class="chat-empty-state">
        <strong>Hafızalı Arşiv Asistanı</strong>
        <p>Doğrulanmış araçlarını kurulu/yeni ayrımıyla sorgula, takip soruları sor veya yukarıdaki senaryolardan biriyle başla.</p>
      </div>
    `;
    return;
  }

  const CHAT_REFS_COLLAPSE_LIMIT = 6;
  box.innerHTML = state.chatMessages
    .map((msg, msgIdx) => {
      const isUser = msg.role === 'user';
      const refs = Array.isArray(msg.referencedItems) ? msg.referencedItems : [];
      const scannedTools = Array.isArray(msg.scannedTools) ? msg.scannedTools : [];
      const scannedCount = Number.isFinite(Number(msg.scannedCount))
        ? Number(msg.scannedCount)
        : scannedTools.length;
      const msgKey = String(msg.id || `m-${msgIdx}`);
      const isRefsExpanded = state.chatExpandedRefKeys.has(msgKey);
      const overflowCount = Math.max(0, refs.length - CHAT_REFS_COLLAPSE_LIMIT);

      const userContextHtml =
        isUser && msg.focusedTool?.name
          ? `<span class="chat-msg-context-tag">İncelenen: ${escapeHtml(msg.focusedTool.name)}</span>`
          : '';

      const scanTraceHtml =
        !isUser && scannedCount > 0
          ? `
            <details class="chat-scan-trace">
              <summary class="m-focus-ring">
                <span class="tabular-nums">${scannedCount} araç tarandı</span>
                <svg class="ui-icon chat-scan-chevron" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
              </summary>
              <div class="chat-scan-list">
                ${scannedTools
                  .map(
                    (t) =>
                      `<button type="button" class="chat-scanned-pill m-focus-ring" data-inspect-tool="${escapeHtml(t.canonicalId)}" title="Arşivde incele: ${escapeHtml(t.name)}">${escapeHtml(t.name)}</button>`
                  )
                  .join('')}
              </div>
            </details>
          `
          : '';

      const refsHtml =
        !isUser && refs.length > 0
          ? `
            <div class="chat-refs-row" data-chat-refs="1" data-refs-key="${escapeHtml(msgKey)}">
              ${refs
                .map((r, rIdx) => {
                  const isExtra = rIdx >= CHAT_REFS_COLLAPSE_LIMIT;
                  const hideExtra = isExtra && !isRefsExpanded;
                  return `<button type="button" class="chat-ref-pill m-focus-ring ${isExtra ? 'is-extra-ref' : ''}" data-inspect-tool="${escapeHtml(r.canonicalId)}" data-ref-report="${escapeHtml(r.reportId || '')}" title="Arşivde incele: ${escapeHtml(r.name)}" ${hideExtra ? 'hidden' : ''}>${escapeHtml(r.name)} ↗</button>`;
                })
                .join('')}
              ${
                overflowCount > 0
                  ? `<button type="button" class="chat-ref-more-btn m-focus-ring" data-chat-refs-toggle="${escapeHtml(msgKey)}" data-overflow-count="${overflowCount}" aria-expanded="${String(isRefsExpanded)}">${isRefsExpanded ? 'Daha az göster ▴' : `+${overflowCount} araç daha ▾`}</button>`
                  : ''
              }
            </div>
          `
          : '';

      return `
        <div class="chat-msg ${isUser ? 'is-user' : 'is-assistant'}" data-chat-role="${msg.role}">
          ${userContextHtml}
          ${scanTraceHtml}
          <div class="chat-bubble">${isUser ? escapeHtml(msg.content).replace(/\n/g, '<br />') : formatChatMessageHtml(msg.content)}</div>
          ${refsHtml}
        </div>
      `;
    })
    .join('');

  box.scrollTop = box.scrollHeight;
}

async function openLibraryChat() {
  state.chatOpen = true;
  const drawer = document.getElementById('library-chat-drawer');
  const backdrop = document.getElementById('library-chat-backdrop');
  if (backdrop) {
    backdrop.setAttribute('data-state', 'open');
    backdrop.setAttribute('aria-hidden', 'false');
  }
  if (drawer) {
    drawer.removeAttribute('inert');
    drawer.setAttribute('aria-hidden', 'false');
    drawer.setAttribute('data-state', 'open');
  }
  if (!state.chatLoaded) {
    await loadLibraryChatSessions(true);
  }
  syncChatScopeChips();
  renderChatHistoryDropdown();
  renderLibraryChatMessages();
  syncChatFocusedContextBar();
  setTimeout(() => {
    document.getElementById('library-chat-input')?.focus();
  }, 60);
}

function closeLibraryChat() {
  state.chatOpen = false;
  closeChatHistoryMenu();
  resetClearChatConfirm();
  const drawer = document.getElementById('library-chat-drawer');
  const backdrop = document.getElementById('library-chat-backdrop');
  if (drawer) {
    drawer.removeAttribute('data-state');
    drawer.setAttribute('aria-hidden', 'true');
    drawer.setAttribute('inert', '');
  }
  if (backdrop) {
    backdrop.removeAttribute('data-state');
    backdrop.setAttribute('aria-hidden', 'true');
  }
}

async function clearLibraryChat() {
  if (state.chatLoading) return;
  if (state.chatMessages.length === 0) {
    showToast('Aktif sohbet zaten boş.');
    return;
  }

  const btn = document.getElementById('library-chat-clear-btn');
  if (btn && btn.dataset.confirmArmed !== '1') {
    btn.dataset.confirmArmed = '1';
    btn.classList.add('is-confirming');
    const span = btn.querySelector('span');
    if (span) span.textContent = 'Emin misin?';
    state.chatClearConfirmTimer = setTimeout(resetClearChatConfirm, 4000);
    return;
  }

  resetClearChatConfirm();
  const errEl = document.getElementById('library-chat-error');
  if (errEl) {
    errEl.hidden = true;
    errEl.textContent = '';
  }

  try {
    if (state.chatActiveSessionId) {
      const res = await fetch(`/api/library/chats/${encodeURIComponent(state.chatActiveSessionId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clearMessages: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Sohbet temizlenemedi.');
      applyChatStoreFromServer(data);
    } else {
      state.chatMessages = [];
      renderLibraryChatMessages();
    }
    showToast('Aktif sohbet temizlendi.');
  } catch (err) {
    showToast(`Hata: ${err.message}`);
  }
}

async function sendLibraryChatMessage(rawText, { selectedCanonicalIds = [] } = {}) {
  const text = String(rawText || '').trim();
  if (!text || state.chatLoading) return;

  if (!state.chatLoaded) {
    await loadLibraryChatSessions(true);
  }

  resetClearChatConfirm();
  closeChatHistoryMenu();

  const input = document.getElementById('library-chat-input');
  const sendBtn = document.getElementById('library-chat-send-btn');
  const loadingEl = document.getElementById('library-chat-loading');
  const errEl = document.getElementById('library-chat-error');

  if (errEl) {
    errEl.hidden = true;
    errEl.textContent = '';
  }

  const focusedTool = selectedCanonicalIds.length > 0 ? null : getActiveFocusedTool();
  const optimisticUserMsg = {
    role: 'user',
    content: text,
    ...(focusedTool ? { focusedTool: { canonicalId: focusedTool.canonicalId, name: focusedTool.name } } : {}),
  };

  state.chatMessages.push(optimisticUserMsg);
  renderLibraryChatMessages();

  state.chatLoading = true;
  if (input) {
    input.value = '';
    input.disabled = true;
  }
  if (sendBtn) sendBtn.disabled = true;
  if (loadingEl) loadingEl.hidden = false;

  try {
    const payloadMessages = state.chatMessages.slice(-10).map((m) => ({
      role: m.role,
      content: m.content,
    }));
    const body = {
      sessionId: state.chatActiveSessionId,
      messages: payloadMessages,
      scope: state.chatScope || 'all',
    };
    if (state.chatScope === 'active_filter' && Array.isArray(state.lastFilteredCanonicalIds)) {
      body.activeFilterCanonicalIds = state.lastFilteredCanonicalIds.slice(0, 200);
    }
    if (focusedTool) {
      body.focusedCanonicalId = focusedTool.canonicalId;
      body.focusedToolName = focusedTool.name;
    }
    if (Array.isArray(selectedCanonicalIds) && selectedCanonicalIds.length > 0) {
      body.selectedCanonicalIds = selectedCanonicalIds;
    }

    const res = await fetch('/api/library/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (data.demoMode) applyDemoModeState(data.demoMode);
    if (!res.ok) {
      throw new Error(data.error || 'Kütüphane sohbeti yanıt veremedi.');
    }

    if (Array.isArray(data.sessions) && data.activeSessionId) {
      applyChatStoreFromServer(data);
    } else {
      state.chatMessages.push({
        role: 'assistant',
        content: String(data.reply || ''),
        referencedItems: Array.isArray(data.referencedItems) ? data.referencedItems : [],
        scannedCount: Number(data.scannedCount) || 0,
        scannedTools: Array.isArray(data.scannedTools) ? data.scannedTools : [],
        scope: data.scope || state.chatScope,
      });
      renderLibraryChatMessages();
    }
  } catch (err) {
    // Roll back optimistic user bubble on request error so history stays consistent with disk
    state.chatMessages.pop();
    renderLibraryChatMessages();
    if (errEl) {
      errEl.textContent = err.message || 'Sohbet isteği başarısız oldu.';
      errEl.hidden = false;
    } else {
      showToast(`Hata: ${err.message}`);
    }
  } finally {
    state.chatLoading = false;
    if (input) {
      input.disabled = false;
      input.focus();
    }
    if (sendBtn) sendBtn.disabled = false;
    if (loadingEl) loadingEl.hidden = true;
  }
}

function launchCompareSelectedTools() {
  if (state.compareIds.length !== 2) return;
  const ids = [...state.compareIds];
  const nameById = new Map((state.lastBaseTools || []).map((t) => [t.canonicalId, t.name]));
  const name1 = nameById.get(ids[0]) || ids[0];
  const name2 = nameById.get(ids[1]) || ids[1];
  openLibraryChat();
  sendLibraryChatMessage(`Şu 2 aracı benim ortamıma göre kıyasla: ${name1} ve ${name2}`, {
    selectedCanonicalIds: ids,
  });
}

function isToolAutoHidden(g) {
  const userNote = getUserNoteEntry(g.canonicalId);
  if (userNote.status === 'saved' || userNote.status === 'installed') return false;
  const effective = getEffectiveStatus(g.canonicalId, g.alreadyInstalled);
  if (effective.status === 'rejected') return true;
  if (g.hasUsefulScore && g.maxUseful <= 5) return true;
  if (g.hasCredScore && g.maxCred <= 4) return true;
  return false;
}

function isEntryAutoHidden(e) {
  if (!e || !e.hasReport) return false;
  const items = Array.isArray(e.items) ? e.items : [];
  if (
    items.some((it) => {
      const note = getUserNoteEntry(it.canonicalId);
      return note.status === 'saved' || note.status === 'installed';
    })
  ) {
    return false;
  }
  if (
    items.length > 0 &&
    items.every((it) => getEffectiveStatus(it.canonicalId, it.alreadyInstalled).status === 'rejected')
  ) {
    return true;
  }
  if (e.usefulnessScore != null && Number.isFinite(Number(e.usefulnessScore)) && Number(e.usefulnessScore) <= 5) {
    return true;
  }
  if (e.credibilityScore != null && Number.isFinite(Number(e.credibilityScore)) && Number(e.credibilityScore) <= 4) {
    return true;
  }
  return false;
}

function updateHiddenLowToggleBtn(hiddenCount, shouldShowHidden) {
  const btn = document.getElementById('toggle-hidden-low-btn');
  if (!btn) return;
  if (hiddenCount === 0 && !state.showHiddenLowQuality) {
    btn.hidden = true;
    return;
  }
  btn.hidden = false;
  btn.textContent = `Düşük / Elenenler (${hiddenCount})`;
  btn.classList.toggle('is-active', shouldShowHidden);
  btn.setAttribute('aria-pressed', String(shouldShowHidden));
}

function getRowStatusDotMeta(effective) {
  if (effective.status === 'installed') {
    return { cls: 'is-installed', label: effective.isAuto ? 'Kurulu (Oto)' : 'Kurulu' };
  }
  if (effective.status === 'saved') {
    return { cls: 'is-saved', label: 'Bakacağım' };
  }
  if (effective.status === 'rejected') {
    return { cls: 'is-rejected', label: 'İşe Yaramadı' };
  }
  return { cls: 'is-unset', label: 'Durum seçilmedi' };
}

function updateMoreFiltersBadge(isTools) {
  const btn = document.getElementById('archive-more-filters-btn');
  const badge = document.getElementById('more-filters-badge');
  if (!btn || !badge) return;
  let activeCount = 0;
  if (document.getElementById('filter-source-type')?.value) activeCount += 1;
  if (Number(document.getElementById('filter-min-useful')?.value || 0) > 0) activeCount += 1;
  if (Number(document.getElementById('filter-min-cred')?.value || 0) > 0) activeCount += 1;
  if (isTools && state.userStatusFilter !== 'all') activeCount += 1;
  if (isTools && state.topicTag) activeCount += 1;

  badge.hidden = activeCount === 0;
  badge.textContent = String(activeCount);
  btn.classList.toggle('has-active-filters', activeCount > 0);
}

function renderToolInspectorMarkup(g) {
  if (!g) {
    return `
      <div class="empty-compact">
        İncelemek için soldaki listeden bir araç veya yöntem seçin.
      </div>
    `;
  }

  const safeId = escapeHtml(g.canonicalId);
  const entry = getUserNoteEntry(g.canonicalId);
  const effective = getEffectiveStatus(g.canonicalId, g.alreadyInstalled);
  const isCompared = state.compareIds.includes(g.canonicalId);

  const credVal = g.hasCredScore ? Math.min(10, Math.max(0, Number(g.maxCred) || 0)) : 0;
  const credTone = g.hasCredScore ? scoreTone(credVal) : 'none';
  const credPct = g.hasCredScore ? Math.round((credVal / 10) * 100) : 0;
  const credSub = !g.hasCredScore
    ? 'Hesaplanmadı'
    : credVal >= 8
      ? 'Yüksek güven'
      : credVal >= 5
        ? 'Kısmen güvenilir'
        : 'Düşük güven';

  const usefulVal = g.hasUsefulScore ? Math.min(10, Math.max(0, Number(g.maxUseful) || 0)) : 0;
  const usefulTone = g.hasUsefulScore ? scoreTone(usefulVal) : 'none';
  const usefulPct = g.hasUsefulScore ? Math.round((usefulVal / 10) * 100) : 0;
  const usefulSub = !g.hasUsefulScore
    ? 'Hesaplanmadı'
    : usefulVal >= 8
      ? 'Yüksek fayda'
      : usefulVal >= 5
        ? 'Koşullu fayda'
        : 'Düşük fayda';

  const agyFullText =
    String(g.agentNote || g.shouldInstallNote || '').trim() ||
    (g.alreadyInstalled
      ? 'Ortamında zaten mevcut; ekstra kurulum yapmadan doğrudan kullanabilirsin.'
      : 'Özel bir AGY notu yok; detaylar için aşağıdaki kaynak raporu inceleyebilirsin.');

  const tagsHtml = g.tags
    .map((t) => {
      const isActiveTag = state.topicTag === t;
      return `<button type="button" class="topic-chip m-focus-ring ${isActiveTag ? 'is-active' : ''}" data-topic-tag="${escapeHtml(t)}">${escapeHtml(t)}</button>`;
    })
    .join('');

  const statusSegmentHtml = USER_STATUS_BUTTONS.map((btn) => {
    const active = effective.status === btn.key;
    const isAutoBtn = btn.key === 'installed' && effective.isAuto;
    const autoBadge = isAutoBtn
      ? `<span class="auto-installed-tag" title="Rapor verisinden otomatik tespit edildi; kapatmak için tıklayın">Oto</span>`
      : '';
    return `
      <button
        type="button"
        class="status-seg-btn is-${btn.key} m-btn m-focus-ring ${active ? 'is-active' : ''} ${isAutoBtn ? 'is-auto-installed' : ''}"
        aria-pressed="${String(active)}"
        data-user-status-btn="${btn.key}"
        data-canonical-id="${safeId}"
        title="${escapeHtml(btn.title)}"
      >
        ${btn.icon}
        <span>${escapeHtml(btn.label)}</span>
        ${autoBadge}
      </button>
    `;
  }).join('');

  const sourcesHtml = g.sources
    .map((s) => {
      const numPart = s.analysisNumber != null ? `#${s.analysisNumber}` : '';
      const scorePair = `G:${s.cred ?? '—'} · F:${s.useful ?? '—'}`;
      const isSourceUnread = isReadTrackingEnabled() && !s.isRead;
      return `
        <div class="inspector-source-item ${isSourceUnread ? 'is-unread' : ''}">
          <div class="inspector-source-info">
            <div class="inspector-source-title-row">
              ${isSourceUnread ? '<span class="unread-dot" role="img" title="Okunmadı" aria-label="Okunmadı"></span>' : ''}
              <div class="inspector-source-title" title="${escapeHtml(s.displayTitle)}">${escapeHtml(s.displayTitle)}</div>
            </div>
            <div class="inspector-source-meta">
              ${numPart ? `<span class="meta-stamp tabular-nums">${escapeHtml(numPart)}</span><span class="meta-sep" aria-hidden="true">·</span>` : ''}
              <span>${escapeHtml(s.channelTag)}</span>
              <span class="meta-sep" aria-hidden="true">·</span>
              <span class="tabular-nums">${escapeHtml(scorePair)}</span>
            </div>
          </div>
          <button
            type="button"
            class="btn btn-secondary btn-sm m-btn m-focus-ring"
            data-open-report="${escapeHtml(s.videoId)}"
            data-from-view="archive"
            data-card-canonical="${safeId}"
          >Raporu Aç</button>
        </div>
      `;
    })
    .join('');

  return `
    <div
      class="inspector-inner m-panel-swap"
      data-user-note-strip="${safeId}"
      data-already-installed="${String(Boolean(g.alreadyInstalled))}"
      data-inspector-canonical="${safeId}"
    >
      <div class="inspector-header">
        ${renderToolMonogram(g.name, g.tags)}
        <div class="inspector-title-block">
          <h2 class="inspector-title">${escapeHtml(g.name)}</h2>
          <div class="inspector-badges">
            <span class="badge ${statusBadgeClass(g.actionType)}">${escapeHtml(actionTypeLabel(g.actionType))}</span>
            ${g.alreadyInstalled ? `<span class="badge badge-ok">Sende Zaten Var</span>` : ''}
            ${tagsHtml}
          </div>
        </div>
      </div>

      <div class="inspector-action-row">
        <div class="status-segmented" role="group" aria-label="Kişisel durum">
          ${statusSegmentHtml}
        </div>
        <div class="inspector-secondary-actions">
          <button
            type="button"
            class="compare-toggle-btn m-btn m-focus-ring ${isCompared ? 'is-active' : ''}"
            data-compare-toggle="${safeId}"
            aria-pressed="${String(isCompared)}"
          >${isCompared ? `${SVG_ICONS.checkSmall}<span>Seçildi</span>` : `${SVG_ICONS.compare}<span>Kıyasla</span>`}</button>
          ${
            isReadTrackingEnabled()
              ? `<button
            type="button"
            class="btn btn-ghost btn-sm m-btn m-focus-ring"
            data-toggle-tool-read="${safeId}"
            data-next-read="${entry.isRead ? 'false' : 'true'}"
            aria-pressed="${String(entry.isRead)}"
          >${entry.isRead ? 'Okunmadı yap' : 'Okundu işaretle'}</button>`
              : ''
          }
        </div>
      </div>

      <div class="inspector-metrics-grid">
        <div class="inspector-metric-box">
          <div class="inspector-metric-head">
            <span class="inspector-metric-label">Gerçeklik</span>
            <strong class="inspector-metric-val tabular-nums">${g.hasCredScore ? credVal : '—'}<small>/10</small></strong>
          </div>
          <div class="inspector-meter-track" aria-hidden="true">
            <span class="inspector-meter-fill tone-${credTone}" style="width:${credPct}%"></span>
          </div>
          <span class="inspector-metric-sub">${escapeHtml(credSub)}</span>
        </div>

        <div class="inspector-metric-box">
          <div class="inspector-metric-head">
            <span class="inspector-metric-label">Senin İçin Faydalı</span>
            <strong class="inspector-metric-val tabular-nums">${g.hasUsefulScore ? usefulVal : '—'}<small>/10</small></strong>
          </div>
          <div class="inspector-meter-track" aria-hidden="true">
            <span class="inspector-meter-fill tone-${usefulTone}" style="width:${usefulPct}%"></span>
          </div>
          <span class="inspector-metric-sub">${escapeHtml(usefulSub)}</span>
        </div>
      </div>

      <div class="inspector-section">
        <div class="inspector-section-label">Açıklama</div>
        <p class="inspector-summary">${escapeHtml(g.summary || 'Bu öğe için özet açıklama bulunmuyor.')}</p>
      </div>

      <div class="inspector-agy-card" data-agent-note="1">
        <div class="inspector-agy-title">
          <span>AGY Değerlendirmesi</span>
        </div>
        <p class="inspector-agy-text">${escapeHtml(agyFullText)}</p>
      </div>

      <div class="inspector-section">
        <div class="inspector-section-label">Kaynak İçerik (${g.sources.length})</div>
        <div class="inspector-sources-list">${sourcesHtml}</div>
      </div>

      <div class="inspector-note-box">
        <div class="inspector-note-head">
          <label class="inspector-section-label" for="inspector-note-field">Kişisel Not</label>
          <span class="user-note-saved-badge" data-user-note-feedback="1" aria-live="polite" hidden>Kaydedildi</span>
        </div>
        <div class="inspector-note-field-row">
          <textarea
            id="inspector-note-field"
            class="inspector-note-textarea"
            rows="2"
            maxlength="280"
            data-user-note-input="1"
            data-inspector-note="1"
            data-canonical-id="${safeId}"
            placeholder="Bu araç hakkında kendi notunu yaz (Enter veya dışarı tıklayınca kaydedilir)..."
          >${escapeHtml(entry.note)}</textarea>
          <button
            type="button"
            class="btn btn-secondary btn-sm m-btn m-focus-ring"
            data-inspector-note-save="1"
            data-canonical-id="${safeId}"
          >Kaydet</button>
        </div>
      </div>
    </div>
  `;
}

function selectArchiveTool(canonicalId, { focusRow = false, scrollIntoView = true, markRead = true } = {}) {
  const tool = (state.lastVisibleTools || []).find((t) => t.canonicalId === canonicalId);
  if (!tool) return;
  if (state.selectedToolCanonicalId !== tool.canonicalId) {
    state.chatFocusedToolDismissedFor = null;
  }
  state.selectedToolCanonicalId = tool.canonicalId;
  syncChatFocusedContextBar();

  let activeRow = null;
  document.querySelectorAll('.tool-list-row[data-select-tool]').forEach((row) => {
    const selected = row.dataset.selectTool === tool.canonicalId;
    row.classList.toggle('is-selected', selected);
    row.setAttribute('aria-current', selected ? 'true' : 'false');
    if (selected) activeRow = row;
  });

  const detailPane = document.getElementById('tools-detail-pane');
  if (detailPane) {
    detailPane.innerHTML = renderToolInspectorMarkup(tool);
    detailPane.scrollTop = 0;
  }

  if (markRead && !getUserNoteEntry(tool.canonicalId).isRead) {
    setToolReadState(tool.canonicalId, true, { silent: true });
  }

  if (activeRow) {
    if (scrollIntoView) {
      activeRow.scrollIntoView({ block: 'nearest' });
    }
    if (focusRow) {
      activeRow.focus({ preventScroll: true });
    }
  }
}

function resetPaginationAndRenderArchive() {
  state.visibleCount = PAGE_SIZE;
  renderArchive();
}

function renderArchive() {
  const listPane = document.getElementById('archive-list-pane');
  const channelsPane = document.getElementById('archive-channels-pane');
  const topbarControls = document.getElementById('archive-topbar-controls');
  const topicTagsBar = document.getElementById('topic-tags-bar');
  const userStatusFilterBar = document.getElementById('user-status-filter-bar');
  const chatTriggerBtn = document.getElementById('open-library-chat-btn');
  const toolsActionsWrap = document.getElementById('archive-tools-actions');
  const archiveMdBtn = document.getElementById('archive-export-md-btn');

  const isChannels = state.archiveTab === 'channels';
  const isTools = state.archiveTab === 'tools';
  listPane.hidden = isChannels;
  channelsPane.hidden = !isChannels;
  if (topbarControls) topbarControls.hidden = isChannels;
  if (toolsActionsWrap) toolsActionsWrap.hidden = false;
  if (chatTriggerBtn) chatTriggerBtn.hidden = !isTools;
  if (archiveMdBtn) {
    const curMin = Number(document.getElementById('filter-min-useful')?.value || 0);
    const exportMin = curMin > 0 ? curMin : 6;
    archiveMdBtn.href = `/api/export/markdown?minUsefulness=${exportMin}`;
  }
  renderCompareSelectionBar();

  if (isChannels) {
    renderChannelsPane();
    return;
  }

  const query = (document.getElementById('archive-search').value || '').trim().toLowerCase();
  const hashNumMatch = query.match(/^#(\d+)$/);
  const plainNumMatch = query.match(/^(\d+)$/);
  const srcFilter = document.getElementById('filter-source-type').value;
  const minUseful = Number(document.getElementById('filter-min-useful').value || 0);
  const minCred = Number(document.getElementById('filter-min-cred').value || 0);
  const sortMode = document.getElementById('filter-sort').value;
  const autoRevealHidden =
    (isTools && state.userStatusFilter === 'rejected') ||
    (minUseful > 0 && minUseful <= 5) ||
    Boolean(hashNumMatch || plainNumMatch);
  const shouldShowHidden = state.showHiddenLowQuality || autoRevealHidden;

  const chip = document.getElementById('channel-filter-chip');
  if (state.channelFilter) {
    chip.hidden = false;
    chip.innerHTML = `Kanal: ${escapeHtml(state.channelFilter)} <button type="button" class="btn btn-ghost btn-sm" style="min-height:22px;padding:0 6px;margin-left:6px;" data-clear-channel="1">×</button>`;
  } else {
    chip.hidden = true;
    chip.textContent = '';
  }

  const statsEl = document.getElementById('archive-stats');
  const resultsEl = document.getElementById('archive-results');

  if (isTools) {
    // Build deduplicated Tools & Methods library (grouped silently by canonicalId)
    const allToolsMap = new Map();
    for (const entry of state.entries) {
      if (!entry.hasReport) continue;
      if (srcFilter && entry.sourceType !== srcFilter) continue;
      if (state.channelFilter && (entry.channel || entry.platform || '').toLowerCase() !== state.channelFilter.toLowerCase()) continue;
      if (minUseful > 0 && (Number(entry.usefulnessScore) || 0) < minUseful) continue;
      if (minCred > 0 && (Number(entry.credibilityScore) || 0) < minCred) continue;

      const hasCred = entry.credibilityScore != null && Number.isFinite(Number(entry.credibilityScore));
      const hasUseful = entry.usefulnessScore != null && Number.isFinite(Number(entry.usefulnessScore));

      for (const item of entry.items || []) {
        if (!itemMatchesQuickFilter(item, entry, state.quickFilter)) continue;
        const key = item.canonicalId || item.name.toLowerCase();
        const itemTags = Array.isArray(item.tags) && item.tags.length > 0 ? item.tags : ['Diğer'];
        if (!allToolsMap.has(key)) {
          allToolsMap.set(key, {
            canonicalId: key,
            name: item.name,
            actionType: item.actionType,
            alreadyInstalled: Boolean(item.alreadyInstalled),
            summary: item.summary || '',
            agentNote: item.agentNote || '',
            shouldInstallNote: item.shouldInstallNote || '',
            tags: [...itemTags],
            maxCred: hasCred ? Number(entry.credibilityScore) : 0,
            maxUseful: hasUseful ? Number(entry.usefulnessScore) : 0,
            hasCredScore: hasCred,
            hasUsefulScore: hasUseful,
            latestAt: entry.analyzedAt || entry.updatedAt || '',
            earliestAt: entry.analyzedAt || entry.updatedAt || '',
            sources: [],
          });
        }
        const g = allToolsMap.get(key);
        if (hasCred) {
          g.maxCred = g.hasCredScore ? Math.max(g.maxCred, Number(entry.credibilityScore)) : Number(entry.credibilityScore);
          g.hasCredScore = true;
        }
        if (hasUseful) {
          g.maxUseful = g.hasUsefulScore ? Math.max(g.maxUseful, Number(entry.usefulnessScore)) : Number(entry.usefulnessScore);
          g.hasUsefulScore = true;
        }
        if (item.alreadyInstalled) g.alreadyInstalled = true;
        if (item.agentNote && item.agentNote.length > (g.agentNote || '').length) {
          g.agentNote = item.agentNote;
        }
        if (item.shouldInstallNote && !g.shouldInstallNote) {
          g.shouldInstallNote = item.shouldInstallNote;
        }
        const entryTime = entry.analyzedAt || entry.updatedAt || '';
        if (entryTime && (!g.latestAt || new Date(entryTime).getTime() > new Date(g.latestAt).getTime())) {
          g.latestAt = entryTime;
        }
        if (entryTime && (!g.earliestAt || new Date(entryTime).getTime() < new Date(g.earliestAt).getTime())) {
          g.earliestAt = entryTime;
        }
        for (const t of itemTags) {
          if (!g.tags.includes(t)) g.tags.push(t);
        }
        if (!g.sources.some((s) => s.videoId === entry.videoId)) {
          g.sources.push({
            videoId: entry.videoId,
            analysisNumber: entry.analysisNumber ?? null,
            displayTitle: entry.displayTitle,
            channelTag: formatChannelTag(entry.channel, entry.platform, entry.sourceType),
            cred: entry.credibilityScore,
            useful: entry.usefulnessScore,
            isRead: Boolean(entry.isRead),
            readAt: entry.readAt || null,
          });
        }
      }
    }

    const baseTools = Array.from(allToolsMap.values());
    state.lastBaseTools = baseTools;

    // Render personal status filter bar with live counts
    renderUserStatusFilterBar(baseTools);

    // Render clickable topic tags bar with live counts (visible pool respects auto-hide unless shown)
    const tagCountPool = shouldShowHidden ? baseTools : baseTools.filter((g) => !isToolAutoHidden(g));
    const tagCounts = new Map();
    for (const tag of STANDARD_ITEM_TAGS) tagCounts.set(tag, 0);
    for (const g of tagCountPool) {
      for (const t of g.tags) {
        tagCounts.set(t, (tagCounts.get(t) || 0) + 1);
      }
    }

    if (topicTagsBar) {
      topicTagsBar.hidden = false;
      topicTagsBar.innerHTML = [
        `<button type="button" class="topic-tag-btn ${!state.topicTag ? 'is-active' : ''}" data-topic-tag="">Tüm Konular <span class="topic-tag-count">${tagCountPool.length}</span></button>`,
        ...STANDARD_ITEM_TAGS.map((tag) => {
          const count = tagCounts.get(tag) || 0;
          const active = state.topicTag === tag;
          return `<button type="button" class="topic-tag-btn ${active ? 'is-active' : ''}" data-topic-tag="${escapeHtml(tag)}">${escapeHtml(tag)} <span class="topic-tag-count">${count}</span></button>`;
        }),
      ].join('');
    }

    // Filter by effective personal status, topic tag, and search query BEFORE auto-hide count
    const matchedBeforeHide = baseTools.filter((g) => {
      const userNote = getUserNoteEntry(g.canonicalId);
      const effective = getEffectiveStatus(g.canonicalId, g.alreadyInstalled);
      if (state.userStatusFilter !== 'all' && effective.status !== state.userStatusFilter) return false;
      if (state.topicTag && !g.tags.includes(state.topicTag)) return false;
      if (query) {
        if (hashNumMatch) {
          const targetNum = Number(hashNumMatch[1]);
          if (!g.sources.some((s) => Number(s.analysisNumber) === targetNum)) return false;
        } else {
          const matchesPlainNum =
            plainNumMatch && g.sources.some((s) => Number(s.analysisNumber) === Number(plainNumMatch[1]));
          if (!matchesPlainNum) {
            const hay = [
              g.name,
              g.summary,
              g.agentNote,
              userNote.note,
              ...g.tags,
              ...g.sources.map((s) => `${s.analysisNumber ? `#${s.analysisNumber}` : ''} ${s.channelTag} ${s.displayTitle}`),
            ]
              .join(' ')
              .toLowerCase();
            if (!hay.includes(query)) return false;
          }
        }
      }
      return true;
    });

    const hiddenCount = matchedBeforeHide.filter((g) => isToolAutoHidden(g)).length;
    updateHiddenLowToggleBtn(hiddenCount, shouldShowHidden);

    const filteredTools = shouldShowHidden
      ? matchedBeforeHide
      : matchedBeforeHide.filter((g) => !isToolAutoHidden(g));

    if (sortMode === 'usefulness_desc') {
      filteredTools.sort((a, b) => b.maxUseful - a.maxUseful || b.maxCred - a.maxCred);
    } else if (sortMode === 'credibility_desc') {
      filteredTools.sort((a, b) => b.maxCred - a.maxCred || b.maxUseful - a.maxUseful);
    } else if (sortMode === 'oldest') {
      filteredTools.sort(
        (a, b) =>
          new Date(a.earliestAt || a.latestAt || 0).getTime() - new Date(b.earliestAt || b.latestAt || 0).getTime() ||
          b.maxUseful - a.maxUseful
      );
    } else {
      filteredTools.sort(
        (a, b) =>
          new Date(b.latestAt || 0).getTime() - new Date(a.latestAt || 0).getTime() ||
          b.maxUseful - a.maxUseful
      );
    }

    const visibleTools = filteredTools.slice(0, state.visibleCount);
    state.lastFilteredCanonicalIds = filteredTools.map((t) => t.canonicalId);
    state.lastVisibleTools = visibleTools;
    updateMoreFiltersBadge(true);
    syncChatScopeCounts();
    statsEl.textContent = `${visibleTools.length} / ${filteredTools.length} araç`;

    if (filteredTools.length === 0) {
      state.selectedToolCanonicalId = null;
      syncChatFocusedContextBar();
      const hint =
        !shouldShowHidden && hiddenCount > 0
          ? `Bu filtrede ${hiddenCount} düşük puanlı veya elenen öğe gizlendi. Görmek için yukarıdaki "Düşük / Elenenler (${hiddenCount})" butonuna tıkla.`
          : 'Kişisel durum, konu etiketi veya arama filtresini temizleyerek tekrar deneyin.';
      resultsEl.innerHTML = `<div class="empty-state"><h2>Eşleşen araç veya yöntem bulunamadı</h2><p>${escapeHtml(hint)}</p></div>`;
      return;
    }

    if (!state.selectedToolCanonicalId || !visibleTools.some((t) => t.canonicalId === state.selectedToolCanonicalId)) {
      state.selectedToolCanonicalId = visibleTools[0].canonicalId;
    }
    syncChatFocusedContextBar();
    const selectedTool =
      visibleTools.find((t) => t.canonicalId === state.selectedToolCanonicalId) || visibleTools[0];

    const loadMoreHtml =
      filteredTools.length > visibleTools.length
        ? `
          <div class="tools-master-footer">
            <button type="button" class="btn btn-secondary btn-sm m-btn m-focus-ring" id="archive-load-more-btn" data-load-more="1">
              Daha Fazla Göster (${visibleTools.length} / ${filteredTools.length})
            </button>
          </div>
        `
        : '';

    const masterRowsHtml = visibleTools
      .map((g) => {
        const effective = getEffectiveStatus(g.canonicalId, g.alreadyInstalled);
        const isDimmedRejected = effective.status === 'rejected' && state.userStatusFilter === 'all';
        const isSelected = g.canonicalId === selectedTool.canonicalId;
        const usefulTone = g.hasUsefulScore ? scoreTone(g.maxUseful) : 'none';
        const statusDot = getRowStatusDotMeta(effective);
        const isToolUnread = isReadTrackingEnabled() && !getUserNoteEntry(g.canonicalId).isRead;
        const safeId = escapeHtml(g.canonicalId);

        return `
          <li>
            <button
              type="button"
              class="tool-list-row m-focus-ring ${isSelected ? 'is-selected' : ''} ${isDimmedRejected ? 'is-user-rejected' : ''} ${isToolUnread ? 'is-unread' : ''}"
              data-select-tool="${safeId}"
              data-tool-card="1"
              data-canonical-id="${safeId}"
              aria-current="${isSelected ? 'true' : 'false'}"
            >
              ${renderToolMonogram(g.name, g.tags)}
              <span class="tool-row-main">
                <span class="tool-row-title-line">
                  ${isToolUnread ? '<span class="unread-dot" role="img" title="Okunmadı" aria-label="Okunmadı"></span>' : ''}
                  <span class="tool-row-name">${escapeHtml(g.name)}</span>
                </span>
                <span class="tool-row-summary">${escapeHtml(g.summary || g.agentNote || '')}</span>
              </span>
              <span class="tool-row-right">
                <span class="row-score-pill tone-${usefulTone} tabular-nums" title="Senin İçin Faydalı Skoru">
                  <span class="score-dot tone-${usefulTone}" aria-hidden="true"></span>
                  <span>${g.hasUsefulScore ? `${g.maxUseful}/10` : '—'}</span>
                </span>
                <span class="row-status-dot ${statusDot.cls}" title="${escapeHtml(statusDot.label)}" aria-label="${escapeHtml(statusDot.label)}">${renderRowStatusDotInner(statusDot.cls)}</span>
              </span>
            </button>
          </li>
        `;
      })
      .join('');

    resultsEl.innerHTML = `
      <div class="tools-split-pane" id="tools-split-pane">
        <div class="tools-master-pane" role="region" aria-label="Araçlar ve yöntemler listesi">
          <ul class="tools-master-list" id="tools-master-list">
            ${masterRowsHtml}
          </ul>
          ${loadMoreHtml}
        </div>
        <aside class="tools-detail-pane" id="tools-detail-pane" aria-label="Seçili araç inceleme paneli">
          ${renderToolInspectorMarkup(selectedTool)}
        </aside>
      </div>
    `;
    return;
  }

  // Tab 2: Videolar & Makaleler (Classic source-based list)
  if (topicTagsBar) topicTagsBar.hidden = true;
  if (userStatusFilterBar) userStatusFilterBar.hidden = true;

  const matchedSourcesBeforeHide = state.entries.filter((e) => {
    if (!entryMatchesQuickFilter(e, state.quickFilter)) return false;
    if (srcFilter && e.sourceType !== srcFilter) return false;
    if (state.channelFilter && (e.channel || e.platform || '').toLowerCase() !== state.channelFilter.toLowerCase()) return false;
    if (minUseful > 0 && (Number(e.usefulnessScore) || 0) < minUseful) return false;
    if (minCred > 0 && (Number(e.credibilityScore) || 0) < minCred) return false;
    if (query) {
      if (hashNumMatch) {
        if (Number(e.analysisNumber) !== Number(hashNumMatch[1])) return false;
      } else {
        const matchesPlainNum = plainNumMatch && Number(e.analysisNumber) === Number(plainNumMatch[1]);
        if (!matchesPlainNum) {
          const hay = [
            e.analysisNumber != null ? `#${e.analysisNumber} ${e.analysisNumber}` : '',
            e.videoId,
            e.displayTitle,
            e.channel,
            e.platform,
            e.executiveSummary,
            e.usefulnessReason,
            ...(e.items || []).map((it) => `${it.name} ${(it.tags || []).join(' ')} ${it.summary}`),
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(query)) return false;
        }
      }
    }
    return true;
  });

  const hiddenSourcesCount = matchedSourcesBeforeHide.filter((e) => isEntryAutoHidden(e)).length;
  updateHiddenLowToggleBtn(hiddenSourcesCount, shouldShowHidden);

  const filtered = shouldShowHidden
    ? matchedSourcesBeforeHide
    : matchedSourcesBeforeHide.filter((e) => !isEntryAutoHidden(e));

  if (sortMode === 'usefulness_desc') {
    filtered.sort((a, b) => (Number(b.usefulnessScore) || -1) - (Number(a.usefulnessScore) || -1));
  } else if (sortMode === 'credibility_desc') {
    filtered.sort((a, b) => (Number(b.credibilityScore) || -1) - (Number(a.credibilityScore) || -1));
  } else if (sortMode === 'oldest') {
    filtered.sort(
      (a, b) =>
        new Date(a.analyzedAt || a.updatedAt || 0).getTime() - new Date(b.analyzedAt || b.updatedAt || 0).getTime() ||
        (Number(a.analysisNumber) || Number.MAX_SAFE_INTEGER) - (Number(b.analysisNumber) || Number.MAX_SAFE_INTEGER)
    );
  } else {
    filtered.sort(
      (a, b) =>
        new Date(b.analyzedAt || b.updatedAt || 0).getTime() - new Date(a.analyzedAt || a.updatedAt || 0).getTime() ||
        (Number(b.analysisNumber) || 0) - (Number(a.analysisNumber) || 0)
    );
  }

  const visibleSources = filtered.slice(0, state.visibleCount);
  updateMoreFiltersBadge(false);
  statsEl.textContent = `${visibleSources.length} / ${filtered.length} kayıt`;

  if (filtered.length === 0) {
    const hint =
      !shouldShowHidden && hiddenSourcesCount > 0
        ? `Bu görünümde ${hiddenSourcesCount} düşük puanlı veya elenen kayıt gizlendi. "Düşük / Elenenleri Göster (${hiddenSourcesCount})" butonunu kullanabilirsin.`
        : 'Hızlı filtreleri veya arama kelimesini değiştirin.';
    resultsEl.innerHTML = `<div class="empty-state"><h2>Eşleşen kayıt bulunamadı</h2><p>${escapeHtml(hint)}</p></div>`;
    return;
  }

  const loadMoreSourcesHtml =
    filtered.length > visibleSources.length
      ? `
        <div class="load-more-wrap">
          <button type="button" class="btn btn-secondary" id="archive-load-more-btn" data-load-more="1">
            Daha Fazla Göster (${visibleSources.length} / ${filtered.length})
          </button>
        </div>
      `
      : '';

  resultsEl.innerHTML = `
    <div class="archive-list">
      ${visibleSources
        .map((e) => {
          const hasUseful = e.usefulnessScore != null;
          const hasCred = e.credibilityScore != null;
          const stamp = formatAnalysisStamp(e.analysisNumber, e.analyzedAt || e.updatedAt);

          const scoresInline = e.hasReport
            ? `
              ${renderInlineScore('Gerçeklik', e.credibilityScore, hasCred)}
              <span class="meta-sep" aria-hidden="true">·</span>
              ${renderInlineScore('Fayda', e.usefulnessScore, hasUseful)}
            `
            : `<span class="badge badge-warn">Doğrulama Bekliyor</span>`;

          const singleBadge =
            e.hasReport && e.category
              ? `<span class="badge badge-cat">${escapeHtml(categoryLabel(e.category))}</span>`
              : '';

          const isUnread = isReadTrackingEnabled() && Boolean(e.hasReport && !e.isRead);
          return `
            <article class="archive-row source-card ${isUnread ? 'is-unread' : ''}" data-source-card="${escapeHtml(e.videoId)}" data-analysis-number="${e.analysisNumber != null ? escapeHtml(String(e.analysisNumber)) : ''}">
              <div class="source-card-body">
                <div class="archive-row-title-row">
                  ${isUnread ? '<span class="unread-dot" role="img" title="Okunmadı" aria-label="Okunmadı"></span>' : ''}
                  <h2 class="archive-row-title">${escapeHtml(e.displayTitle)}</h2>
                </div>
                <div class="card-meta-inline">
                  <span class="meta-stamp tabular-nums">${escapeHtml(stamp)}</span>
                  <span class="meta-sep" aria-hidden="true">·</span>
                  <span>${escapeHtml(sourceTypeLabel(e.sourceType))}</span>
                  <span class="meta-sep" aria-hidden="true">·</span>
                  <span>${escapeHtml(formatChannelTag(e.channel, e.platform, e.sourceType))}</span>
                  <span class="meta-sep" aria-hidden="true">·</span>
                  <span class="tabular-nums">${e.claimsCount} iddia</span>
                  <span class="meta-sep" aria-hidden="true">·</span>
                  ${scoresInline}
                  ${singleBadge}
                </div>
                ${e.usefulnessReason ? `<p class="archive-reason">${escapeHtml(e.usefulnessReason)}</p>` : e.executiveSummary ? `<p class="archive-row-desc">${escapeHtml(e.executiveSummary)}</p>` : ''}
              </div>
              <div class="cmd-actions">
                ${
                  e.hasReport
                    ? `<button type="button" class="btn btn-secondary btn-sm" data-open-report="${escapeHtml(e.videoId)}" data-from-view="archive">Raporu Aç</button>`
                    : `<button type="button" class="btn btn-secondary btn-sm" data-run-agy="${escapeHtml(e.videoId)}">Analiz Et</button>`
                }
              </div>
            </article>
          `;
        })
        .join('')}
    </div>
    ${loadMoreSourcesHtml}
  `;
}

// =========================================================
// SINGLE REPORT DELETE & BULK CLEANUP PREVIEW MODAL
// =========================================================
function openSingleDeleteConfirm(videoId) {
  if (!videoId) return;
  state.pendingDeleteVideoId = videoId;
  const entry = state.entries.find((e) => e.videoId === videoId);
  const title = entry?.displayTitle || videoId;
  const msgEl = document.getElementById('confirm-delete-message');
  if (msgEl) {
    msgEl.innerHTML = `<strong>${escapeHtml(title)}</strong> (<code class="mono-tag">${escapeHtml(videoId)}</code>) raporunu kalıcı olarak silmek istediğine emin misin?`;
  }
  const btn = document.getElementById('confirm-delete-submit');
  if (btn) {
    btn.disabled = false;
    btn.textContent = 'Kalıcı Olarak Sil';
  }
  document.getElementById('confirm-delete-dialog')?.showModal();
}

async function executeSingleReportDelete() {
  const videoId = state.pendingDeleteVideoId;
  if (!videoId) return;
  const btn = document.getElementById('confirm-delete-submit');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Siliniyor...';
  }

  try {
    const res = await fetch(`/api/reports/${encodeURIComponent(videoId)}`, {
      method: 'DELETE',
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Rapor silinemedi.');
    }
    state.detailCache.delete(videoId);
    state.pendingDeleteVideoId = null;
    document.getElementById('confirm-delete-dialog')?.close();
    await loadOverview(true);
    returnFromReport({ fromPopstate: false });
    showToast(`Rapor kalıcı silindi (${data.freedLabel || 'alan kazanıldı'}).`);
  } catch (err) {
    showToast(`Silme hatası: ${err.message}`);
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Kalıcı Olarak Sil';
    }
  }
}

function getEntriesForCleanupRule(rule) {
  const nowMs = Date.now();
  const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

  return state.entries.filter((e) => {
    if (!e.hasReport) return false;
    const items = Array.isArray(e.items) ? e.items : [];
    const useful = e.usefulnessScore != null && Number.isFinite(Number(e.usefulnessScore)) ? Number(e.usefulnessScore) : null;
    const cred = e.credibilityScore != null && Number.isFinite(Number(e.credibilityScore)) ? Number(e.credibilityScore) : null;

    if (rule === 'low_usefulness') {
      return useful != null && useful <= 5;
    }
    if (rule === 'rejected') {
      return items.some((it) => getEffectiveStatus(it.canonicalId, it.alreadyInstalled).status === 'rejected');
    }
    if (rule === 'info_only') {
      return items.length > 0 && items.every((it) => it.actionType === 'info_only');
    }
    if (rule === 'old_low') {
      const ts = new Date(e.analyzedAt || e.updatedAt || 0).getTime();
      const isOld = Number.isFinite(ts) && ts > 0 && nowMs - ts >= THIRTY_DAYS_MS;
      const isLow = (useful != null && useful <= 5) || (cred != null && cred <= 4);
      return isOld && isLow;
    }
    return false;
  });
}

function updateBulkCleanupFooter() {
  const count = state.cleanupSelectedIds.size;
  const summaryEl = document.getElementById('cleanup-selected-summary');
  const triggerBtn = document.getElementById('bulk-cleanup-trigger-btn');
  const primaryFooter = document.getElementById('cleanup-footer-primary');
  const confirmFooter = document.getElementById('cleanup-footer-confirm');

  if (summaryEl) summaryEl.textContent = `${count} rapor seçili (kişisel notların korunur)`;
  if (triggerBtn) {
    triggerBtn.disabled = count === 0;
    triggerBtn.textContent = `Seçilen ${count} Raporu Kalıcı Sil`;
  }
  if (primaryFooter) primaryFooter.hidden = false;
  if (confirmFooter) confirmFooter.hidden = true;
}

function renderBulkCleanupPreview(selectAllMatched = false) {
  const matched = getEntriesForCleanupRule(state.cleanupRule);
  if (selectAllMatched) {
    state.cleanupSelectedIds = new Set(matched.map((e) => e.videoId));
  } else {
    const validSet = new Set(matched.map((e) => e.videoId));
    for (const id of Array.from(state.cleanupSelectedIds)) {
      if (!validSet.has(id)) state.cleanupSelectedIds.delete(id);
    }
  }

  document.querySelectorAll('[data-cleanup-rule]').forEach((b) => {
    b.classList.toggle('is-active', b.dataset.cleanupRule === state.cleanupRule);
  });

  const matchEl = document.getElementById('cleanup-match-summary');
  const listEl = document.getElementById('cleanup-preview-list');
  const errEl = document.getElementById('bulk-cleanup-error');
  if (errEl) {
    errEl.hidden = true;
    errEl.textContent = '';
  }
  if (matchEl) matchEl.textContent = `${matched.length} rapor eşleşti`;

  if (listEl) {
    if (matched.length === 0) {
      listEl.innerHTML = `<div class="empty-compact" style="border:none;">Bu kurala uyan rapor bulunamadı.</div>`;
    } else {
      listEl.innerHTML = matched
        .map((e) => {
          const checked = state.cleanupSelectedIds.has(e.videoId);
          return `
            <label class="cleanup-row" data-cleanup-row="${escapeHtml(e.videoId)}">
              <input type="checkbox" data-cleanup-check="${escapeHtml(e.videoId)}" ${checked ? 'checked' : ''} />
              <div class="cleanup-row-main">
                <div class="cleanup-row-title">${escapeHtml(e.displayTitle)}</div>
                <div class="cleanup-row-meta">
                  <span class="badge badge-source">${escapeHtml(sourceTypeLabel(e.sourceType))}</span>
                  <span class="badge ${scoreBadgeClass(e.credibilityScore)}">Gerçeklik ${e.credibilityScore ?? '—'}/10</span>
                  <span class="badge ${e.usefulnessScore != null ? scoreBadgeClass(e.usefulnessScore) : 'badge-neutral'}">Fayda ${e.usefulnessScore != null ? `${e.usefulnessScore}/10` : '—'}</span>
                  <span>${escapeHtml(formatDate(e.analyzedAt || e.updatedAt))}</span>
                  <span class="mono-tag">${escapeHtml(e.videoId)}</span>
                </div>
              </div>
            </label>
          `;
        })
        .join('');
    }
  }

  updateBulkCleanupFooter();
}

function openBulkCleanupDialog() {
  state.cleanupRule = 'low_usefulness';
  renderBulkCleanupPreview(true);
  document.getElementById('bulk-cleanup-dialog')?.showModal();
}

async function executeBulkCleanupDelete() {
  const reportIds = Array.from(state.cleanupSelectedIds);
  if (reportIds.length === 0) return;

  const execBtn = document.getElementById('bulk-cleanup-execute-btn');
  const errEl = document.getElementById('bulk-cleanup-error');
  if (errEl) errEl.hidden = true;
  if (execBtn) {
    execBtn.disabled = true;
    execBtn.textContent = 'Siliniyor...';
  }

  try {
    const res = await fetch('/api/reports/bulk-delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reportIds }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Toplu silme tamamlanamadı.');
    }

    for (const id of data.deletedIds || []) {
      state.detailCache.delete(id);
    }
    state.cleanupSelectedIds.clear();
    document.getElementById('bulk-cleanup-dialog')?.close();
    await loadOverview(true);
    showToast(`${data.deletedCount} rapor kalıcı silindi (${data.freedLabel || '0 KB'} kazanıldı).`);
  } catch (err) {
    if (errEl) {
      errEl.textContent = err.message;
      errEl.hidden = false;
    } else {
      showToast(`Hata: ${err.message}`);
    }
  } finally {
    if (execBtn) {
      execBtn.disabled = false;
      execBtn.textContent = 'Evet, Kalıcı Sil';
    }
  }
}

function renderChannelsPane() {
  const wrap = document.getElementById('channels-results');
  if (state.channels.length === 0) {
    wrap.innerHTML = `<div class="empty-state"><h2>Henüz kanal/site verisi yok</h2><p>Raporlar biriktikçe kanal ve sitelerin ortalama Gerçeklik ve Fayda skorları burada listelenir.</p></div>`;
    return;
  }

  wrap.innerHTML = `
    <div class="data-table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>Kanal / Site</th>
            <th>Platform</th>
            <th>İncelenen İçerik</th>
            <th>Ort. Gerçeklik</th>
            <th>Ort. Fayda</th>
            <th>Aksiyon</th>
          </tr>
        </thead>
        <tbody>
          ${state.channels
            .map(
              (ch) => `
              <tr>
                <td><strong>${escapeHtml((ch.sourceType === 'video' || ch.sourceType === 'carousel') && !ch.channel.startsWith('@') ? `@${ch.channel}` : ch.channel)}</strong></td>
                <td><span class="mono-tag">${escapeHtml(ch.platform)}</span></td>
                <td><span class="mono-tag">${ch.count} rapor</span></td>
                <td><span class="badge ${scoreBadgeClass(ch.avgCredibility)}">${ch.avgCredibility} / 10</span></td>
                <td><span class="badge ${ch.avgUsefulness != null ? scoreBadgeClass(ch.avgUsefulness) : 'badge-neutral'}">${ch.avgUsefulness != null ? `${ch.avgUsefulness} / 10` : '—'}</span></td>
                <td>
                  <button type="button" class="btn btn-secondary btn-sm" data-filter-channel="${escapeHtml(ch.channel)}">Raporları Gör</button>
                </td>
              </tr>
            `
            )
            .join('')}
        </tbody>
      </table>
    </div>
  `;
}

// =========================================================
// INLINE VIEW: RAPOR GÖRÜNÜMÜ (Strict Actionable Rules)
// =========================================================
async function loadAndRenderReport(videoId, forceReload = false, { autoMarkRead = true } = {}) {
  const canvas = document.getElementById('report-canvas');
  document.getElementById('report-id-pill').textContent = videoId || '';
  if (!videoId) {
    setView('archive');
    return;
  }

  if (!forceReload && state.detailCache.has(videoId)) {
    const cachedDetail = state.detailCache.get(videoId);
    renderReportDossier(cachedDetail);
    if (autoMarkRead && cachedDetail?.report && !cachedDetail.isRead) {
      setReportReadState(videoId, true, { silent: true });
    }
    return;
  }

  canvas.innerHTML = `
    <div class="panel report-skeleton-panel" aria-busy="true" aria-label="Rapor yükleniyor">
      <div class="m-skeleton sk-title" style="width:55%;height:24px;"></div>
      <div class="m-skeleton sk-line" style="width:92%;height:14px;"></div>
      <div class="m-skeleton sk-line" style="width:76%;height:14px;"></div>
      <div class="m-skeleton sk-media" style="height:120px;margin-top:8px;"></div>
    </div>
  `;
  try {
    const res = await fetch(`/api/reports/${encodeURIComponent(videoId)}`);
    if (!res.ok) throw new Error('Rapor yüklenemedi.');
    const detail = await res.json();
    state.detailCache.set(videoId, detail);
    renderReportDossier(detail);
    if (autoMarkRead && detail?.report && !detail.isRead) {
      setReportReadState(videoId, true, { silent: true });
    }
  } catch (err) {
    canvas.innerHTML = `<div class="inline-alert">${escapeHtml(err.message)}</div>`;
  }
}

function renderDomainDetails(details) {
  if (!details || typeof details !== 'object' || Object.keys(details).length === 0) return '';
  const fieldLabels = {
    license: 'Lisans',
    pricingModel: 'Ücret / Model',
    githubStars: 'GitHub Yıldız',
    lastCommit: 'Son Güncelleme',
    windowsSupport: 'Windows Uyumu',
    resourceFootprint: 'Sistem / Token Yükü',
    headlineMatch: 'Başlık Uyumu',
    primarySourceChain: 'Birincil Kaynak',
    crossCheckedSourcesCount: 'Doğrulanan Kaynak',
    contextDateIntegrity: 'Tarih / Bağlam',
    prOrEmotionalFraming: 'PR / Duygusal Dil',
    primarySourceFound: 'Birincil Kaynak',
    contextIntegrity: 'Bağlam Bütünlüğü',
    practicality: 'Uygulanabilirlik',
  };

  const chips = [];
  for (const [k, v] of Object.entries(details)) {
    if (v == null || v === '') continue;
    const label = fieldLabels[k] || k;
    const formatted = typeof v === 'boolean' ? (v ? 'Evet' : 'Hayır') : Array.isArray(v) ? v.join(', ') : String(v);
    chips.push(`<span class="domain-chip"><span>${escapeHtml(label)}:</span> <strong>${escapeHtml(formatted)}</strong></span>`);
  }
  return chips.length > 0 ? `<div class="domain-strip">${chips.join('')}</div>` : '';
}

function renderSetupConflict(category, conflict) {
  if (category !== 'tech_ai' || !conflict) return '';
  const isConflict = Boolean(conflict.hasConflict);
  const existing = Array.isArray(conflict.existingComponents) && conflict.existingComponents.length > 0
    ? ` (${conflict.existingComponents.join(', ')})`
    : '';
  return `
    <div class="conflict-box ${isConflict ? 'is-conflict' : 'is-clean'}">
      <strong>${isConflict ? 'Mevcut Kurulumunla Çakışma Kontrolü' : 'Kurulum Çakışması Yok'}${escapeHtml(existing)}:</strong>
      ${escapeHtml(conflict.summary || '')}
      ${conflict.recommendation ? ` — <strong>Öneri:</strong> ${escapeHtml(conflict.recommendation)}` : ''}
    </div>
  `;
}

function renderVisualAndTextSection(videoId, sourceType, meta, transcript, content, visualFindings = []) {
  const frames = meta?.keyframes?.frames || [];
  const hasSheet = Boolean(meta?.keyframes?.contactSheet);
  const sheetUrl = hasSheet ? `/api/media/${encodeURIComponent(videoId)}/${meta.keyframes.contactSheet}` : null;
  const isVideo = sourceType === 'video';
  const isCarousel = sourceType === 'carousel';

  const findingsHtml =
    Array.isArray(visualFindings) && visualFindings.length > 0
      ? `
        <div class="panel" style="margin-bottom:16px;">
          <h3 class="panel-title">Ekranda Yakalanan Önemli Detaylar</h3>
          <ul class="steps-list">
            ${visualFindings
              .map(
                (vf) =>
                  `<li><span class="mono-tag">${escapeHtml(vf.timestamp || '')}</span> ${escapeHtml(vf.note || '')}</li>`
              )
              .join('')}
          </ul>
        </div>
      `
      : '';

  const showContactSheet = sheetUrl && (isVideo || isCarousel || frames.length <= 1);
  const sheetHtml = showContactSheet
    ? `
      <button type="button" class="contact-sheet-btn" data-open-lightbox="sheet">
        <img src="${sheetUrl}" alt="${isCarousel ? 'Slayt özet ızgarası' : isVideo ? 'Kilit kare özet tablosu' : 'Kapak görseli'}" loading="lazy" />
      </button>
    `
    : '';

  const framesHtml =
    frames.length > 0 && (isVideo || isCarousel || frames.length > 1)
      ? `
        <div class="frames-grid">
          ${frames
            .map((f, idx) => {
              const url = `/api/media/${encodeURIComponent(videoId)}/${f.file}`;
              return `
                <button type="button" class="frame-btn" data-open-lightbox="${idx}">
                  <img src="${url}" alt="Kare ${f.index} (${f.timestampLabel})" loading="lazy" />
                  <div class="frame-caption">
                    <span>#${String(f.index).padStart(2, '0')}</span>
                    <span>${escapeHtml(f.timestampLabel)}</span>
                  </div>
                </button>
              `;
            })
            .join('')}
        </div>
      `
      : '';

  const visualBlock =
    findingsHtml || sheetHtml || framesHtml
      ? `
        <div class="section-block">
          <div class="section-heading">
            <h2>${isVideo ? 'Kilit Kareler & Görsel Kanıtlar' : isCarousel ? 'Slayt Görselleri & Özet Izgara' : 'Kapak Görseli'}</h2>
            <span class="mono-tag">${frames.length} ${isCarousel ? 'slayt' : 'görsel'}</span>
          </div>
          ${findingsHtml}
          ${sheetHtml}
          ${framesHtml}
        </div>
      `
      : '';

  const textBlocks = [];
  if (isCarousel) {
    if (content) {
      textBlocks.push(`
        <div class="section-block">
          <div class="section-heading">
            <h2>Gönderi Açıklaması</h2>
            <span class="mono-tag">${escapeHtml(meta?.carousel?.extractor || 'carousel')} · ${content.length} karakter</span>
          </div>
          <div class="transcript-box" tabindex="0" role="region" aria-label="İçerik transkripti">${escapeHtml(content)}</div>
        </div>
      `);
    }
    if (transcript) {
      textBlocks.push(`
        <div class="section-block">
          <div class="section-heading">
            <h2>Video Slayt Transkripti</h2>
            <span class="mono-tag">${escapeHtml(meta?.transcription?.engine || '—')} · ${transcript.length} karakter</span>
          </div>
          <div class="transcript-box" tabindex="0" role="region" aria-label="İçerik transkripti">${escapeHtml(transcript)}</div>
        </div>
      `);
    }
  } else {
    const bodyText = isVideo ? transcript : content || transcript;
    if (bodyText) {
      textBlocks.push(`
        <div class="section-block">
          <div class="section-heading">
            <h2>${isVideo ? 'Konuşma Metni / Transkript' : 'Çıkarılan Makale Metni'}</h2>
            <span class="mono-tag">${escapeHtml(meta?.transcription?.engine || '—')} · ${bodyText.length} karakter</span>
          </div>
          <div class="transcript-box" tabindex="0" role="region" aria-label="İçerik transkripti">${escapeHtml(bodyText)}</div>
        </div>
      `);
    }
  }

  return `${visualBlock}${textBlocks.join('')}`;
}

function renderReportDossier(detail) {
  const canvas = document.getElementById('report-canvas');
  const { videoId, sourceType = 'video', report, meta, transcript, content } = detail;

  // Prepare lightbox dataset
  const lightboxItems = [];
  if (meta?.keyframes?.contactSheet) {
    lightboxItems.push({
      key: 'sheet',
      src: `/api/media/${encodeURIComponent(videoId)}/${meta.keyframes.contactSheet}`,
      caption:
        sourceType === 'video'
          ? `${videoId} — Kilit Kare Özet Tablosu`
          : sourceType === 'carousel'
            ? `${videoId} — Slayt Özet Izgarası`
            : `${videoId} — Kapak Görseli`,
    });
  }
  for (const f of meta?.keyframes?.frames || []) {
    lightboxItems.push({
      key: String(f.index - 1),
      src: `/api/media/${encodeURIComponent(videoId)}/${f.file}`,
      caption: `#${String(f.index).padStart(2, '0')} · ${f.timestampLabel}`,
    });
  }
  state.lightbox.items = lightboxItems;

  if (!report) {
    const extUrl = safeExternalUrl(meta?.originalUrl);
    canvas.innerHTML = `
      <div class="panel section-block">
        <div class="dossier-meta-line">
          <span class="badge badge-source">${escapeHtml(sourceTypeLabel(sourceType))}</span>
          <span class="badge badge-warn">Doğrulama Bekliyor</span>
        </div>
        <h2 class="dossier-title">${escapeHtml(meta?.title || videoId)}</h2>
        <div class="cmd-actions" style="margin:14px 0;">
          <button type="button" class="btn btn-primary" data-run-agy="${escapeHtml(videoId)}">Canlı Doğrulamayı Başlat</button>
          ${extUrl ? `<a class="btn btn-ghost" href="${escapeHtml(extUrl)}" target="_blank" rel="noopener noreferrer">Orijinal Kaynak</a>` : ''}
        </div>
      </div>
      ${renderVisualAndTextSection(videoId, sourceType, meta, transcript, content, [])}
    `;
    return;
  }

  const credScore = Number(report.credibilityScore) || 0;
  const hasUseful = report.usefulnessScore != null && Number.isFinite(Number(report.usefulnessScore));
  const usefulScore = hasUseful ? Number(report.usefulnessScore) : null;
  const usefulLabel = report.usefulnessLabel || (hasUseful ? '' : 'Hesaplanmadı');
  const usefulReason = report.usefulnessReason || '';
  const displayTitle = report.displayTitle || report.video?.title || meta?.title || videoId;
  const channelTag = formatChannelTag(report.video?.channel || report.video?.siteName || meta?.channel, report.video?.platform || meta?.platform, sourceType);
  const extUrl = safeExternalUrl(report.video?.originalUrl || meta?.originalUrl);
  const claims = Array.isArray(report.claims) ? report.claims : [];
  const items = Array.isArray(report.items) ? report.items : [];
  const sponsorLevel = report.sponsorRisk?.level || 'Yok';
  const prevReviewed = Array.isArray(report.previouslyReviewed) ? report.previouslyReviewed : [];

  const prevBannerHtml =
    prevReviewed.length > 0
      ? `
        <div class="prev-reviewed-banner">
          <span><strong>Daha önce incelendi:</strong> ${escapeHtml(prevReviewed.map((p) => p.note || p.canonicalId).join(' · '))}</span>
          <div class="cmd-actions">
            ${prevReviewed
              .map(
                (p) =>
                  `<button type="button" class="btn btn-secondary btn-sm" data-open-report="${escapeHtml(p.videoId)}">Önceki Raporu Aç (${escapeHtml(p.videoId)})</button>`
              )
              .join('')}
          </div>
        </div>
      `
      : '';

  const itemsHtml =
    items.length > 0
      ? items
          .map((it) => {
            const isInstallable = it.actionType === 'installable_tool' && !it.alreadyInstalled && it.verdict !== 'RİSKLİ';
            const pros = (it.pros || []).map((p) => `<li>${escapeHtml(p)}</li>`).join('') || '<li>Belirtilmedi</li>';
            const cons = (it.cons || []).map((c) => `<li>${escapeHtml(c)}</li>`).join('') || '<li>Belirtilmedi</li>';
            const uses = (it.useCases || []).map((u) => `<li>${escapeHtml(u)}</li>`).join('');
            const steps = (it.steps || []).map((s) => `<li>${escapeHtml(stripStepPrefix(s))}</li>`).join('');

            const agyPrompt = isInstallable && it.agentActionPrompt ? String(it.agentActionPrompt).trim() : '';
            const agyActionHtml = agyPrompt
              ? `
                <div class="agy-action-bar" data-testid="agy-action-bar">
                  <div class="agy-action-copy">
                    <div class="kicker-label">Antigravity'ye Kurdur / Uygula</div>
                    <div class="agy-prompt-text">${escapeHtml(agyPrompt)}</div>
                  </div>
                  <button type="button" class="btn btn-primary" data-copy-agy="${escapeHtml(agyPrompt)}">AGY Görevini Kopyala</button>
                </div>
              `
              : '';

            // Show commands cleanly: install commands for installable tools, or concise reference commands for project_practice
            const cmds = (it.commands || [])
              .filter(Boolean)
              .map(
                (command) => `
                  <div class="cmd-snippet">
                    <code>${escapeHtml(command)}</code>
                    <button type="button" class="btn btn-ghost btn-sm" data-copy-cmd="${escapeHtml(command)}">Kopyala</button>
                  </div>
                `
              )
              .join('');

            const cmdsTitle = isInstallable ? 'Kurulum Komutları' : 'Örnek / Referans Komutlar';

            const officialLinks = (it.links || [])
              .map((l) => {
                const safe = safeExternalUrl(l.url);
                if (!safe) return '';
                return `<a class="source-pill" href="${escapeHtml(safe)}" target="_blank" rel="noopener noreferrer">${escapeHtml(l.label || 'Kaynak')}</a>`;
              })
              .filter(Boolean)
              .join('');

            const decisionHeading =
              it.actionType === 'installable_tool'
                ? 'Kurmalı mısın?'
                : it.actionType === 'project_practice'
                  ? 'Nasıl Değerlendirmelisin?'
                  : 'Özet Karar';

            const decisionText =
              it.shouldInstallNote ||
              (it.alreadyInstalled
                ? 'Bilgisayarında zaten kurulu veya aktif karşılığı mevcut; ekstra kurulum gerekmez.'
                : it.setupConflict?.recommendation || it.summary || '');

            return `
              <article class="item-card" data-action-type="${escapeHtml(it.actionType)}" data-already-installed="${String(Boolean(it.alreadyInstalled))}" data-canonical-id="${escapeHtml(it.canonicalId || '')}">
                <div class="item-head">
                  <div class="item-title-row">
                    <h3>${escapeHtml(it.name)}</h3>
                    <span class="badge ${statusBadgeClass(it.actionType)}">${escapeHtml(actionTypeLabel(it.actionType))}</span>
                    ${it.alreadyInstalled ? `<span class="badge badge-warn">Sende Zaten Var</span>` : ''}
                    <span class="badge ${statusBadgeClass(it.verdict)}">${escapeHtml(it.verdict || '—')}</span>
                    <span class="mono-tag">${escapeHtml(it.canonicalId || '')}</span>
                  </div>
                  ${officialLinks ? `<div class="cmd-actions">${officialLinks}</div>` : ''}
                </div>

                <div class="item-decision-grid">
                  <div class="decision-box">
                    <div class="kicker-label">Ne İşe Yarar?</div>
                    <p>${escapeHtml(it.summary || '')}</p>
                  </div>
                  <div class="decision-box is-verdict-box">
                    <div class="kicker-label">${decisionHeading}</div>
                    <p>${escapeHtml(decisionText)}</p>
                  </div>
                </div>

                ${renderDomainDetails(it.domainDetails)}
                ${renderSetupConflict(report.category, it.setupConflict)}

                <div class="pros-cons-grid">
                  <div class="list-col is-pros">
                    <h4>Faydaları</h4>
                    <ul>${pros}</ul>
                  </div>
                  <div class="list-col is-cons">
                    <h4>Zararları / Riskleri</h4>
                    <ul>${cons}</ul>
                  </div>
                </div>

                ${uses ? `<div class="list-col"><h4>Gerçek Proje &amp; Günlük Kullanım Örnekleri</h4><ul>${uses}</ul></div>` : ''}
                ${steps ? `<div class="list-col"><h4>Ne Yapmalısın?</h4><ol class="steps-list">${steps}</ol></div>` : ''}
                ${agyActionHtml}
                ${cmds ? `<div><div class="sub-title">${cmdsTitle}</div><div class="cmd-list">${cmds}</div></div>` : ''}
                ${renderPersonalStatusStrip(it.canonicalId, {
                  alreadyInstalled: it.alreadyInstalled,
                  agentNote: it.agentNote,
                  fallbackNote: it.shouldInstallNote,
                })}
              </article>
            `;
          })
          .join('')
      : `<div class="empty-compact">Bu içerikten ayrıştırılmış özel öğe bulunmuyor.</div>`;

  const claimsRows =
    claims.length > 0
      ? claims
          .map((c) => {
            const pills = (c.sources || [])
              .map((s) => {
                const safe = safeExternalUrl(s.url);
                if (!safe) return '';
                return `<a class="source-pill" href="${escapeHtml(safe)}" target="_blank" rel="noopener noreferrer">${escapeHtml(s.title || safe)}</a>`;
              })
              .filter(Boolean)
              .join('');

            return `
              <tr>
                <td><span class="mono-tag">${escapeHtml(c.timestamp || '—')}</span></td>
                <td><div class="claim-text">${escapeHtml(c.claim)}</div></td>
                <td><span class="badge ${statusBadgeClass(c.status)}">${escapeHtml(c.status)}</span></td>
                <td>
                  <div class="claim-evidence">${escapeHtml(c.evidence || '')}</div>
                  ${pills ? `<div class="source-pills">${pills}</div>` : ''}
                </td>
              </tr>
            `;
          })
          .join('')
      : `<tr><td colspan="4" style="text-align:center;color:var(--text-muted);">Kayıtlı iddia bulunmuyor.</td></tr>`;

  canvas.innerHTML = `
    <div class="decision-banner">
      <div class="panel dossier-main">
        <div>
          <div class="dossier-meta-line">
            <span class="mono-tag analysis-stamp tabular-nums" data-testid="report-analysis-stamp">${escapeHtml(formatAnalysisStamp(report.analysisNumber, report.analyzedAt || report.createdAt))}</span>
            <span class="badge badge-source">${escapeHtml(sourceTypeLabel(sourceType))}</span>
            <span class="badge badge-cat">${escapeHtml(categoryLabel(report.category))}</span>
            <span class="mono-tag">${escapeHtml(channelTag)}${(report.video?.durationSec ?? meta?.durationSec) ? ` · ${formatDuration(report.video?.durationSec ?? meta?.durationSec)}` : ''}</span>
          </div>
          <h2 class="dossier-title">${escapeHtml(displayTitle)}</h2>

          <div class="summary-callout">
            <div class="kicker-label">Bu İçerik Ne Diyor?</div>
            <p class="dossier-summary">${escapeHtml(report.executiveSummary || '')}</p>
          </div>
        </div>

        ${prevBannerHtml}

        <div class="stack-md" style="gap:10px;">
          <div class="cmd-actions" style="align-items:center;">
            ${extUrl ? `<a class="btn btn-secondary btn-sm" href="${escapeHtml(extUrl)}" target="_blank" rel="noopener noreferrer">Orijinal Kaynağı Aç</a>` : ''}
            <button type="button" class="btn btn-ghost btn-sm" data-run-agy="${escapeHtml(videoId)}">Yeniden Analiz Et</button>
            ${
              isReadTrackingEnabled()
                ? `<button
              type="button"
              class="btn btn-ghost btn-sm"
              data-toggle-report-read="${escapeHtml(videoId)}"
              data-next-read="${detail.isRead || report.readAt ? 'false' : 'true'}"
              aria-pressed="${String(Boolean(detail.isRead || report.readAt))}"
            >${detail.isRead || report.readAt ? 'Okunmadı yap' : 'Okundu işaretle'}</button>`
                : ''
            }
          </div>
          <div class="dossier-footnotes">
            <span>Analiz: ${formatDate(report.analyzedAt)}</span>
            <span>Motor: ${escapeHtml(report.video?.transcriptionEngine || meta?.transcription?.engine || '—')}</span>
            <span>Rubrik: ${escapeHtml((report.rubricsUsed || [report.category]).join(', '))}</span>
          </div>
        </div>
      </div>

      <aside class="dual-score-panel" aria-label="Çift skor özeti">
        <div class="dual-rings-grid">
          <div class="ring-card" data-testid="credibility-score-card">
            <div class="score-kicker">Gerçeklik</div>
            ${renderScoreRing(credScore, true)}
            <span class="badge ${scoreBadgeClass(credScore)}">${credScore >= 8 ? 'Yüksek Güven' : credScore >= 5 ? 'Kısmen Güvenilir' : 'Düşük Güven'}</span>
          </div>

          <div class="ring-card is-personal" data-testid="usefulness-score-card">
            <div class="score-kicker">Senin İçin Faydalı</div>
            ${renderScoreRing(usefulScore, hasUseful)}
            <span class="badge ${statusBadgeClass(usefulLabel)}">${escapeHtml(usefulLabel || '—')}</span>
          </div>
        </div>

        <div class="personal-verdict-box" data-testid="usefulness-reason">
          <div class="kicker-label">Senin İçin Ne İfade Ediyor?</div>
          <div>${escapeHtml(usefulReason)}</div>
        </div>

        <div class="risk-strip">
          <span class="risk-inline">Abartı: <span class="badge ${statusBadgeClass(report.hypeLevel)}">${escapeHtml(report.hypeLevel || '—')}</span></span>
          <span class="risk-inline">Sponsor / PR: <span class="badge ${statusBadgeClass(sponsorLevel)}">${escapeHtml(sponsorLevel)}</span></span>
        </div>
      </aside>
    </div>

    <div class="section-block">
      <div class="section-heading">
        <h2>Öne Çıkan Araçlar, Pratikler &amp; Değerlendirme</h2>
        <span class="mono-tag">${items.length} öğe</span>
      </div>
      <div class="items-stack">${itemsHtml}</div>
    </div>

    <div class="section-block">
      <div class="section-heading">
        <h2>İddia Doğrulama Tablosu</h2>
        <span class="mono-tag">${claims.length} iddia</span>
      </div>
      <div class="data-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Konum</th>
              <th>İddia</th>
              <th>Durum</th>
              <th>Doğrulama &amp; Kaynaklar</th>
            </tr>
          </thead>
          <tbody>${claimsRows}</tbody>
        </table>
      </div>
    </div>

    ${renderVisualAndTextSection(videoId, sourceType, meta, transcript, content, report.visualFindings)}
  `;
}

// =========================================================
// PROFILE MODAL (videoradar.profile.md)
// =========================================================
async function loadProfile(showNotice = false) {
  const editor = document.getElementById('profile-editor');
  const meta = document.getElementById('profile-meta-info');
  try {
    const res = await fetch('/api/profile');
    if (!res.ok) throw new Error('Profil okunamadı.');
    const data = await res.json();
    editor.value = data.content || '';
    state.profileLoaded = true;
    meta.textContent = `${editor.value.length} karakter · ${formatDate(data.updatedAt)}`;
    if (showNotice) showToast('Profil yeniden yüklendi.');
  } catch (err) {
    meta.textContent = err.message;
  }
}

async function saveProfile() {
  const editor = document.getElementById('profile-editor');
  const btn = document.getElementById('profile-save-btn');
  const meta = document.getElementById('profile-meta-info');
  btn.disabled = true;
  try {
    const res = await fetch('/api/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: editor.value }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Profil kaydedilemedi.');
    meta.textContent = `${data.charCount} karakter · ${formatDate(data.updatedAt)}`;
    showToast('videoradar.profile.md kaydedildi.');
    document.getElementById('profile-dialog').close();
  } catch (err) {
    showToast(`Hata: ${err.message}`);
  } finally {
    btn.disabled = false;
  }
}

// =========================================================
// SETTINGS MODAL TABS, INTEGRATIONS, PROFILE SCAN & MAINTENANCE
// =========================================================
function setSettingsTab(tabName) {
  const allowed = ['profile', 'integrations', 'maintenance'];
  state.settingsTab = allowed.includes(tabName) ? tabName : 'profile';
  document.querySelectorAll('[data-settings-tab]').forEach((btn) => {
    const active = btn.dataset.settingsTab === state.settingsTab;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  const profPane = document.getElementById('settings-pane-profile');
  const intPane = document.getElementById('settings-pane-integrations');
  const maintPane = document.getElementById('settings-pane-maintenance');
  if (profPane) profPane.hidden = state.settingsTab !== 'profile';
  if (intPane) intPane.hidden = state.settingsTab !== 'integrations';
  if (maintPane) maintPane.hidden = state.settingsTab !== 'maintenance';
  if (state.settingsTab === 'integrations') {
    loadIntegrations();
  } else if (state.settingsTab === 'maintenance') {
    loadSystemHealth(false);
  }
}

function renderProfileScanPanel(data) {
  const panel = document.getElementById('profile-scan-panel');
  if (!panel) return;
  state.lastProfileScan = data || null;

  const detectedNew = Array.isArray(data?.detectedNew) ? data.detectedNew : [];
  const possiblyMissing = Array.isArray(data?.possiblyMissing) ? data.possiblyMissing : [];

  if (detectedNew.length === 0 && possiblyMissing.length === 0) {
    panel.innerHTML = `
      <div class="profile-scan-head">
        <strong>Ortam Taraması Tamamlandı</strong>
        <button type="button" class="btn btn-ghost btn-sm" id="profile-scan-dismiss-btn">Kapat</button>
      </div>
      <span class="hint-text">Profilin mevcut MCP sunucuları, beceriler, eklentiler ve temel CLI araçlarıyla güncel görünüyor.</span>
    `;
    panel.hidden = false;
    return;
  }

  const newChipsHtml = detectedNew
    .map(
      (item) =>
        `<span class="scan-chip" title="${escapeHtml(item.detail || '')}">
          <span>${escapeHtml(item.name)}</span>
          <span class="scan-chip-cat">${escapeHtml(item.categoryLabel || item.category)}</span>
        </span>`
    )
    .join('');

  const missingHtml =
    possiblyMissing.length > 0
      ? `
        <div>
          <span class="hint-text">Profilde yazılı olup şu an görünmeyenler (otomatik silinmez):</span>
          <div class="scan-chip-list" style="margin-top:6px;">
            ${possiblyMissing
              .map(
                (item) =>
                  `<span class="scan-chip scan-chip-missing" title="${escapeHtml(item.reason || '')}">
                    <span>${escapeHtml(item.name)}</span>
                    <span class="scan-chip-cat">${escapeHtml(item.categoryLabel || item.category)}</span>
                  </span>`
              )
              .join('')}
          </div>
        </div>
      `
      : '';

  panel.innerHTML = `
    <div class="profile-scan-head">
      <strong>Ortam Taraması: ${detectedNew.length} yeni öğe${possiblyMissing.length ? ` · ${possiblyMissing.length} görünmeyen` : ''}</strong>
      <button type="button" class="btn btn-ghost btn-sm" id="profile-scan-dismiss-btn">Kapat</button>
    </div>
    ${
      detectedNew.length > 0
        ? `<div>
            <span class="hint-text">Profilde henüz geçmeyen kurulu araç/eklentiler:</span>
            <div class="scan-chip-list" style="margin-top:6px;">${newChipsHtml}</div>
          </div>`
        : ''
    }
    ${missingHtml}
    ${
      detectedNew.length > 0
        ? `<div class="profile-scan-actions">
            <span class="hint-text">Dosya otomatik ezilmez; ekledikten sonra "Profili Kaydet" ile onaylarsın.</span>
            <button type="button" class="btn btn-primary btn-sm" id="profile-apply-scan-btn">Eksikleri Profile Ekle (${detectedNew.length})</button>
          </div>`
        : ''
    }
  `;
  panel.hidden = false;
}

async function scanProfileEnvironment() {
  const btn = document.getElementById('profile-scan-btn');
  const editor = document.getElementById('profile-editor');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Taranıyor...';
  }
  try {
    const res = await fetch('/api/profile/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: editor ? editor.value : '' }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Ortam taranamadı.');
    renderProfileScanPanel(data);
  } catch (err) {
    showToast(`Ortam tarama hatası: ${err.message}`);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Ortamı Tara';
    }
  }
}

function applyScannedItemsToProfileEditor() {
  const editor = document.getElementById('profile-editor');
  const detectedNew = Array.isArray(state.lastProfileScan?.detectedNew) ? state.lastProfileScan.detectedNew : [];
  if (!editor || detectedNew.length === 0) return;

  const byCat = { mcp: [], skill: [], plugin: [], cli: [] };
  for (const item of detectedNew) {
    if (byCat[item.category]) byCat[item.category].push(item.name);
  }

  const lines = [];
  if (byCat.mcp.length > 0) {
    lines.push(`  - Ek tespit edilen MCP sunucuları: ${byCat.mcp.map((n) => `\`${n}\``).join(', ')}`);
  }
  if (byCat.cli.length > 0) {
    lines.push(`  - Ek tespit edilen CLI araçları: ${byCat.cli.map((n) => `\`${n}\``).join(', ')}`);
  }
  if (byCat.skill.length > 0) {
    lines.push(`  - Ek tespit edilen yerel beceriler (\`skills/\`): ${byCat.skill.map((n) => `\`${n}\``).join(', ')}`);
  }
  if (byCat.plugin.length > 0) {
    lines.push(`  - Ek tespit edilen eklentiler (\`plugins/\`): ${byCat.plugin.map((n) => `\`${n}\``).join(', ')}`);
  }
  if (lines.length === 0) return;

  const block = lines.join('\n');
  const current = editor.value || '';
  const sec2Idx = current.search(/\r?\n##\s+2\./);
  if (sec2Idx > 0) {
    const before = current.slice(0, sec2Idx).replace(/\s+$/, '');
    const after = current.slice(sec2Idx);
    editor.value = `${before}\n${block}\n${after}`;
  } else {
    const trimmed = current.replace(/\s+$/, '');
    editor.value = trimmed ? `${trimmed}\n\n${block}\n` : `${block}\n`;
  }

  const panel = document.getElementById('profile-scan-panel');
  if (panel) panel.hidden = true;
  state.lastProfileScan = null;
  editor.focus();
  showToast('Eksik öğeler editöre eklendi; inceleyip "Profili Kaydet" ile onaylayın.');
}

function renderSystemHealth(data) {
  if (!data) return;
  state.systemHealth = data;

  const ytEl = document.getElementById('health-ytdlp');
  const gdlEl = document.getElementById('health-gallerydl');
  const ffEl = document.getElementById('health-ffmpeg');
  const stEl = document.getElementById('health-storage');
  const stDetailEl = document.getElementById('health-storage-detail');
  const ckEl = document.getElementById('health-cookies');
  const ckWarnEl = document.getElementById('health-cookies-warn');
  const startupToggle = document.getElementById('maint-startup-toggle');
  const startupBadge = document.getElementById('maint-startup-badge');

  const tools = data.tools || {};
  if (ytEl) {
    ytEl.textContent = tools.ytDlp?.installed
      ? `${tools.ytDlp.version || 'Kurulu'}${tools.ytDlp.source ? ` · ${tools.ytDlp.source}` : ''}`
      : 'Kurulu değil';
    ytEl.title = tools.ytDlp?.path || '';
  }
  if (gdlEl) {
    if (tools.galleryDl?.installed) {
      const prefix = tools.galleryDl.label && tools.galleryDl.label !== 'gallery-dl' ? `${tools.galleryDl.label} ` : '';
      const ver = tools.galleryDl.version || 'Kurulu';
      const src = tools.galleryDl.source ? ` · ${tools.galleryDl.source}` : '';
      gdlEl.textContent = `${prefix}${ver}${src}`.trim();
    } else {
      gdlEl.textContent = 'Kurulu değil (Playwright yedeği aktif)';
    }
    gdlEl.title = tools.galleryDl?.path || '';
  }
  if (ffEl) {
    ffEl.textContent = tools.ffmpeg?.installed
      ? `${tools.ffmpeg.version || 'Kurulu'}${tools.ffmpeg.source ? ` · ${tools.ffmpeg.source}` : ''}`
      : 'Kurulu değil';
    ffEl.title = tools.ffmpeg?.path || '';
  }

  const storage = data.storage || {};
  if (stEl) {
    stEl.textContent = `${storage.reportCount ?? 0} rapor · Toplam ${storage.totalLabel || '0 B'}`;
  }
  if (stDetailEl) {
    stDetailEl.textContent = `Raporlar: ${storage.reportsLabel || '0 B'} · Gelen Kutusu: ${storage.inboxLabel || '0 B'} · Loglar: ${storage.logsLabel || '0 B'}`;
  }

  const ck = data.cookies || {};
  if (ckEl) {
    if (!ck.exists) {
      ckEl.textContent = 'Yüklü değil (isteğe bağlı)';
    } else {
      const ageLabel = ck.ageDays === 0 ? 'bugün güncellendi' : `${ck.ageDays} gün önce güncellendi`;
      ckEl.textContent = `Mevcut · ${ageLabel}`;
    }
  }
  if (ckWarnEl) {
    if (ck.staleWarning && ck.warningMessage) {
      ckWarnEl.textContent = ck.warningMessage;
      ckWarnEl.className = 'health-sub is-warn';
      ckWarnEl.hidden = false;
    } else {
      ckWarnEl.hidden = true;
      ckWarnEl.textContent = '';
    }
  }

  const startup = data.startup || {};
  const managedByTaskScheduler = Boolean(startup.taskScheduler?.enabled);
  const startupNote = document.getElementById('maint-startup-scheduler-note');
  if (startupToggle) {
    startupToggle.checked = Boolean(startup.enabled);
    startupToggle.disabled =
      managedByTaskScheduler || Boolean(startup.platform && startup.platform !== 'win32');
    startupToggle.title = managedByTaskScheduler
      ? 'VideoRadar görevi Windows Görev Zamanlayıcı üzerinden etkin; çift kayıt oluşmaması için bu kutu kilitlidir.'
      : '';
  }
  if (startupBadge) {
    if (managedByTaskScheduler) {
      startupBadge.className = 'badge badge-ok';
      startupBadge.textContent = 'Açık (Görev Zamanlayıcı)';
    } else if (startup.enabled) {
      startupBadge.className = 'badge badge-ok';
      startupBadge.textContent = 'Aktif';
    } else {
      startupBadge.className = 'badge badge-neutral';
      startupBadge.textContent = 'Kapalı';
    }
  }
  if (startupNote) {
    if (managedByTaskScheduler) {
      startupNote.textContent =
        'VideoRadar görevi Windows Görev Zamanlayıcı üzerinden etkin. Çift başlangıç kaydı oluşmaması için eski Kayıt Defteri kutusu kilitlendi; Görev Zamanlayıcı görevine bu ekrandan dokunulmaz.';
      startupNote.hidden = false;
    } else {
      startupNote.textContent = '';
      startupNote.hidden = true;
    }
  }
}

async function loadSystemHealth(showNotice = false) {
  const btn = document.getElementById('maint-refresh-btn');
  if (btn) btn.disabled = true;
  try {
    const res = await fetch('/api/system/health');
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Sistem sağlığı okunamadı.');
    renderSystemHealth(data);
    if (showNotice) showToast('Sistem sağlığı güncellendi.');
  } catch (err) {
    showToast(`Sağlık kontrolü hatası: ${err.message}`);
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function toggleWindowsStartup(enabled) {
  const toggle = document.getElementById('maint-startup-toggle');
  const badge = document.getElementById('maint-startup-badge');
  if (state.systemHealth?.startup?.taskScheduler?.enabled) {
    if (toggle) {
      toggle.checked = true;
      toggle.disabled = true;
    }
    showToast('Başlatma Görev Zamanlayıcı üzerinden yönetiliyor; eski Kayıt Defteri kutusu kilitlidir.');
    return;
  }
  let lockedByScheduler = false;
  if (toggle) toggle.disabled = true;
  try {
    const res = await fetch('/api/system/startup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: Boolean(enabled) }),
    });
    const data = await res.json();
    if (data?.taskScheduler?.enabled) {
      lockedByScheduler = true;
      if (state.systemHealth) {
        state.systemHealth = {
          ...state.systemHealth,
          startup: {
            ...(state.systemHealth.startup || {}),
            enabled: true,
            method: data.method || 'task-scheduler',
            taskScheduler: data.taskScheduler,
          },
        };
        renderSystemHealth(state.systemHealth);
      } else {
        if (toggle) {
          toggle.checked = true;
          toggle.disabled = true;
        }
        if (badge) {
          badge.className = 'badge badge-ok';
          badge.textContent = 'Açık (Görev Zamanlayıcı)';
        }
      }
      showToast(data.error || 'Başlatma Görev Zamanlayıcı üzerinden zaten etkin.');
      return;
    }
    if (!res.ok || !data.ok) throw new Error(data.error || 'Başlangıç kısayolu güncellenemedi.');
    if (toggle) toggle.checked = Boolean(data.enabled);
    if (badge) {
      badge.className = data.enabled ? 'badge badge-ok' : 'badge badge-neutral';
      badge.textContent = data.enabled ? 'Aktif' : 'Kapalı';
    }
    showToast(
      data.enabled
        ? 'Windows açılışında sessiz başlatma etkinleştirildi.'
        : 'Windows açılış kısayolu kaldırıldı.'
    );
  } catch (err) {
    if (toggle) toggle.checked = !enabled;
    showToast(`Hata: ${err.message}`);
  } finally {
    const stillLocked =
      lockedByScheduler ||
      Boolean(state.systemHealth?.startup?.taskScheduler?.enabled) ||
      Boolean(state.systemHealth?.startup?.platform && state.systemHealth.startup.platform !== 'win32');
    if (toggle) toggle.disabled = stillLocked;
  }
}

async function runYtDlpUpdate() {
  const btn = document.getElementById('maint-update-ytdlp-btn');
  const box = document.getElementById('maint-ytdlp-result');
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Güncelleniyor...';
  }
  if (box) {
    box.hidden = false;
    box.className = 'maint-feedback';
    box.textContent = 'yt-dlp -U çalıştırılıyor, lütfen bekleyin...';
  }
  try {
    const res = await fetch('/api/system/update-ytdlp', { method: 'POST' });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || data.message || 'Güncelleme başarısız.');
    if (box) {
      box.className = data.ok ? 'maint-feedback' : 'maint-feedback is-error';
      box.textContent = data.message || 'İşlem tamamlandı.';
      box.hidden = false;
    }
    if (data.version) {
      const ytEl = document.getElementById('health-ytdlp');
      if (ytEl) {
        ytEl.textContent = `${data.version}${data.source ? ` · ${data.source}` : ''}`;
        if (data.path) ytEl.title = data.path;
      }
    }
    showToast(data.message || 'yt-dlp kontrol edildi.');
  } catch (err) {
    if (box) {
      box.className = 'maint-feedback is-error';
      box.textContent = err.message;
      box.hidden = false;
    }
    showToast(`yt-dlp hatası: ${err.message}`);
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'yt-dlp Güncelle';
    }
  }
}

function syncCookieModeUi(mode) {
  state.selectedCookieMode = ['none', 'browser', 'file'].includes(mode) ? mode : 'none';
  document.querySelectorAll('[data-cookie-mode]').forEach((btn) => {
    const active = btn.dataset.cookieMode === state.selectedCookieMode;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-checked', String(active));
  });
  const browserPanel = document.getElementById('cookie-browser-panel');
  const filePanel = document.getElementById('cookie-file-panel');
  if (browserPanel) browserPanel.hidden = state.selectedCookieMode !== 'browser';
  if (filePanel) filePanel.hidden = state.selectedCookieMode !== 'file';
}

function renderIntegrationsUi(data) {
  if (!data) return;
  state.integrations = data;

  // 1. Telegram
  const tg = data.telegram || {};
  const tgStatus = tg.status || {};
  const badge = document.getElementById('tg-status-badge');
  if (badge) {
    if (!tg.enabled) {
      badge.className = 'badge badge-neutral';
      badge.textContent = tg.hasToken ? 'Ayarlı (Kapalı)' : 'Kapalı';
    } else if (tgStatus.connected) {
      badge.className = 'badge badge-ok';
      badge.textContent = tgStatus.botUsername ? `Bağlı (@${tgStatus.botUsername})` : 'Bağlı';
    } else if (tgStatus.lastError) {
      badge.className = 'badge badge-warn';
      badge.textContent = 'Yeniden bağlanıyor';
    } else {
      badge.className = 'badge badge-warn';
      badge.textContent = 'Ayarlı / Başlatılıyor';
    }
  }

  const tgEnabled = document.getElementById('tg-enabled');
  const tgTokenInput = document.getElementById('tg-bot-token');
  const tgTokenHint = document.getElementById('tg-token-hint');
  const tgClearBtn = document.getElementById('tg-clear-token-btn');
  const tgChatInput = document.getElementById('tg-allowed-chat-id');

  if (tgEnabled) tgEnabled.checked = Boolean(tg.enabled);
  if (tgTokenInput) {
    tgTokenInput.value = '';
    tgTokenInput.placeholder = tg.hasToken
      ? `Ayarlı (${tg.maskedToken}) — değiştirmek için yeni token girin`
      : 'BotFather token (örn. 123456789:AAH...)';
  }
  if (tgTokenHint) {
    tgTokenHint.textContent = tg.hasToken
      ? `Token kayıtlı: ${tg.maskedToken}`
      : 'Token henüz ayarlı değil.';
  }
  if (tgClearBtn) tgClearBtn.hidden = !tg.hasToken;
  if (tgChatInput) tgChatInput.value = tg.allowedChatId || '';

  // 2. Bookmarklet
  const bmCode =
    data.bookmarkletCode ||
    "javascript:window.open('http://localhost:3050/quick-add?url='+encodeURIComponent(location.href),'videoradar_add','width=420,height=240')";
  const bmLink = document.getElementById('bookmarklet-drag-link');
  const bmPreview = document.getElementById('bookmarklet-code-preview');
  if (bmLink) bmLink.setAttribute('href', bmCode);
  if (bmPreview) bmPreview.textContent = bmCode;

  // 3. Cookies
  const ck = data.cookies || {};
  syncCookieModeUi(ck.mode || 'none');
  const browserSelect = document.getElementById('cookie-browser-select');
  if (browserSelect && ck.browser) browserSelect.value = ck.browser;

  const summaryBadge = document.getElementById('cookie-summary-badge');
  if (summaryBadge) {
    if (ck.mode === 'browser') {
      summaryBadge.textContent = `Tarayıcı: ${(ck.browser || 'brave').toUpperCase()}`;
    } else if (ck.mode === 'file') {
      summaryBadge.textContent = ck.hasCookiesFile ? 'cookies.txt: Mevcut' : 'cookies.txt: Dosya Yok';
    } else {
      summaryBadge.textContent = 'Kapalı';
    }
  }

  const fileStatus = document.getElementById('cookie-file-status');
  const deleteBtn = document.getElementById('cookie-file-delete-btn');
  if (fileStatus) {
    if (ck.hasCookiesFile) {
      const kb = Math.max(0.1, (Number(ck.cookiesFileSize) || 0) / 1024).toFixed(1);
      fileStatus.textContent = `data/cookies.txt mevcut (${kb} KB · ${formatDate(ck.cookiesUpdatedAt)})`;
    } else {
      fileStatus.textContent = 'data/cookies.txt henüz yüklenmedi';
    }
  }
  if (deleteBtn) deleteBtn.hidden = !ck.hasCookiesFile;
}

async function loadIntegrations() {
  try {
    const res = await fetch('/api/integrations');
    if (!res.ok) throw new Error('Entegrasyon ayarları okunamadı.');
    const data = await res.json();
    renderIntegrationsUi(data);
  } catch (err) {
    showToast(`Entegrasyonlar yüklenemedi: ${err.message}`);
  }
}

async function saveTelegramSettings({ clearToken = false } = {}) {
  const errBox = document.getElementById('tg-error-box');
  const saveBtn = document.getElementById('tg-save-btn');
  if (errBox) errBox.hidden = true;
  if (saveBtn) saveBtn.disabled = true;

  try {
    const enabled = Boolean(document.getElementById('tg-enabled')?.checked);
    const botToken = (document.getElementById('tg-bot-token')?.value || '').trim();
    const allowedChatId = (document.getElementById('tg-allowed-chat-id')?.value || '').trim();

    const res = await fetch('/api/integrations/telegram', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled, botToken, clearToken, allowedChatId }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Telegram ayarları kaydedilemedi.');

    renderIntegrationsUi(data);
    showToast(clearToken ? 'Telegram token temizlendi.' : 'Telegram ayarları kaydedildi.');
  } catch (err) {
    if (errBox) {
      errBox.textContent = err.message;
      errBox.hidden = false;
    } else {
      showToast(`Hata: ${err.message}`);
    }
  } finally {
    if (saveBtn) saveBtn.disabled = false;
  }
}

async function saveCookieSettings({ deleteCookiesFile = false } = {}) {
  const errBox = document.getElementById('cookie-error-box');
  const saveBtn = document.getElementById('cookie-save-btn');
  const textarea = document.getElementById('cookie-file-textarea');
  if (errBox) errBox.hidden = true;
  if (saveBtn) saveBtn.disabled = true;

  try {
    const mode = state.selectedCookieMode;
    const browser = document.getElementById('cookie-browser-select')?.value || 'brave';
    const cookiesContent = deleteCookiesFile ? '' : (textarea?.value || '').trim();

    const res = await fetch('/api/integrations/cookies', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode,
        browser,
        cookiesContent,
        deleteCookiesFile,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Çerez ayarları kaydedilemedi.');

    if (textarea) textarea.value = '';
    renderIntegrationsUi(data);
    if (deleteCookiesFile) {
      showToast('data/cookies.txt silindi.');
    } else if (data.uploadedCookieCount) {
      showToast(`Çerez ayarları kaydedildi (${data.uploadedCookieCount} çerez yüklendi).`);
    } else {
      showToast('Çerez ayarları kaydedildi.');
    }
  } catch (err) {
    if (errBox) {
      errBox.textContent = err.message;
      errBox.hidden = false;
    } else {
      showToast(`Hata: ${err.message}`);
    }
  } finally {
    if (saveBtn) saveBtn.disabled = false;
  }
}

// =========================================================
// ACTIONS: Batch URL Submit, Local Video Upload, Re-analyze
// =========================================================
async function submitRadarForm(e, forceOverride = false, overrideUrlsText = null) {
  if (e) e.preventDefault();
  const input = document.getElementById('urls-input');
  const errEl = document.getElementById('radar-error');
  const dupEl = document.getElementById('duplicate-notice');
  const btn = document.getElementById('radar-submit-btn');

  errEl.hidden = true;
  dupEl.hidden = true;

  if (isDemoQuotaExhausted()) {
    syncDemoModeUi();
    return;
  }

  const urlsText = overrideUrlsText !== null ? overrideUrlsText : input.value.trim();
  if (!urlsText) return;

  const force = forceOverride || Boolean(document.getElementById('opt-force')?.checked);
  state.radarSubmitting = true;
  btn.disabled = true;
  try {
    const res = await fetch('/api/extract/batch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        urlsText,
        force,
        noSubs: document.getElementById('opt-no-subs').checked,
        noGpu: document.getElementById('opt-no-gpu').checked,
        analysisMode: state.analysisMode,
      }),
    });
    const data = await res.json();
    if (data.demoMode) applyDemoModeState(data.demoMode);
    if (!res.ok) throw new Error(data.error || 'Analiz başlatılamadı.');

    for (const job of data.jobs || []) {
      state.activeJobs.set(job.jobId, job);
    }

    if ((data.duplicates || []).length > 0) {
      dupEl.hidden = false;
      dupEl.innerHTML = `
        <strong>Bu bağlantı daha önce analiz edilmiş:</strong>
        ${data.duplicates
          .map(
            (d) => `
            <div class="duplicate-row">
              <span>${escapeHtml(d.displayTitle)} (Gerçeklik ${d.credibilityScore}/10 · Fayda ${d.usefulnessScore ?? '—'}/10)</span>
              <div class="cmd-actions">
                <button type="button" class="btn btn-primary btn-sm" data-open-report="${escapeHtml(d.videoId)}" data-from-view="radar">Mevcut Raporu Aç</button>
                <button type="button" class="btn btn-ghost btn-sm" data-force-url="${escapeHtml(d.url)}">Yine de Yeniden Analiz Et</button>
              </div>
            </div>
          `
          )
          .join('')}
      `;
    }

    if ((data.jobs || []).length > 0) {
      input.value = '';
      autoResizeRadarInput();
      updateUrlDetectPill();
      showToast(`${data.jobs.length} içerik otomatik analiz kuyruğuna alındı.`);
    }

    updateSidebarMeta();
    renderRadar();
  } catch (err) {
    errEl.textContent = err.message;
    errEl.hidden = false;
  } finally {
    state.radarSubmitting = false;
    syncDemoModeUi();
  }
}

async function uploadVideoFile(file) {
  if (!file) return;
  if (isDemoQuotaExhausted()) {
    syncDemoModeUi();
    return;
  }
  const errEl = document.getElementById('radar-error');
  errEl.hidden = true;
  showToast(`Yükleniyor: ${file.name}`);
  try {
    const res = await fetch('/api/extract/upload', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/octet-stream',
        'X-Filename': encodeURIComponent(file.name),
        'X-No-Subs': String(document.getElementById('opt-no-subs').checked),
        'X-No-Gpu': String(document.getElementById('opt-no-gpu').checked),
        'X-Analysis-Mode': state.analysisMode,
      },
      body: file,
    });
    const data = await res.json();
    if (data.demoMode) applyDemoModeState(data.demoMode);
    if (!res.ok) throw new Error(data.error || 'Video yüklenemedi.');
    if (data.job) state.activeJobs.set(data.job.jobId, data.job);
    updateSidebarMeta();
    renderRadar();
    showToast(`Yerel video analize alındı: ${data.job.videoId}`);
  } catch (err) {
    errEl.textContent = err.message;
    errEl.hidden = false;
  }
}

async function triggerAgyAnalysis(videoId) {
  try {
    const res = await fetch(`/api/analyze/${encodeURIComponent(videoId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ analysisMode: state.analysisMode }),
    });
    const data = await res.json();
    if (data.demoMode) applyDemoModeState(data.demoMode);
    if (!res.ok) throw new Error(data.error || 'Başlatılamadı.');
    state.activeJobs.set(data.job.jobId, data.job);
    setView('radar');
    updateSidebarMeta();
    renderRadar();
    showToast(`Canlı doğrulama sıraya alındı: ${videoId}`);
  } catch (err) {
    showToast(`Hata: ${err.message}`);
  }
}

// Lightbox
function openLightboxByKey(key) {
  const idx = state.lightbox.items.findIndex((x) => x.key === String(key));
  if (idx === -1) return;
  state.lightbox.index = idx;
  updateLightboxView();
  document.getElementById('media-dialog').showModal();
}

function updateLightboxView() {
  const item = state.lightbox.items[state.lightbox.index];
  if (!item) return;
  document.getElementById('dialog-img').src = item.src;
  document.getElementById('dialog-caption').textContent = `${item.caption} (${state.lightbox.index + 1}/${state.lightbox.items.length})`;
}

// SSE Live Updates
function connectEvents() {
  const indicator = document.getElementById('sse-indicator');
  const label = document.getElementById('sse-label');
  const es = new EventSource('/api/events');

  es.addEventListener('connected', () => {
    indicator.classList.add('is-online');
    label.textContent = 'Hazır';
    syncSseTooltip();
  });

  es.addEventListener('job', (ev) => {
    try {
      const job = JSON.parse(ev.data);
      state.activeJobs.set(job.jobId, job);
      updateSidebarMeta();
      renderRadar();
    } catch {
      // ignore
    }
  });

  es.addEventListener('demo', (ev) => {
    try {
      const demo = JSON.parse(ev.data);
      applyDemoModeState(demo);
    } catch {
      // ignore
    }
  });

  es.addEventListener('refresh', async (ev) => {
    let info = {};
    try {
      info = JSON.parse(ev.data);
    } catch {
      info = {};
    }
    if (info.reason === 'report-read' && info.videoId) {
      applyLocalReportReadState(info.videoId, Boolean(info.isRead), info.readAt || null);
      syncOpenReportReadButton(info.videoId, Boolean(info.isRead));
      renderRadar();
      renderArchive();
      return;
    }
    if (info.reason === 'tool-read' && info.canonicalId) {
      applyLocalToolReadState(info.canonicalId, Boolean(info.isRead), info.readAt || null);
      syncToolReadInDom(info.canonicalId, Boolean(info.isRead));
      return;
    }
    if (info.videoId) state.detailCache.delete(info.videoId);
    await loadOverview(true);

    if (info.reason === 'auto-analysis-complete' && info.videoId) {
      const scoreInfo =
        info.credibilityScore != null
          ? ` (Gerçeklik ${info.credibilityScore}/10, Fayda ${info.usefulnessScore ?? '—'}/10)`
          : '';
      showToast(`Analiz tamamlandı: ${info.title || info.videoId}${scoreInfo}`, {
        label: 'Raporu Aç',
        onClick: () => openReport(info.videoId),
      });
    }
  });

  es.onerror = () => {
    indicator.classList.remove('is-online');
    label.textContent = 'Bağlanıyor...';
    syncSseTooltip();
  };
}

// =========================================================
// EVENT LISTENERS
// =========================================================
document.getElementById('theme-toggle-btn').addEventListener('click', toggleTheme);

document.getElementById('open-profile-modal-btn').addEventListener('click', async () => {
  setSettingsTab(state.settingsTab || 'profile');
  await loadProfile(false);
  document.getElementById('profile-dialog').showModal();
});
document.getElementById('profile-close-btn').addEventListener('click', () => document.getElementById('profile-dialog').close());
document.getElementById('profile-reload-btn').addEventListener('click', () => loadProfile(true));
document.getElementById('profile-save-btn').addEventListener('click', saveProfile);
document.getElementById('profile-scan-btn')?.addEventListener('click', scanProfileEnvironment);
document.getElementById('profile-scan-panel')?.addEventListener('click', (e) => {
  if (e.target.closest('#profile-scan-dismiss-btn')) {
    const panel = document.getElementById('profile-scan-panel');
    if (panel) panel.hidden = true;
    return;
  }
  if (e.target.closest('#profile-apply-scan-btn')) {
    applyScannedItemsToProfileEditor();
  }
});

document.getElementById('maint-refresh-btn')?.addEventListener('click', () => loadSystemHealth(true));
document.getElementById('maint-update-ytdlp-btn')?.addEventListener('click', runYtDlpUpdate);
document.getElementById('maint-startup-toggle')?.addEventListener('change', (e) => {
  toggleWindowsStartup(e.target.checked);
});
document.getElementById('maint-md-min-useful')?.addEventListener('change', (e) => {
  const btn = document.getElementById('maint-export-md-btn');
  if (btn) btn.href = `/api/export/markdown?minUsefulness=${encodeURIComponent(e.target.value)}`;
});

document.querySelectorAll('[data-settings-tab]').forEach((btn) => {
  btn.addEventListener('click', () => setSettingsTab(btn.dataset.settingsTab));
});

document.getElementById('tg-save-btn')?.addEventListener('click', () => saveTelegramSettings({ clearToken: false }));
document.getElementById('tg-clear-token-btn')?.addEventListener('click', () => saveTelegramSettings({ clearToken: true }));

document.getElementById('bookmarklet-drag-link')?.addEventListener('click', (e) => {
  e.preventDefault();
  showToast("Bu butonu tarayıcı yer imi çubuğuna sürükleyip bırakın veya 'Kodu Kopyala' kullanın.");
});
document.getElementById('bookmarklet-copy-btn')?.addEventListener('click', () => {
  const code = document.getElementById('bookmarklet-code-preview')?.textContent || '';
  if (code) copyText(code, 'Bookmarklet kodu kopyalandı');
});

document.querySelectorAll('[data-cookie-mode]').forEach((btn) => {
  btn.addEventListener('click', () => syncCookieModeUi(btn.dataset.cookieMode));
});

const cookieFileInput = document.getElementById('cookie-file-input');
document.getElementById('cookie-file-pick-btn')?.addEventListener('click', () => cookieFileInput?.click());
cookieFileInput?.addEventListener('change', async () => {
  const file = cookieFileInput.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    const area = document.getElementById('cookie-file-textarea');
    if (area) area.value = text;
    showToast(`${file.name} okundu; kaydetmek için "Çerez Ayarlarını Kaydet" butonuna basın.`);
  } catch (err) {
    showToast(`Dosya okunamadı: ${err.message}`);
  } finally {
    cookieFileInput.value = '';
  }
});
document.getElementById('cookie-file-delete-btn')?.addEventListener('click', () =>
  saveCookieSettings({ deleteCookiesFile: true })
);
document.getElementById('cookie-save-btn')?.addEventListener('click', () =>
  saveCookieSettings({ deleteCookiesFile: false })
);

document.querySelectorAll('.nav-btn').forEach((btn) => {
  btn.addEventListener('click', () => setView(btn.dataset.view, { pushHistory: true }));
});

document.getElementById('report-back-btn').addEventListener('click', () => {
  returnFromReport({ fromPopstate: false });
});

document.getElementById('report-delete-btn')?.addEventListener('click', () => {
  if (state.selectedVideoId) openSingleDeleteConfirm(state.selectedVideoId);
});

document.getElementById('confirm-delete-close')?.addEventListener('click', () =>
  document.getElementById('confirm-delete-dialog')?.close()
);
document.getElementById('confirm-delete-cancel')?.addEventListener('click', () =>
  document.getElementById('confirm-delete-dialog')?.close()
);
document.getElementById('confirm-delete-submit')?.addEventListener('click', executeSingleReportDelete);

// Bulk Cleanup Modal, Archive Overflow Menu, Detailed Filters Popover & Card Status Popover Listeners
function closeArchiveActionsMenu() {
  const trigger = document.getElementById('archive-actions-menu-btn');
  const dropdown = document.getElementById('archive-actions-dropdown');
  if (dropdown) dropdown.removeAttribute('data-state');
  if (trigger) trigger.setAttribute('aria-expanded', 'false');
}

function closeMoreFiltersPopover() {
  const trigger = document.getElementById('archive-more-filters-btn');
  const panel = document.getElementById('archive-more-filters-panel');
  if (panel) panel.removeAttribute('data-state');
  if (trigger) trigger.setAttribute('aria-expanded', 'false');
}

function closeAllStatusPopovers(exceptPicker = null) {
  document.querySelectorAll('[data-status-picker-menu][data-state="open"]').forEach((menu) => {
    const picker = menu.closest('[data-status-picker]');
    if (exceptPicker && picker === exceptPicker) return;
    menu.removeAttribute('data-state');
    menu.classList.remove('is-dropup');
    const trig = picker?.querySelector('[data-status-picker-trigger]');
    if (trig) trig.setAttribute('aria-expanded', 'false');
    const card = picker?.closest('.tool-card, .item-card');
    if (card) card.classList.remove('has-open-popover');
  });
}

document.getElementById('archive-more-filters-btn')?.addEventListener('click', (e) => {
  e.stopPropagation();
  closeArchiveActionsMenu();
  closeAllStatusPopovers();
  const trigger = e.currentTarget;
  const panel = document.getElementById('archive-more-filters-panel');
  if (!panel) return;
  const willOpen = panel.getAttribute('data-state') !== 'open';
  if (willOpen) panel.setAttribute('data-state', 'open');
  else panel.removeAttribute('data-state');
  trigger.setAttribute('aria-expanded', String(willOpen));
});

document.getElementById('archive-actions-menu-btn')?.addEventListener('click', (e) => {
  e.stopPropagation();
  closeMoreFiltersPopover();
  closeAllStatusPopovers();
  const trigger = e.currentTarget;
  const dropdown = document.getElementById('archive-actions-dropdown');
  if (!dropdown) return;
  const willOpen = dropdown.getAttribute('data-state') !== 'open';
  if (willOpen) dropdown.setAttribute('data-state', 'open');
  else dropdown.removeAttribute('data-state');
  trigger.setAttribute('aria-expanded', String(willOpen));
});

document.getElementById('archive-export-md-btn')?.addEventListener('click', () => {
  closeArchiveActionsMenu();
});

document.addEventListener('click', (e) => {
  const menu = document.getElementById('archive-actions-menu');
  if (menu && !menu.contains(e.target)) {
    closeArchiveActionsMenu();
  }
  const moreFiltersWrap = document.getElementById('archive-more-filters-wrap');
  if (moreFiltersWrap && !moreFiltersWrap.contains(e.target)) {
    closeMoreFiltersPopover();
  }
  const activePicker = e.target.closest?.('[data-status-picker]');
  if (!activePicker) {
    closeAllStatusPopovers();
  }
});

document.getElementById('open-bulk-cleanup-btn')?.addEventListener('click', () => {
  closeArchiveActionsMenu();
  openBulkCleanupDialog();
});
document.getElementById('bulk-cleanup-close')?.addEventListener('click', () =>
  document.getElementById('bulk-cleanup-dialog')?.close()
);
document.getElementById('cleanup-presets')?.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-cleanup-rule]');
  if (!btn) return;
  state.cleanupRule = btn.dataset.cleanupRule;
  renderBulkCleanupPreview(true);
});
document.getElementById('cleanup-select-all')?.addEventListener('click', () => {
  const matched = getEntriesForCleanupRule(state.cleanupRule);
  state.cleanupSelectedIds = new Set(matched.map((e) => e.videoId));
  renderBulkCleanupPreview(false);
});
document.getElementById('cleanup-select-none')?.addEventListener('click', () => {
  state.cleanupSelectedIds.clear();
  renderBulkCleanupPreview(false);
});
document.getElementById('cleanup-preview-list')?.addEventListener('change', (e) => {
  const cb = e.target.closest('input[data-cleanup-check]');
  if (!cb) return;
  const id = cb.dataset.cleanupCheck;
  if (cb.checked) state.cleanupSelectedIds.add(id);
  else state.cleanupSelectedIds.delete(id);
  updateBulkCleanupFooter();
});
document.getElementById('bulk-cleanup-trigger-btn')?.addEventListener('click', () => {
  const count = state.cleanupSelectedIds.size;
  if (count === 0) return;
  const warnEl = document.getElementById('cleanup-confirm-warn-text');
  if (warnEl) {
    warnEl.textContent = `${count} rapor ve ilgili yerel medya klasörleri kalıcı olarak silinecek (kişisel notların korunur). Emin misin?`;
  }
  const p = document.getElementById('cleanup-footer-primary');
  const c = document.getElementById('cleanup-footer-confirm');
  if (p) p.hidden = true;
  if (c) c.hidden = false;
});
document.getElementById('bulk-cleanup-cancel-confirm')?.addEventListener('click', updateBulkCleanupFooter);
document.getElementById('bulk-cleanup-execute-btn')?.addEventListener('click', executeBulkCleanupDelete);

// Browser Back / Forward (History API + popstate)
window.addEventListener('popstate', (e) => {
  const st = e.state;
  if (st?.view === 'report' && st.videoId) {
    openReport(st.videoId, st.returnView || 'archive', { pushHistory: false });
  } else if (state.view === 'report') {
    returnFromReport({ fromPopstate: true });
  } else if (st?.view === 'archive' || st?.view === 'radar') {
    setView(st.view);
  } else {
    const hash = window.location.hash || '';
    const match = hash.match(/^#report\/([a-z0-9_-]{1,80})$/i);
    if (match) {
      openReport(match[1], 'archive', { pushHistory: false });
    } else if (hash === '#archive') {
      setView('archive');
    } else if (hash === '#radar') {
      setView('radar');
    }
  }
});

window.addEventListener('hashchange', () => {
  const hash = window.location.hash || '';
  const match = hash.match(/^#report\/([a-z0-9_-]{1,80})$/i);
  if (match && (state.view !== 'report' || state.selectedVideoId !== match[1])) {
    openReport(match[1], 'archive', { pushHistory: false });
  }
});

const radarInputEl = document.getElementById('urls-input');
radarInputEl.addEventListener('input', () => {
  autoResizeRadarInput();
  updateUrlDetectPill();
});
radarInputEl.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    e.preventDefault();
    submitRadarForm(null, false);
  }
});
document.getElementById('radar-form').addEventListener('submit', (e) => submitRadarForm(e, false));
document.getElementById('recent-reports-grid')?.addEventListener(
  'error',
  (e) => {
    const img = e.target;
    if (img && img.tagName === 'IMG' && img.classList.contains('recent-cover-img')) {
      const cover = img.closest('.recent-card-cover');
      if (cover) {
        cover.classList.remove('has-thumb');
        cover.classList.add('is-fallback');
      }
      img.remove();
    }
  },
  true
);
document.getElementById('advanced-toggle-btn')?.addEventListener('click', (e) => {
  const btn = e.currentTarget;
  const drawer = document.getElementById('advanced-options');
  if (!drawer) return;
  const willOpen = drawer.hidden;
  drawer.hidden = !willOpen;
  btn.setAttribute('aria-expanded', String(willOpen));
  btn.classList.toggle('is-active', willOpen);
});

// Library Chat Drawer Listeners
document.getElementById('open-library-chat-btn')?.addEventListener('click', openLibraryChat);
document.getElementById('library-chat-close-btn')?.addEventListener('click', closeLibraryChat);
document.getElementById('library-chat-backdrop')?.addEventListener('click', closeLibraryChat);
document.getElementById('library-chat-new-btn')?.addEventListener('click', createNewChatSession);
document.getElementById('library-chat-clear-btn')?.addEventListener('click', clearLibraryChat);

document.getElementById('library-chat-history-btn')?.addEventListener('click', (e) => {
  e.stopPropagation();
  const trigger = e.currentTarget;
  const dropdown = document.getElementById('library-chat-history-dropdown');
  if (!dropdown) return;
  const willOpen = dropdown.getAttribute('data-state') !== 'open';
  if (willOpen) {
    renderChatHistoryDropdown();
    dropdown.setAttribute('data-state', 'open');
  } else {
    dropdown.removeAttribute('data-state');
  }
  trigger.setAttribute('aria-expanded', String(willOpen));
});

document.getElementById('library-chat-history-dropdown')?.addEventListener('click', (e) => {
  const delBtn = e.target.closest('[data-chat-delete-session]');
  if (delBtn) {
    e.stopPropagation();
    deleteChatSession(delBtn.dataset.chatDeleteSession);
    return;
  }
  const selBtn = e.target.closest('[data-chat-select-session]');
  if (selBtn) {
    switchChatSession(selBtn.dataset.chatSelectSession);
  }
});

document.getElementById('library-chat-context-dismiss')?.addEventListener('click', () => {
  if (state.selectedToolCanonicalId) {
    state.chatFocusedToolDismissedFor = state.selectedToolCanonicalId;
  }
  syncChatFocusedContextBar();
});

document.getElementById('library-chat-form')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const input = document.getElementById('library-chat-input');
  sendLibraryChatMessage(input?.value || '');
});

document.getElementById('library-chat-filters')?.addEventListener('click', (e) => {
  const chip = e.target.closest('[data-chat-scope]');
  if (!chip) return;
  setChatScope(chip.dataset.chatScope);
});

document.getElementById('library-chat-quick-chips')?.addEventListener('click', (e) => {
  const chip = e.target.closest('[data-chat-quick]');
  if (!chip) return;
  sendLibraryChatMessage(chip.dataset.chatQuick);
});

document.getElementById('library-chat-messages')?.addEventListener('click', (e) => {
  const toggleBtn = e.target.closest('button[data-chat-refs-toggle]');
  if (toggleBtn) {
    const key = toggleBtn.dataset.chatRefsToggle;
    const overflowCount = Number(toggleBtn.dataset.overflowCount || 0);
    const row = toggleBtn.closest('.chat-refs-row');
    const willExpand = !state.chatExpandedRefKeys.has(key);
    if (willExpand) state.chatExpandedRefKeys.add(key);
    else state.chatExpandedRefKeys.delete(key);
    row?.querySelectorAll('.chat-ref-pill.is-extra-ref').forEach((pill) => {
      pill.hidden = !willExpand;
    });
    toggleBtn.setAttribute('aria-expanded', String(willExpand));
    toggleBtn.textContent = willExpand ? 'Daha az göster ▴' : `+${overflowCount} araç daha ▾`;
    return;
  }
  const inspectBtn = e.target.closest('button[data-inspect-tool]');
  if (inspectBtn) {
    inspectToolInArchive(inspectBtn.dataset.inspectTool);
    return;
  }
  const reportBtn = e.target.closest('button[data-open-report]');
  if (!reportBtn) return;
  closeLibraryChat();
  openReport(reportBtn.dataset.openReport, reportBtn.dataset.fromView || 'archive', {
    pushHistory: true,
    clickedCanonicalId: reportBtn.dataset.refCanonical || null,
  });
});

document.addEventListener('click', (e) => {
  const histWrap = document.getElementById('library-chat-history-wrap');
  if (histWrap && !histWrap.contains(e.target)) {
    closeChatHistoryMenu();
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const histDropdown = document.getElementById('library-chat-history-dropdown');
    if (histDropdown?.getAttribute('data-state') === 'open') {
      closeChatHistoryMenu();
      return;
    }
    if (state.chatOpen) {
      closeLibraryChat();
    }
    closeArchiveActionsMenu();
    closeMoreFiltersPopover();
    closeAllStatusPopovers();
    return;
  }

  // Keyboard ArrowUp / ArrowDown navigation in Archive Tools Master-Detail list
  if (
    (e.key === 'ArrowDown' || e.key === 'ArrowUp') &&
    !e.altKey &&
    !e.ctrlKey &&
    !e.metaKey &&
    state.view === 'archive' &&
    state.archiveTab === 'tools' &&
    !state.chatOpen &&
    !document.querySelector('dialog[open]')
  ) {
    const activeEl = document.activeElement;
    const tagName = activeEl?.tagName || '';
    if (tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT' || activeEl?.isContentEditable) {
      return;
    }
    const list = state.lastVisibleTools || [];
    if (list.length === 0) return;

    e.preventDefault();
    const curIdx = list.findIndex((t) => t.canonicalId === state.selectedToolCanonicalId);
    const delta = e.key === 'ArrowDown' ? 1 : -1;
    const nextIdx =
      curIdx === -1
        ? 0
        : Math.min(list.length - 1, Math.max(0, curIdx + delta));
    if (nextIdx === curIdx && curIdx !== -1) return;

    const focusWasInList = Boolean(activeEl?.closest?.('#tools-master-list'));
    selectArchiveTool(list[nextIdx].canonicalId, {
      focusRow: focusWasInList,
      scrollIntoView: true,
    });
  }
});

const fileInput = document.getElementById('file-input');
document.getElementById('file-pick-btn').addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', () => {
  if (fileInput.files?.[0]) {
    uploadVideoFile(fileInput.files[0]);
    fileInput.value = '';
  }
});

document.querySelectorAll('[data-analysis-mode]').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.analysisMode = btn.dataset.analysisMode === 'deep' ? 'deep' : 'fast';
    document.querySelectorAll('[data-analysis-mode]').forEach((b) => {
      const active = b.dataset.analysisMode === state.analysisMode;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-checked', String(active));
    });
  });
});

document.querySelectorAll('[data-archive-tab]').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.archiveTab = btn.dataset.archiveTab;
    syncArchiveTabButtons();
    resetPaginationAndRenderArchive();
  });
});

document.querySelectorAll('[data-quick-filter]').forEach((btn) => {
  btn.addEventListener('click', () => {
    state.quickFilter = btn.dataset.quickFilter;
    syncQuickFilterButtons();
    resetPaginationAndRenderArchive();
  });
});

document.getElementById('toggle-hidden-low-btn')?.addEventListener('click', () => {
  state.showHiddenLowQuality = !state.showHiddenLowQuality;
  resetPaginationAndRenderArchive();
});

['archive-search', 'filter-source-type', 'filter-min-useful', 'filter-min-cred', 'filter-sort'].forEach((id) => {
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener('input', resetPaginationAndRenderArchive);
  el.addEventListener('change', resetPaginationAndRenderArchive);
});

// Delegated clicks inside main content
document.getElementById('main-content').addEventListener('click', (e) => {
  const btn = e.target.closest('button');
  if (!btn) return;
  if (btn.dataset.selectTool) {
    selectArchiveTool(btn.dataset.selectTool, { focusRow: false, scrollIntoView: false });
  } else if (btn.dataset.inspectorNoteSave !== undefined) {
    const canonicalId = btn.dataset.canonicalId;
    const strip = btn.closest('[data-user-note-strip]');
    const input = strip?.querySelector('[data-user-note-input]');
    if (canonicalId && input) {
      const current = getUserNoteEntry(canonicalId);
      const trimmed = input.value.replace(/[\r\n]+/g, ' ').trim().slice(0, 280);
      input.value = trimmed;
      persistUserNote(canonicalId, current.status, trimmed, {
        skipIfUnchanged: false,
        manualClear: current.manualClear,
      });
    }
  } else if (btn.dataset.copyCmd) {
    copyText(btn.dataset.copyCmd, 'Komut kopyalandı');
  } else if (btn.dataset.copyAgy) {
    copyText(btn.dataset.copyAgy, 'AGY görevi kopyalandı');
  } else if (btn.dataset.agentNoteToggle !== undefined) {
    const row = btn.closest('[data-agent-note]');
    const shortEl = row?.querySelector('[data-agent-note-short]');
    const fullEl = row?.querySelector('[data-agent-note-full]');
    if (shortEl && fullEl) {
      const expanding = fullEl.hidden;
      shortEl.hidden = expanding;
      fullEl.hidden = !expanding;
      btn.setAttribute('aria-expanded', String(expanding));
      btn.textContent = expanding ? 'Kısalt' : 'Devamını gör';
    }
  } else if (btn.dataset.toggleReportRead) {
    setReportReadState(btn.dataset.toggleReportRead, btn.dataset.nextRead === 'true', { silent: false });
  } else if (btn.dataset.toggleToolRead) {
    setToolReadState(btn.dataset.toggleToolRead, btn.dataset.nextRead === 'true', { silent: false });
  } else if (btn.dataset.openReport) {
    const clickedCanonicalId =
      btn.dataset.cardCanonical || btn.closest('[data-tool-card]')?.dataset.canonicalId || null;
    openReport(btn.dataset.openReport, btn.dataset.fromView || null, {
      pushHistory: true,
      clickedCanonicalId,
    });
  } else if (btn.dataset.loadMore) {
    const prevMasterScroll = document.querySelector('.tools-master-pane')?.scrollTop || 0;
    const prevDetailScroll = document.querySelector('.tools-detail-pane')?.scrollTop || 0;
    const prevSelectedId = state.selectedToolCanonicalId;
    state.visibleCount += PAGE_SIZE;
    renderArchive();
    const masterPane = document.querySelector('.tools-master-pane');
    const detailPane = document.querySelector('.tools-detail-pane');
    if (masterPane) masterPane.scrollTop = prevMasterScroll;
    if (detailPane) {
      detailPane.scrollTop = prevDetailScroll;
      if (prevSelectedId && prevSelectedId === state.selectedToolCanonicalId) {
        detailPane.querySelector('.inspector-inner')?.classList.remove('m-panel-swap');
      }
    }
  } else if (btn.dataset.runAgy) {
    triggerAgyAnalysis(btn.dataset.runAgy);
  } else if (btn.dataset.jumpView) {
    setView(btn.dataset.jumpView, { pushHistory: true });
  } else if (btn.dataset.forceUrl) {
    submitRadarForm(null, true, btn.dataset.forceUrl);
  } else if (btn.dataset.filterChannel) {
    state.channelFilter = btn.dataset.filterChannel;
    state.archiveTab = 'sources';
    syncArchiveTabButtons();
    resetPaginationAndRenderArchive();
  } else if (btn.dataset.clearChannel) {
    state.channelFilter = '';
    resetPaginationAndRenderArchive();
  } else if (btn.dataset.topicTag !== undefined) {
    const clickedTag = btn.dataset.topicTag;
    state.topicTag = state.topicTag === clickedTag ? '' : clickedTag;
    resetPaginationAndRenderArchive();
  } else if (btn.dataset.userStatusFilter !== undefined) {
    state.userStatusFilter = btn.dataset.userStatusFilter || 'all';
    resetPaginationAndRenderArchive();
  } else if (btn.dataset.statusPickerTrigger !== undefined) {
    e.stopPropagation();
    closeArchiveActionsMenu();
    const picker = btn.closest('[data-status-picker]');
    const menu = picker?.querySelector('[data-status-picker-menu]');
    if (!picker || !menu) return;
    const willOpen = menu.getAttribute('data-state') !== 'open';
    closeAllStatusPopovers(willOpen ? picker : null);
    if (willOpen) {
      const rect = btn.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      menu.classList.toggle('is-dropup', spaceBelow < 168);
      menu.setAttribute('data-state', 'open');
      btn.setAttribute('aria-expanded', 'true');
      const card = picker.closest('.tool-card, .item-card');
      if (card) card.classList.add('has-open-popover');
    } else {
      menu.removeAttribute('data-state');
      menu.classList.remove('is-dropup');
      btn.setAttribute('aria-expanded', 'false');
      const card = picker.closest('.tool-card, .item-card');
      if (card) card.classList.remove('has-open-popover');
    }
  } else if (btn.dataset.userNoteEdit !== undefined) {
    const strip = btn.closest('[data-user-note-strip]');
    if (!strip) return;
    const editor = strip.querySelector('[data-user-note-editor]');
    const input = strip.querySelector('[data-user-note-input]');
    const displayBtn = strip.querySelector('[data-user-note-display]');
    const addBtn = strip.querySelector('[data-user-note-add]');
    if (editor && input) {
      if (displayBtn) displayBtn.hidden = true;
      if (addBtn) addBtn.hidden = true;
      editor.hidden = false;
      input.dataset.cancelEdit = '';
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    }
  } else if (btn.dataset.userStatusBtn !== undefined) {
    const canonicalId = btn.dataset.canonicalId;
    const clickedStatus = btn.dataset.userStatusBtn;
    const strip = btn.closest('[data-user-note-strip]');
    const input = strip?.querySelector('[data-user-note-input]');
    const alreadyInstalled = strip?.dataset.alreadyInstalled === 'true';
    const current = getUserNoteEntry(canonicalId);
    const effective = getEffectiveStatus(canonicalId, alreadyInstalled);
    const currentNote = input ? input.value : current.note;

    let nextStatus;
    let nextManualClear = false;
    if (clickedStatus === 'installed' && effective.status === 'installed') {
      // Clicking active "Kurulu / Kullanıyorum" (whether auto or manual) turns it OFF; persist manualClear if report says alreadyInstalled
      nextStatus = null;
      nextManualClear = alreadyInstalled;
    } else if (current.status === clickedStatus) {
      nextStatus = null;
      nextManualClear = current.manualClear;
    } else {
      nextStatus = clickedStatus;
      nextManualClear = false;
    }

    closeAllStatusPopovers();
    persistUserNote(canonicalId, nextStatus, currentNote, {
      skipIfUnchanged: false,
      manualClear: nextManualClear,
    });
  } else if (btn.dataset.compareToggle) {
    toggleCompareSelection(btn.dataset.compareToggle);
  } else if (btn.dataset.launchCompare) {
    launchCompareSelectedTools();
  } else if (btn.dataset.clearCompare) {
    state.compareIds = [];
    syncCompareButtonsInDom();
  } else if (btn.dataset.openLightbox !== undefined) {
    openLightboxByKey(btn.dataset.openLightbox);
  }
});

// Auto-save personal short note on Enter or blur (focusout bubbles); Esc cancels
function closeInlineNoteEditor(input, { save = true } = {}) {
  const strip = input.closest('[data-user-note-strip]');
  const editor = strip?.querySelector('[data-user-note-editor]');
  const displayBtn = strip?.querySelector('[data-user-note-display]');
  const displayText = displayBtn?.querySelector('.user-note-display-text');
  const addBtn = strip?.querySelector('[data-user-note-add]');
  const canonicalId = input.dataset.canonicalId;
  const current = getUserNoteEntry(canonicalId);

  if (save) {
    const trimmed = input.value.replace(/[\r\n]+/g, ' ').trim().slice(0, 280);
    input.value = trimmed;
    if (displayText) displayText.textContent = trimmed;
    if (editor) editor.hidden = true;
    if (displayBtn) displayBtn.hidden = !trimmed;
    if (addBtn) addBtn.hidden = Boolean(trimmed);
    persistUserNote(canonicalId, current.status, trimmed, {
      skipIfUnchanged: true,
      manualClear: current.manualClear,
    });
  } else {
    input.value = current.note;
    if (displayText) displayText.textContent = current.note;
    if (editor) editor.hidden = true;
    if (displayBtn) displayBtn.hidden = !current.note;
    if (addBtn) addBtn.hidden = Boolean(current.note);
  }
}

document.getElementById('main-content').addEventListener('keydown', (e) => {
  const input = e.target.closest('[data-user-note-input]');
  if (!input) return;
  const isInspectorNote = input.dataset.inspectorNote === '1';

  if (e.key === 'Enter' && (!isInspectorNote || !e.shiftKey)) {
    e.preventDefault();
    input.dataset.cancelEdit = 'saved';
    if (isInspectorNote) {
      const canonicalId = input.dataset.canonicalId;
      const current = getUserNoteEntry(canonicalId);
      const trimmed = input.value.replace(/[\r\n]+/g, ' ').trim().slice(0, 280);
      input.value = trimmed;
      persistUserNote(canonicalId, current.status, trimmed, {
        skipIfUnchanged: false,
        manualClear: current.manualClear,
      });
    } else {
      closeInlineNoteEditor(input, { save: true });
      input.blur();
    }
  } else if (e.key === 'Escape') {
    e.preventDefault();
    input.dataset.cancelEdit = 'cancel';
    if (isInspectorNote) {
      const current = getUserNoteEntry(input.dataset.canonicalId);
      input.value = current.note;
      input.blur();
    } else {
      closeInlineNoteEditor(input, { save: false });
      input.blur();
    }
  }
});

document.getElementById('main-content').addEventListener('focusout', (e) => {
  const input = e.target.closest('[data-user-note-input]');
  if (!input) return;
  const flag = input.dataset.cancelEdit;
  input.dataset.cancelEdit = '';
  if (flag === 'saved' || flag === 'cancel') return;
  if (input.dataset.inspectorNote === '1') {
    const canonicalId = input.dataset.canonicalId;
    const current = getUserNoteEntry(canonicalId);
    const trimmed = input.value.replace(/[\r\n]+/g, ' ').trim().slice(0, 280);
    input.value = trimmed;
    persistUserNote(canonicalId, current.status, trimmed, {
      skipIfUnchanged: true,
      manualClear: current.manualClear,
    });
    return;
  }
  closeInlineNoteEditor(input, { save: true });
});

// Lightbox keyboard & buttons
const mediaDialog = document.getElementById('media-dialog');
document.getElementById('dialog-close').addEventListener('click', () => mediaDialog.close());
document.getElementById('dialog-prev').addEventListener('click', () => {
  if (state.lightbox.items.length === 0) return;
  state.lightbox.index = (state.lightbox.index - 1 + state.lightbox.items.length) % state.lightbox.items.length;
  updateLightboxView();
});
document.getElementById('dialog-next').addEventListener('click', () => {
  if (state.lightbox.items.length === 0) return;
  state.lightbox.index = (state.lightbox.index + 1) % state.lightbox.items.length;
  updateLightboxView();
});
mediaDialog.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') document.getElementById('dialog-prev').click();
  if (e.key === 'ArrowRight') document.getElementById('dialog-next').click();
});

// Live elapsed ticker for running jobs
setInterval(() => {
  for (const job of state.activeJobs.values()) {
    if (['done', 'error'].includes(job.stage)) continue;
    const el = document.querySelector(`[data-elapsed-for="${job.jobId}"]`);
    if (el) {
      el.textContent = `Geçen süre: ${formatElapsed(job.startedAt)}`;
    }
  }
}, 1000);

// Init
if ('scrollRestoration' in window.history) {
  window.history.scrollRestoration = 'manual';
}
try {
  if (!window.history.state) {
    window.history.replaceState({ view: state.view }, '', window.location.href);
  }
} catch {
  // ignore
}
syncThemeButton();
connectEvents();
loadOverview(true);
loadLibraryChatSessions(false);
