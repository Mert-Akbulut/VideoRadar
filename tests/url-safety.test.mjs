import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assertPublicHttpUrl,
  fetchWithSafeRedirects,
  isBlockedIp,
  UrlSafetyError,
  validatePublicHttpUrlSync,
} from '../scripts/lib/url-safety.mjs';

const PUBLIC_LOOKUP = async () => [{ address: '93.184.216.34', family: 4 }];

test('isBlockedIp blocks loopback, private, link-local, unspecified, and IPv4-mapped IPv6 addresses', () => {
  const blocked = [
    '0.0.0.0',
    '10.0.0.1',
    '100.64.0.1',
    '127.0.0.1',
    '127.255.255.254',
    '169.254.169.254',
    '172.16.0.1',
    '172.31.255.254',
    '192.168.1.1',
    '224.0.0.1',
    '255.255.255.255',
    '::',
    '::1',
    '[::1]',
    '::ffff:127.0.0.1',
    '::ffff:7f00:1',
    '::ffff:10.0.0.5',
    '64:ff9b::127.0.0.1',
    'fc00::1',
    'fd12:3456::1',
    'fe80::1',
    'fe80::1%eth0',
    'ff02::1',
    '2001:db8::1',
  ];

  for (const ip of blocked) {
    assert.equal(isBlockedIp(ip), true, `Expected ${ip} to be blocked`);
  }

  const allowed = ['1.1.1.1', '8.8.8.8', '93.184.216.34', '2606:2800:220:1:248:1893:25c8:1946'];
  for (const ip of allowed) {
    assert.equal(isBlockedIp(ip), false, `Expected ${ip} to be allowed`);
  }
});

test('validatePublicHttpUrlSync rejects non-http schemes, localhost, local domains, and private IP literals', () => {
  const invalidSchemeOrSyntax = ['not-a-url', 'javascript:alert(1)', 'file:///etc/passwd', 'ftp://example.com/a'];
  for (const raw of invalidSchemeOrSyntax) {
    assert.throws(
      () => validatePublicHttpUrlSync(raw),
      (err) => err instanceof UrlSafetyError && err.code === 'INVALID_URL',
      `Expected INVALID_URL for ${raw}`
    );
  }

  const blockedHosts = [
    'http://localhost/api',
    'http://localhost./api',
    'http://sub.localhost/test',
    'http://printer.local/status',
    'http://127.0.0.1:3050/',
    'http://0.0.0.0/',
    'http://10.0.0.1/',
    'http://172.16.0.1/',
    'http://192.168.1.1/',
    'http://169.254.169.254/latest/meta-data/',
    'http://[::1]/',
    'http://[::ffff:127.0.0.1]/',
    'http://[fc00::1]/',
    'http://[fe80::1]/',
  ];
  for (const raw of blockedHosts) {
    assert.throws(
      () => validatePublicHttpUrlSync(raw),
      (err) => err instanceof UrlSafetyError && err.code === 'BLOCKED_HOST',
      `Expected BLOCKED_HOST for ${raw}`
    );
  }

  const publicIp = validatePublicHttpUrlSync('https://93.184.216.34/article');
  assert.equal(publicIp.isIpLiteral, true);
  assert.equal(publicIp.hostname, '93.184.216.34');

  const publicDomain = validatePublicHttpUrlSync('https://example.com/news');
  assert.equal(publicDomain.isIpLiteral, false);
  assert.equal(publicDomain.hostname, 'example.com');
});

test('assertPublicHttpUrl validates all DNS lookup records and handles DNS errors cleanly', async () => {
  const ok = await assertPublicHttpUrl('https://example.com/post', {
    lookup: PUBLIC_LOOKUP,
  });
  assert.deepEqual(ok.addresses, ['93.184.216.34']);

  await assert.rejects(
    () =>
      assertPublicHttpUrl('https://rebind.example/test', {
        lookup: async () => [
          { address: '93.184.216.34', family: 4 },
          { address: '192.168.1.50', family: 4 },
        ],
      }),
    (err) => err instanceof UrlSafetyError && err.code === 'BLOCKED_HOST'
  );

  await assert.rejects(
    () =>
      assertPublicHttpUrl('https://mapped.example/test', {
        lookup: async () => [{ address: '::ffff:127.0.0.1', family: 6 }],
      }),
    (err) => err instanceof UrlSafetyError && err.code === 'BLOCKED_HOST'
  );

  await assert.rejects(
    () =>
      assertPublicHttpUrl('https://offline.example/test', {
        lookup: async () => {
          throw Object.assign(new Error('ENOTFOUND'), { code: 'ENOTFOUND' });
        },
      }),
    (err) => err instanceof UrlSafetyError && err.code === 'DNS_LOOKUP_FAILED'
  );

  await assert.rejects(
    () =>
      assertPublicHttpUrl('https://empty.example/test', {
        lookup: async () => [],
      }),
    (err) => err instanceof UrlSafetyError && err.code === 'DNS_LOOKUP_FAILED'
  );
});

test('fetchWithSafeRedirects blocks 3xx redirects to private/loopback targets without following them', async () => {
  const called = [];
  await assert.rejects(
    () =>
      fetchWithSafeRedirects(
        'https://public.example/start',
        {},
        {
          lookup: PUBLIC_LOOKUP,
          fetchImpl: async (url) => {
            called.push(url);
            return new Response(null, {
              status: 302,
              headers: { location: 'http://127.0.0.1:3050/api/overview' },
            });
          },
        }
      ),
    (err) => err instanceof UrlSafetyError && err.code === 'BLOCKED_HOST'
  );
  assert.deepEqual(called, ['https://public.example/start']);

  const calledMeta = [];
  await assert.rejects(
    () =>
      fetchWithSafeRedirects(
        'https://public.example/meta',
        {},
        {
          lookup: async (host) =>
            host === 'internal.example'
              ? [{ address: '169.254.169.254', family: 4 }]
              : [{ address: '93.184.216.34', family: 4 }],
          fetchImpl: async (url) => {
            calledMeta.push(url);
            return new Response(null, {
              status: 301,
              headers: { location: 'https://internal.example/latest/meta-data/' },
            });
          },
        }
      ),
    (err) => err instanceof UrlSafetyError && err.code === 'BLOCKED_HOST'
  );
  assert.deepEqual(calledMeta, ['https://public.example/meta']);
});

test('fetchWithSafeRedirects resolves relative redirects, strips cross-origin auth headers, and enforces loop/hop limits', async () => {
  const seenRequests = [];
  const { response, finalUrl } = await fetchWithSafeRedirects(
    'https://origin-a.example/old',
    {
      method: 'POST',
      headers: {
        Authorization: 'Bearer secret-token',
        Cookie: 'sid=123',
        'X-Custom': 'keep',
      },
      body: 'payload',
    },
    {
      lookup: PUBLIC_LOOKUP,
      fetchImpl: async (url, opts) => {
        seenRequests.push({ url, method: opts.method, headers: new Headers(opts.headers) });
        if (url === 'https://origin-a.example/old') {
          return new Response(null, { status: 303, headers: { location: '/relative-hop' } });
        }
        if (url === 'https://origin-a.example/relative-hop') {
          return new Response(null, { status: 302, headers: { location: 'https://origin-b.example/final' } });
        }
        return new Response('ok', { status: 200 });
      },
    }
  );

  assert.equal(response.status, 200);
  assert.equal(finalUrl, 'https://origin-b.example/final');
  assert.equal(seenRequests.length, 3);
  assert.equal(seenRequests[1].method, 'GET');
  assert.equal(seenRequests[2].headers.get('authorization'), null);
  assert.equal(seenRequests[2].headers.get('cookie'), null);
  assert.equal(seenRequests[2].headers.get('x-custom'), 'keep');

  await assert.rejects(
    () =>
      fetchWithSafeRedirects(
        'https://public.example/a',
        {},
        {
          lookup: PUBLIC_LOOKUP,
          fetchImpl: async (url) =>
            new Response(null, {
              status: 302,
              headers: { location: url.endsWith('/a') ? '/b' : '/a' },
            }),
        }
      ),
    (err) => err instanceof UrlSafetyError && err.code === 'REDIRECT_LOOP'
  );

  let hop = 0;
  await assert.rejects(
    () =>
      fetchWithSafeRedirects(
        'https://public.example/h0',
        {},
        {
          maxRedirects: 2,
          lookup: PUBLIC_LOOKUP,
          fetchImpl: async () => {
            hop += 1;
            return new Response(null, { status: 302, headers: { location: `/h${hop}` } });
          },
        }
      ),
    (err) => err instanceof UrlSafetyError && err.code === 'REDIRECT_LIMIT'
  );
});
