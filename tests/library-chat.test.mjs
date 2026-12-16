import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  askLibraryChat,
  buildCompactAgentNoteFallback,
  buildLibraryChatCatalog,
  buildLibraryChatPrompt,
  computeEffectiveStatus,
  extractJsonObjectFromText,
  isChatItemAutoHidden,
  mapEffectiveStatusToTurkish,
  normalizeChatScope,
  normalizeItemFields,
  normalizeItemTags,
  sanitizeLibraryChatResult,
} from '../scripts/lib/library-chat.mjs';

async function withTempDir(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'videoradar-chat-test-'));
  try {
    return await fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test('item normalization, compact note fallback, status computation, and scope helpers follow contract', () => {
  assert.deepEqual(normalizeItemTags(['web', 'AI / MCP', 'WEB', 'Güvenlik', 'Otomasyon', 'unknown']), [
    'Web',
    'AI / MCP',
    'Güvenlik',
  ]);
  assert.deepEqual(normalizeItemTags(['nonexistent']), ['Diğer']);
  assert.deepEqual(normalizeItemTags(null), ['Diğer']);

  const longNote =
    'İlk cümle yeterince uzun ve açık bir karar bildiriyor. İkinci cümle çok uzun devam ederek yüz elli karakter sınırını rahatlıkla aşıp kesilmeye zorlanıyor çünkü ekstra detay içeriyor.';
  assert.equal(
    buildCompactAgentNoteFallback({ agentNote: longNote }),
    'İlk cümle yeterince uzun ve açık bir karar bildiriyor.'
  );
  assert.equal(
    buildCompactAgentNoteFallback({ alreadyInstalled: true }),
    'Ortamında zaten mevcut; ekstra kurulum yapmadan kullanabilirsin.'
  );

  const normalizedTool = normalizeItemFields({
    name: 'Fast Shell Tool',
    commands: ['winget install fastsh'],
    tags: ['otomasyon'],
  });
  assert.equal(normalizedTool.canonicalId, 'fast-shell-tool');
  assert.equal(normalizedTool.actionType, 'installable_tool');
  assert.deepEqual(normalizedTool.tags, ['Otomasyon']);

  // Effective status precedence: explicit user note > manualClear > auto alreadyInstalled > null
  assert.deepEqual(computeEffectiveStatus(true, { status: 'rejected' }), { status: 'rejected', isAuto: false });
  assert.deepEqual(computeEffectiveStatus(true, { manualClear: true }), { status: null, isAuto: false });
  assert.deepEqual(computeEffectiveStatus(true, null), { status: 'installed', isAuto: true });
  assert.deepEqual(computeEffectiveStatus(false, null), { status: null, isAuto: false });

  assert.equal(mapEffectiveStatusToTurkish({ status: 'installed', isAuto: true }), 'kurulu');
  assert.equal(mapEffectiveStatusToTurkish({ status: 'saved', isAuto: false }), 'bakacagim');
  assert.equal(mapEffectiveStatusToTurkish({ status: 'rejected', isAuto: false }), 'ise_yaramadi');
  assert.equal(mapEffectiveStatusToTurkish({ status: null, isAuto: false }), 'yeni');

  assert.equal(normalizeChatScope('INSTALLED'), 'installed');
  assert.equal(normalizeChatScope('unknown', { excludeInstalled: true }), 'uninstalled');
  assert.equal(normalizeChatScope(null), 'all');

  assert.equal(isChatItemAutoHidden({ usefulnessScore: 4, credibilityScore: 9 }, null), true);
  assert.equal(isChatItemAutoHidden({ usefulnessScore: 8, credibilityScore: 4 }, null), true);
  assert.equal(isChatItemAutoHidden({ usefulnessScore: 4, credibilityScore: 3 }, 'saved'), false);
  assert.equal(isChatItemAutoHidden({ usefulnessScore: 9, credibilityScore: 9 }, 'rejected'), true);
});

test('buildLibraryChatCatalog merges duplicate canonicalIds, ignores unsafe/corrupt files, and applies scopes', async () => {
  await withTempDir((reportsDir) => {
    fs.writeFileSync(
      path.join(reportsDir, 'rep_1.json'),
      JSON.stringify({
        credibilityScore: 7,
        usefulnessScore: 6,
        analyzedAt: '2026-12-01T10:00:00Z',
        items: [
          {
            canonicalId: 'tool-alpha',
            name: 'Tool Alpha',
            actionType: 'info_only',
            summary: 'Kısa özet',
            tags: ['Web'],
          },
          {
            canonicalId: 'tool-low',
            name: 'Low Score Tool',
            actionType: 'installable_tool',
            summary: 'Düşük faydalı araç',
            tags: ['Diğer'],
          },
        ],
      }),
      'utf8'
    );

    fs.writeFileSync(
      path.join(reportsDir, 'rep_2.json'),
      JSON.stringify({
        credibilityScore: 9,
        usefulnessScore: 8,
        analyzedAt: '2026-12-10T10:00:00Z',
        items: [
          {
            canonicalId: 'tool-alpha',
            name: 'Tool Alpha',
            actionType: 'installable_tool',
            summary: 'Daha detaylı ve kapsamlı bir araç özeti burada yer alıyor',
            tags: ['AI / MCP'],
            alreadyInstalled: true,
          },
          {
            canonicalId: 'tool-beta',
            name: 'Tool Beta',
            actionType: 'installable_tool',
            summary: 'Kurulmamış yüksek faydalı araç',
            tags: ['Otomasyon'],
          },
        ],
      }),
      'utf8'
    );

    // Low score report and corrupt / unsafe files
    fs.writeFileSync(
      path.join(reportsDir, 'rep_low.json'),
      JSON.stringify({
        credibilityScore: 3,
        usefulnessScore: 3,
        items: [{ canonicalId: 'tool-spam', name: 'Spam Tool', summary: 'Düşük' }],
      }),
      'utf8'
    );
    fs.writeFileSync(path.join(reportsDir, 'bad file!.json'), '{"items":[]}', 'utf8');
    fs.writeFileSync(path.join(reportsDir, 'corrupt_1.json'), '{broken json', 'utf8');

    const userNotes = {
      'tool-beta': { status: 'saved', note: 'Hafta sonu dene' },
      'tool-low': { status: 'rejected', note: 'Gerek yok' },
    };

    const allRes = buildLibraryChatCatalog({ reportsDir, userNotes, scope: 'all' });
    assert.equal(allRes.allCatalog.length, 4);
    assert.equal(allRes.catalog.length, 2);
    assert.deepEqual(allRes.rejectedNames, ['Low Score Tool']);
    assert.equal(allRes.hiddenLowCount, 2);

    const alpha = allRes.catalog.find((x) => x.canonicalId === 'tool-alpha');
    assert.equal(alpha.actionType, 'installable_tool');
    assert.equal(alpha.credibilityScore, 9);
    assert.equal(alpha.usefulnessScore, 8);
    assert.equal(alpha.status, 'kurulu');
    assert.equal(alpha.autoInstalled, true);
    assert.deepEqual(alpha.reportIds, ['rep_2', 'rep_1']);
    assert.deepEqual(alpha.tags, ['Web', 'AI / MCP']);

    // Scope: installed
    const instRes = buildLibraryChatCatalog({ reportsDir, userNotes, scope: 'installed' });
    assert.deepEqual(
      instRes.catalog.map((x) => x.canonicalId),
      ['tool-alpha']
    );

    // Scope: uninstalled + excludeSaved
    const uninstRes = buildLibraryChatCatalog({
      reportsDir,
      userNotes,
      scope: 'uninstalled',
      excludeSaved: true,
    });
    assert.equal(uninstRes.excludedInstalledCount, 1);
    assert.equal(uninstRes.excludedSavedCount, 1);
    assert.equal(uninstRes.catalog.length, 0);

    // Explicitly focused low-score item bypasses auto-hide
    const focusedRes = buildLibraryChatCatalog({
      reportsDir,
      userNotes,
      scope: 'all',
      focusedCanonicalId: 'tool-spam',
    });
    assert.ok(focusedRes.catalog.some((x) => x.canonicalId === 'tool-spam'));
  });
});

test('extractJsonObjectFromText and sanitizeLibraryChatResult validate references and infer missing ones', () => {
  assert.deepEqual(extractJsonObjectFromText('```json\n{"reply":"ok","referencedItems":[]}\n```'), {
    reply: 'ok',
    referencedItems: [],
  });
  assert.deepEqual(extractJsonObjectFromText('Ön metin {"a":1} son metin'), { a: 1 });
  assert.equal(extractJsonObjectFromText('düz metin'), null);

  const catalog = [
    { canonicalId: 'fastsh', name: 'Fastsh (Hızlı Kabuk)', reportIds: ['rep_a', 'rep_b'] },
    { canonicalId: 'agent-browser', name: 'Agent Browser', reportIds: ['rep_c'] },
  ];

  // Filters unknown canonicalIds, deduplicates, and fixes invalid reportId to reportIds[0]
  const sanitized = sanitizeLibraryChatResult(
    {
      reply: 'Fastsh önerilir.',
      referencedItems: [
        { canonicalId: 'fastsh', name: 'Yanlış Ad', reportId: 'wrong_id' },
        { canonicalId: 'FASTSH', name: 'Tekrar', reportId: 'rep_b' },
        { canonicalId: 'hallucinated-tool', name: 'Uydurma', reportId: 'rep_x' },
      ],
    },
    '',
    catalog
  );
  assert.deepEqual(sanitized, {
    reply: 'Fastsh önerilir.',
    referencedItems: [{ canonicalId: 'fastsh', name: 'Fastsh (Hızlı Kabuk)', reportId: 'rep_a' }],
  });

  // Infers referenced items from plain text fallback when model omits JSON
  const inferred = sanitizeLibraryChatResult(null, '```md\nAgent Browser ve Fastsh birlikte iyi çalışır.\n```', catalog);
  assert.equal(inferred.reply, 'Agent Browser ve Fastsh birlikte iyi çalışır.');
  assert.deepEqual(
    inferred.referencedItems.map((r) => r.canonicalId).sort(),
    ['agent-browser', 'fastsh']
  );
});

test('askLibraryChat handles empty states and injects prompt context into custom runner without spawning agy', async () => {
  await withTempDir(async (dir) => {
    const reportsDir = path.join(dir, 'reports');
    fs.mkdirSync(reportsDir, { recursive: true });

    let runnerCalled = false;
    const emptyRes = await askLibraryChat({
      messages: [{ role: 'user', content: 'Neler var?' }],
      reportsDir,
      runner: async () => {
        runnerCalled = true;
        return { reply: 'nope', referencedItems: [] };
      },
    });
    assert.equal(runnerCalled, false);
    assert.equal(emptyRes.scannedCount, 0);
    assert.match(emptyRes.reply, /henüz incelenmiş/);

    // Add 1 uninstalled tool and query 'installed' scope -> empty-scope short-circuit
    fs.writeFileSync(
      path.join(reportsDir, 'rep_10.json'),
      JSON.stringify({
        credibilityScore: 8,
        usefulnessScore: 9,
        items: [{ canonicalId: 'my-cli', name: 'My CLI', actionType: 'installable_tool', summary: 'Harika araç' }],
      }),
      'utf8'
    );

    const noInstalled = await askLibraryChat({
      messages: [{ role: 'user', content: 'Kurulu araçlar?' }],
      scope: 'installed',
      reportsDir,
      runner: async () => {
        runnerCalled = true;
        return { reply: 'nope', referencedItems: [] };
      },
    });
    assert.equal(runnerCalled, false);
    assert.equal(noInstalled.scannedCount, 0);
    assert.match(noInstalled.reply, /Sadece Kurulu/);

    // Valid query with profile & focused tool invokes runner with sliced messages
    const profilePath = path.join(dir, 'profile.md');
    fs.writeFileSync(profilePath, '# Profil\nWindows 11 + Node 24', 'utf8');

    const twelveMsgs = Array.from({ length: 12 }, (_, idx) => ({
      role: idx % 2 === 0 ? 'user' : 'assistant',
      content: `Mesaj ${idx + 1}`,
    }));

    let capturedPayload = null;
    const answered = await askLibraryChat({
      messages: twelveMsgs,
      scope: 'all',
      focusedCanonicalId: 'my-cli',
      reportsDir,
      profilePath,
      runner: async (payload) => {
        capturedPayload = payload;
        return {
          reply: 'My CLI senin için uygun.',
          referencedItems: [{ canonicalId: 'my-cli', name: 'My CLI', reportId: 'rep_10' }],
        };
      },
    });

    assert.equal(answered.scannedCount, 1);
    assert.equal(answered.scope, 'all');
    assert.equal(capturedPayload.messages.length, 10);
    assert.equal(capturedPayload.messages[0].content, 'Mesaj 3');

    const prompt = buildLibraryChatPrompt(capturedPayload);
    assert.match(prompt, /KULLANICININ ŞU AN ARŞİVDE İNCELEDİĞİ/);
    assert.match(prompt, /Windows 11 \+ Node 24/);
    assert.match(prompt, /Mesaj 12/);
    assert.doesNotMatch(prompt, /Mesaj 1\n/);
  });
});
