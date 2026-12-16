import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadConfig, loadEnvFile, parseEnvContent } from '../scripts/lib/config.mjs';

function withTempDir(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'videoradar-config-test-'));
  try {
    return fn(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test('parseEnvContent handles comments, blank lines, quotes, escapes, export prefix, and unsafe keys', () => {
  const raw = [
    '\uFEFF# Full-line comment',
    '   # Indented comment',
    '',
    'HOST=127.0.0.1 # inline comment',
    'PORT=4050',
    'URL_WITH_HASH=https://example.com/path#section',
    'URL_WITH_COMMENT=https://example.com/path#section # trailing comment',
    'EQUALS_VALUE=a=b=c',
    "SINGLE_QUOTED='hello # world \\n literal' # comment",
    'DOUBLE_QUOTED="line1\\nline2\\t\\"quoted\\" # kept" # comment',
    'export EXPORTED_KEY=exported_val',
    'EMPTY_VAL=',
    'COMMENT_ONLY_VAL= # empty with comment',
    '123_INVALID=nope',
    'NO_EQUALS_LINE',
    '__proto__=polluted',
    'constructor=polluted',
    'prototype=polluted',
  ].join('\r\n');

  const parsed = parseEnvContent(raw);

  assert.equal(parsed.HOST, '127.0.0.1');
  assert.equal(parsed.PORT, '4050');
  assert.equal(parsed.URL_WITH_HASH, 'https://example.com/path#section');
  assert.equal(parsed.URL_WITH_COMMENT, 'https://example.com/path#section');
  assert.equal(parsed.EQUALS_VALUE, 'a=b=c');
  assert.equal(parsed.SINGLE_QUOTED, 'hello # world \\n literal');
  assert.equal(parsed.DOUBLE_QUOTED, 'line1\nline2\t"quoted" # kept');
  assert.equal(parsed.EXPORTED_KEY, 'exported_val');
  assert.equal(parsed.EMPTY_VAL, '');
  assert.equal(parsed.COMMENT_ONLY_VAL, '');
  assert.equal(Object.prototype.hasOwnProperty.call(parsed, '123_INVALID'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(parsed, '__proto__'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(parsed, 'constructor'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(parsed, 'prototype'), false);
});

test('loadEnvFile loads missing keys without overwriting existing env values and succeeds silently when file is absent', () => {
  withTempDir((dir) => {
    const missingPath = path.join(dir, '.env.missing');
    const missingEnv = { EXISTING: 'keep' };
    const missingRes = loadEnvFile(missingPath, missingEnv);
    assert.equal(missingRes.loaded, false);
    assert.deepEqual(missingRes.appliedKeys, []);
    assert.deepEqual(missingEnv, { EXISTING: 'keep' });

    const envPath = path.join(dir, '.env');
    fs.writeFileSync(
      envPath,
      [
        '# VideoRadar test env',
        'HOST=0.0.0.0',
        'PORT=4100',
        'EMPTY_EXISTING=should-not-overwrite',
        'VIDEORADAR_ASR_API_KEY="secret-from-dotenv"',
      ].join('\n'),
      'utf8'
    );

    const targetEnv = {
      PORT: '9999',
      EMPTY_EXISTING: '',
    };

    const res = loadEnvFile(envPath, targetEnv);
    assert.equal(res.loaded, true);
    assert.equal(targetEnv.HOST, '0.0.0.0');
    assert.equal(targetEnv.PORT, '9999');
    assert.equal(targetEnv.EMPTY_EXISTING, '');
    assert.equal(targetEnv.VIDEORADAR_ASR_API_KEY, 'secret-from-dotenv');
    assert.deepEqual(res.appliedKeys.sort(), ['HOST', 'VIDEORADAR_ASR_API_KEY']);
  });
});

test('loadEnvFile respects real process.env precedence without overwriting existing shell variables', () => {
  withTempDir((dir) => {
    const envPath = path.join(dir, '.env');
    const kExisting = 'VIDEORADAR_TEST_EXISTING_SHELL_VAR';
    const kFresh = 'VIDEORADAR_TEST_DOTENV_ONLY_VAR';
    fs.writeFileSync(envPath, `${kExisting}=from_dotenv\n${kFresh}=loaded_from_dotenv\n`, 'utf8');

    const prevExisting = process.env[kExisting];
    const prevFresh = process.env[kFresh];
    process.env[kExisting] = 'from_shell';
    delete process.env[kFresh];

    try {
      const res = loadEnvFile(envPath, process.env);
      assert.equal(res.loaded, true);
      assert.equal(process.env[kExisting], 'from_shell');
      assert.equal(process.env[kFresh], 'loaded_from_dotenv');
      assert.deepEqual(res.appliedKeys, [kFresh]);
    } finally {
      if (prevExisting === undefined) delete process.env[kExisting];
      else process.env[kExisting] = prevExisting;
      if (prevFresh === undefined) delete process.env[kFresh];
      else process.env[kFresh] = prevFresh;
    }
  });
});

test('loadConfig propagates VIDEORADAR_ASR_MODEL to both local and openai-compatible ASR while keeping priority order', () => {
  withTempDir((dir) => {
    // 1. No .env and no VIDEORADAR_ASR_MODEL: openai-compatible keeps its own default model
    const missingEnvPath = path.join(dir, 'nonexistent.env');
    const cfgDefault = loadConfig(
      {},
      {
        envPath: missingEnvPath,
        env: { VIDEORADAR_ASR_PROVIDER: 'openai-compatible' },
      }
    );
    assert.equal(cfgDefault.asr.provider, 'openai-compatible');
    assert.equal(cfgDefault.asr.model, 'ggml-large-v3-turbo-q5_0.bin');
    assert.equal(cfgDefault.asr.providers['openai-compatible'].model, 'whisper-large-v3-turbo');

    // 2. .env sets VIDEORADAR_ASR_MODEL + VIDEORADAR_ASR_BASE_URL + VIDEORADAR_USE_GPU
    const envPath = path.join(dir, '.env');
    fs.writeFileSync(
      envPath,
      [
        'VIDEORADAR_ASR_PROVIDER=openai-compatible',
        'VIDEORADAR_ASR_MODEL=whisper-1',
        'VIDEORADAR_ASR_BASE_URL=https://api.openai.com/v1/audio/transcriptions',
        'VIDEORADAR_USE_GPU=false',
        'VIDEORADAR_ASR_LANGUAGE=tr',
      ].join('\n'),
      'utf8'
    );

    const envFromFile = {};
    const cfgFromDotEnv = loadConfig({}, { envPath, env: envFromFile });
    assert.equal(cfgFromDotEnv.asr.provider, 'openai-compatible');
    assert.equal(cfgFromDotEnv.asr.model, 'whisper-1');
    assert.equal(cfgFromDotEnv.asr.providers['openai-compatible'].model, 'whisper-1');
    assert.equal(
      cfgFromDotEnv.asr.providers['openai-compatible'].baseUrl,
      'https://api.openai.com/v1/audio/transcriptions'
    );
    assert.equal(cfgFromDotEnv.asr.useGpu, false);
    assert.equal(cfgFromDotEnv.asr.language, 'tr');

    // 3. Existing shell env takes precedence over .env
    const envWithShell = {
      VIDEORADAR_ASR_MODEL: 'distil-whisper-large-v3-en',
    };
    const cfgShellWins = loadConfig({}, { envPath, env: envWithShell });
    assert.equal(cfgShellWins.asr.model, 'distil-whisper-large-v3-en');
    assert.equal(cfgShellWins.asr.providers['openai-compatible'].model, 'distil-whisper-large-v3-en');
    assert.equal(cfgShellWins.asr.provider, 'openai-compatible');

    // 4. Explicit overrides take precedence over both .env and shell env
    const cfgOverridesWin = loadConfig(
      {
        asr: {
          providers: {
            'openai-compatible': {
              model: 'explicit-override-model',
            },
          },
        },
      },
      { envPath, env: { VIDEORADAR_ASR_MODEL: 'shell-model' } }
    );
    assert.equal(cfgOverridesWin.asr.model, 'shell-model');
    assert.equal(cfgOverridesWin.asr.providers['openai-compatible'].model, 'explicit-override-model');
  });
});
