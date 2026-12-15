import dns from 'node:dns';
import net from 'node:net';

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

export class UrlSafetyError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = 'UrlSafetyError';
    this.code = code;
    Object.assign(this, details);
  }
}

function stripIpBracketsAndZone(raw) {
  let clean = String(raw || '').trim();
  if (clean.startsWith('[') && clean.endsWith(']')) {
    clean = clean.slice(1, -1);
  }
  const zoneIdx = clean.indexOf('%');
  if (zoneIdx !== -1) {
    clean = clean.slice(0, zoneIdx);
  }
  return clean.toLowerCase();
}

function parseIpv4Octets(ip) {
  const parts = ip.split('.');
  if (parts.length !== 4) return null;
  const nums = parts.map((p) => Number(p));
  if (nums.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return null;
  return nums;
}

function isBlockedIpv4Octets([a, b, c]) {
  if (a === 0) return true; // 0.0.0.0/8 (unspecified / this network)
  if (a === 10) return true; // 10.0.0.0/8 (RFC1918)
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 (CGNAT)
  if (a === 127) return true; // 127.0.0.0/8 (loopback)
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 (link-local / cloud metadata)
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 (RFC1918)
  if (a === 192 && b === 0 && c === 0) return true; // 192.0.0.0/24 (IETF protocol)
  if (a === 192 && b === 0 && c === 2) return true; // 192.0.2.0/24 (TEST-NET-1)
  if (a === 192 && b === 168) return true; // 192.168.0.0/16 (RFC1918)
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15 (benchmark)
  if (a === 198 && b === 51 && c === 100) return true; // 198.51.100.0/24 (TEST-NET-2)
  if (a === 203 && b === 0 && c === 113) return true; // 203.0.113.0/24 (TEST-NET-3)
  if (a >= 224) return true; // 224.0.0.0/4 multicast + 240.0.0.0/4 reserved/broadcast
  return false;
}

function expandIpv6ToGroups(ip) {
  let addr = ip;
  // Convert embedded IPv4 suffix (e.g. ::ffff:127.0.0.1) into two 16-bit hex groups
  const lastColon = addr.lastIndexOf(':');
  if (lastColon !== -1 && addr.slice(lastColon + 1).includes('.')) {
    const octets = parseIpv4Octets(addr.slice(lastColon + 1));
    if (!octets) return null;
    const hi = ((octets[0] << 8) | octets[1]).toString(16);
    const lo = ((octets[2] << 8) | octets[3]).toString(16);
    addr = `${addr.slice(0, lastColon + 1)}${hi}:${lo}`;
  }

  const doubleParts = addr.split('::');
  if (doubleParts.length > 2) return null;

  const left = doubleParts[0] ? doubleParts[0].split(':').filter(Boolean) : [];
  const right = doubleParts.length === 2 && doubleParts[1] ? doubleParts[1].split(':').filter(Boolean) : [];

  let fullStrings;
  if (doubleParts.length === 2) {
    const missing = 8 - (left.length + right.length);
    if (missing < 1) return null;
    fullStrings = [...left, ...Array(missing).fill('0'), ...right];
  } else {
    if (left.length !== 8) return null;
    fullStrings = left;
  }

  const groups = fullStrings.map((g) => parseInt(g, 16));
  if (groups.length !== 8 || groups.some((n) => !Number.isInteger(n) || n < 0 || n > 0xffff)) {
    return null;
  }
  return groups;
}

function isBlockedIpv6Groups(g) {
  const allZeroPrefix5 = g[0] === 0 && g[1] === 0 && g[2] === 0 && g[3] === 0 && g[4] === 0;
  // :: (unspecified) and ::1 (loopback)
  if (allZeroPrefix5 && g[5] === 0 && g[6] === 0 && (g[7] === 0 || g[7] === 1)) {
    return true;
  }
  // ::ffff:0:0/96 (IPv4-mapped IPv6)
  if (allZeroPrefix5 && g[5] === 0xffff) {
    return isBlockedIpv4Octets([g[6] >> 8, g[6] & 0xff, g[7] >> 8, g[7] & 0xff]);
  }
  // ::/96 (deprecated IPv4-compatible IPv6)
  if (allZeroPrefix5 && g[5] === 0) {
    return isBlockedIpv4Octets([g[6] >> 8, g[6] & 0xff, g[7] >> 8, g[7] & 0xff]);
  }
  // 64:ff9b::/96 (NAT64 well-known prefix embedding IPv4)
  if (g[0] === 0x0064 && g[1] === 0xff9b && g[2] === 0 && g[3] === 0 && g[4] === 0 && g[5] === 0) {
    return isBlockedIpv4Octets([g[6] >> 8, g[6] & 0xff, g[7] >> 8, g[7] & 0xff]);
  }
  if ((g[0] & 0xfe00) === 0xfc00) return true; // fc00::/7 (unique local)
  if ((g[0] & 0xffc0) === 0xfe80) return true; // fe80::/10 (link-local)
  if ((g[0] & 0xffc0) === 0xfec0) return true; // fec0::/10 (deprecated site-local)
  if ((g[0] & 0xff00) === 0xff00) return true; // ff00::/8 (multicast)
  if (g[0] === 0x2001 && g[1] === 0x0db8) return true; // 2001:db8::/32 (documentation)
  return false;
}

export function isBlockedIp(rawIp) {
  const clean = stripIpBracketsAndZone(rawIp);
  const family = net.isIP(clean);
  if (family === 4) {
    const octets = parseIpv4Octets(clean);
    return !octets || isBlockedIpv4Octets(octets);
  }
  if (family === 6) {
    const groups = expandIpv6ToGroups(clean);
    return !groups || isBlockedIpv6Groups(groups);
  }
  return false;
}

function isBlockedHostnameLabel(hostname) {
  const normalized = String(hostname || '').trim().toLowerCase().replace(/\.+$/, '');
  if (!normalized) return true;
  if (normalized === 'localhost' || normalized.endsWith('.localhost')) return true;
  if (normalized === 'local' || normalized.endsWith('.local')) return true;
  return false;
}

/**
 * Synchronous URL safety validation (protocol, hostname labels, and IP literals).
 * Throws UrlSafetyError when the URL is malformed or targets a local/private host.
 */
export function validatePublicHttpUrlSync(rawUrl) {
  const input = String(rawUrl || '').trim();
  let parsed;
  try {
    parsed = new URL(input);
  } catch {
    throw new UrlSafetyError('INVALID_URL', 'Geçerli bir http:// veya https:// bağlantısı girin.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new UrlSafetyError('INVALID_URL', 'Yalnızca http:// ve https:// bağlantıları desteklenir.');
  }

  const rawHost = stripIpBracketsAndZone(parsed.hostname);
  if (!rawHost) {
    throw new UrlSafetyError('INVALID_URL', 'Geçerli bir alan adı içeren bağlantı girin.');
  }

  if (isBlockedHostnameLabel(rawHost)) {
    throw new UrlSafetyError(
      'BLOCKED_HOST',
      `Yerel ağ veya localhost adreslerine erişim güvenlik nedeniyle engellendi (${rawHost}).`,
      { hostname: rawHost }
    );
  }

  const ipFamily = net.isIP(rawHost);
  if (ipFamily !== 0) {
    if (isBlockedIp(rawHost)) {
      throw new UrlSafetyError(
        'BLOCKED_HOST',
        `Yerel veya özel ağ IP adresine erişim güvenlik nedeniyle engellendi (${rawHost}).`,
        { hostname: rawHost, ip: rawHost }
      );
    }
    return { url: parsed.href, parsed, hostname: rawHost, isIpLiteral: true };
  }

  return { url: parsed.href, parsed, hostname: rawHost, isIpLiteral: false };
}

/**
 * Full async SSRF validation including DNS resolution checks for all returned A/AAAA records.
 */
export async function assertPublicHttpUrl(rawUrl, { lookup = dns.promises.lookup } = {}) {
  const checked = validatePublicHttpUrlSync(rawUrl);
  if (checked.isIpLiteral) {
    return checked;
  }

  let records;
  try {
    records = await lookup(checked.hostname, { all: true, verbatim: true });
  } catch (err) {
    throw new UrlSafetyError(
      'DNS_LOOKUP_FAILED',
      `Alan adı çözümlenemedi (${checked.hostname}); adresi veya internet bağlantınızı kontrol edin.`,
      { hostname: checked.hostname, cause: err }
    );
  }

  const list = Array.isArray(records) ? records : records ? [records] : [];
  if (list.length === 0) {
    throw new UrlSafetyError(
      'DNS_LOOKUP_FAILED',
      `Alan adı için geçerli bir IP kaydı bulunamadı (${checked.hostname}).`,
      { hostname: checked.hostname }
    );
  }

  for (const rec of list) {
    const ip = typeof rec === 'string' ? rec : rec?.address;
    if (!ip || isBlockedIp(ip)) {
      throw new UrlSafetyError(
        'BLOCKED_HOST',
        `Alan adı yerel veya özel ağ adresine çözümlendiği için engellendi (${checked.hostname}).`,
        { hostname: checked.hostname, ip: ip || null }
      );
    }
  }

  return { ...checked, addresses: list.map((r) => (typeof r === 'string' ? r : r.address)) };
}

function stripCrossOriginHeaders(headers) {
  if (!headers) return headers;
  const cleaned = new Headers(headers);
  cleaned.delete('authorization');
  cleaned.delete('cookie');
  return cleaned;
}

/**
 * Performs an HTTP fetch while manually validating every 3xx redirect target against SSRF rules.
 */
export async function fetchWithSafeRedirects(
  initialUrl,
  fetchOptions = {},
  { maxRedirects = 5, lookup = dns.promises.lookup, fetchImpl = fetch } = {}
) {
  let current = await assertPublicHttpUrl(initialUrl, { lookup });
  let currentUrl = current.url;
  let currentOptions = { ...fetchOptions, redirect: 'manual' };
  const visited = new Set([currentUrl]);

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const response = await fetchImpl(currentUrl, currentOptions);

    if (!REDIRECT_STATUSES.has(response.status)) {
      return { response, finalUrl: currentUrl };
    }

    const location = response.headers?.get?.('location');
    if (!location) {
      return { response, finalUrl: currentUrl };
    }

    // Drain/cancel redirect body before moving on
    try {
      await response.body?.cancel?.();
    } catch {
      // ignore body cancel errors
    }

    if (hop >= maxRedirects) {
      throw new UrlSafetyError(
        'REDIRECT_LIMIT',
        `Çok fazla yönlendirme tespit edildi (en fazla ${maxRedirects} yönlendirme izlenir).`,
        { url: currentUrl }
      );
    }

    let nextRawUrl;
    try {
      nextRawUrl = new URL(location, currentUrl).href;
    } catch {
      throw new UrlSafetyError('INVALID_URL', 'Yönlendirme hedefi geçersiz bir URL içeriyor.');
    }

    const nextChecked = await assertPublicHttpUrl(nextRawUrl, { lookup });
    if (visited.has(nextChecked.url)) {
      throw new UrlSafetyError('REDIRECT_LOOP', 'Yönlendirme döngüsü tespit edildiği için istek durduruldu.', {
        url: nextChecked.url,
      });
    }
    visited.add(nextChecked.url);

    const prevOrigin = new URL(currentUrl).origin;
    const nextOrigin = nextChecked.parsed.origin;
    const nextOptions = { ...currentOptions, redirect: 'manual' };

    if (prevOrigin !== nextOrigin && nextOptions.headers) {
      nextOptions.headers = stripCrossOriginHeaders(nextOptions.headers);
    }
    if (response.status === 303 && nextOptions.method && !['GET', 'HEAD'].includes(nextOptions.method.toUpperCase())) {
      nextOptions.method = 'GET';
      delete nextOptions.body;
    }

    currentUrl = nextChecked.url;
    currentOptions = nextOptions;
  }

  throw new UrlSafetyError(
    'REDIRECT_LIMIT',
    `Çok fazla yönlendirme tespit edildi (en fazla ${maxRedirects} yönlendirme izlenir).`,
    { url: currentUrl }
  );
}
