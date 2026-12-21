// Crawler and AI-referral classification, shared by the request-time logger (visits.js), log
// parsing (logs.js) and Knownsite Edge (a Cloudflare Worker). Plain JavaScript with no Node APIs, so
// it runs anywhere a standard fetch/Request exists. See visits.js for what "verified" means.

// Order matters: first match wins (Google's other agents also contain "Googlebot").
export const BOTS = [
  { name: 'OAI-SearchBot', company: 'OpenAI', purpose: 'search', ips: 'https://openai.com/searchbot.json' },
  { name: 'ChatGPT-User', company: 'OpenAI', purpose: 'user', ips: 'https://openai.com/chatgpt-user.json' },
  { name: 'GPTBot', company: 'OpenAI', purpose: 'training', ips: 'https://openai.com/gptbot.json' },
  { name: 'Claude-SearchBot', company: 'Anthropic', purpose: 'search' },
  { name: 'Claude-User', company: 'Anthropic', purpose: 'user' },
  { name: 'ClaudeBot', company: 'Anthropic', purpose: 'training' },
  { name: 'PerplexityBot', company: 'Perplexity', purpose: 'search', ips: 'https://www.perplexity.ai/perplexitybot.json' },
  { name: 'Perplexity-User', company: 'Perplexity', purpose: 'user', ips: 'https://www.perplexity.ai/perplexity-user.json' },
  { name: 'Googlebot', company: 'Google', purpose: 'search', ips: 'https://developers.google.com/static/search/apis/ipranges/googlebot.json' },
  { name: 'bingbot', company: 'Microsoft', purpose: 'search', ips: 'https://www.bing.com/toolbox/bingbot.json' },
  // Yandex receives IndexNow pings. It publishes no IP list (verify by reverse DNS: *.yandex.ru/.net/.com), so verified is null.
  { name: 'YandexBot', company: 'Yandex', purpose: 'search' },
  { name: 'Applebot', company: 'Apple', purpose: 'search' },
  { name: 'DuckAssistBot', company: 'DuckDuckGo', purpose: 'user' },
  { name: 'meta-externalagent', company: 'Meta', purpose: 'training' },
  { name: 'Amazonbot', company: 'Amazon', purpose: 'search' },
  { name: 'CCBot', company: 'Common Crawl', purpose: 'training' },
];

// People clicking through from an AI answer: Referer host, or ?utm_source= (ChatGPT adds
// utm_source=chatgpt.com to links it cites).
export const AI_REFERRERS = {
  'chatgpt.com': 'ChatGPT',
  'chat.openai.com': 'ChatGPT',
  'claude.ai': 'Claude',
  'perplexity.ai': 'Perplexity',
  'gemini.google.com': 'Gemini',
  'copilot.microsoft.com': 'Copilot',
};

const RANGES_TTL_MS = 24 * 3600_000;
const rangeCache = new Map();

function headerOf(headers, name) {
  if (!headers) return null;
  if (typeof headers.get === 'function') return headers.get(name);
  const v = headers[name] ?? headers[name.toLowerCase()];
  return Array.isArray(v) ? v[0] : v ?? null;
}

function loadRanges(url, fetchImpl) {
  const hit = rangeCache.get(url);
  if (hit && Date.now() - hit.at < RANGES_TTL_MS) return hit.list;
  const list = fetchImpl(url, { signal: AbortSignal.timeout(5000) })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
    .then((j) => {
      const ranges = [];
      for (const p of j.prefixes ?? []) {
        const r = parseCidr(p.ipv4Prefix ?? p.ipv6Prefix ?? '');
        if (r) ranges.push(r);
      }
      return ranges;
    })
    .catch(() => {
      rangeCache.delete(url); // retry on the next visit instead of caching the failure
      return null;
    });
  rangeCache.set(url, { at: Date.now(), list });
  return list;
}

/** true/false if the operator publishes IP ranges and we could load them; null = can't tell. */
export async function verifyBotIp(bot, ip, fetchImpl = fetch) {
  if (!bot?.ips || !ip) return null;
  const addr = parseIp(ip);
  if (!addr) return null;
  const ranges = await loadRanges(bot.ips, fetchImpl);
  return ranges ? ipInRanges(addr, ranges) : null;
}

/** Client IP from the usual proxy headers (Vercel sets x-real-ip; most CDNs x-forwarded-for). */
export function clientIp(headers) {
  return headerOf(headers, 'x-real-ip') ?? headerOf(headers, 'x-forwarded-for')?.split(',')[0].trim() ?? null;
}

function referrerName(host) {
  if (!host) return null;
  host = host.toLowerCase().replace(/^www\./, '');
  for (const [h, name] of Object.entries(AI_REFERRERS)) if (host === h || host.endsWith(`.${h}`)) return name;
  return null;
}

/**
 * Classify one request. Returns null for ordinary traffic, otherwise
 * { kind: 'crawler', bot } or { kind: 'referral', source }.
 */
export function classifyVisit({ url, method = 'GET', headers }) {
  if (method !== 'GET' && method !== 'HEAD') return null;
  const ua = (headerOf(headers, 'user-agent') ?? '').toLowerCase();
  const bot = BOTS.find((b) => ua.includes(b.name.toLowerCase()));
  if (bot) return { kind: 'crawler', bot };
  let u;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  const utm = u.searchParams.get('utm_source');
  let source = referrerName(utm);
  if (!source) {
    const ref = headerOf(headers, 'referer');
    try {
      source = ref ? referrerName(new URL(ref).hostname) : null;
    } catch {
      source = null;
    }
  }
  return source ? { kind: 'referral', source } : null;
}

/**
 * Build the event to store, or null. Field names match a simple SQL table
 * (at, kind, agent, company, purpose, path, verified, ip, user_agent).
 */
export async function visitEvent(request, { ip, now = new Date(), verify = true, fetchImpl = fetch } = {}) {
  const c = classifyVisit(request);
  if (!c) return null;
  const pathname = new URL(request.url).pathname.slice(0, 500);
  const at = now.toISOString();
  if (c.kind === 'referral') {
    return { at, kind: 'referral', agent: c.source, company: null, purpose: 'referral', path: pathname,
      verified: null, ip: null, user_agent: null };
  }
  const addr = ip ?? clientIp(request.headers);
  return {
    at, kind: 'crawler', agent: c.bot.name, company: c.bot.company, purpose: c.bot.purpose, path: pathname,
    verified: verify ? await verifyBotIp(c.bot, addr, fetchImpl) : null,
    ip: addr, user_agent: (headerOf(request.headers, 'user-agent') ?? '').slice(0, 500),
  };
}

// ---- IP ranges in plain JavaScript (no node:net), so this module also runs in Workers and browsers.

/** "1.2.3.4" or an IPv6 address -> { v: 4|6, n: BigInt }, or null. */
export function parseIp(s) {
  if (typeof s !== 'string') return null;
  s = s.trim().replace(/^\[|\]$/g, '');
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(s)) {
    const parts = s.split('.').map(Number);
    if (parts.some((p) => p > 255)) return null;
    return { v: 4, n: parts.reduce((acc, p) => (acc << 8n) | BigInt(p), 0n) };
  }
  if (!s.includes(':') || /[^0-9a-f:.]/i.test(s)) return null;
  let tail = [];
  const v4 = /(\d{1,3}(\.\d{1,3}){3})$/.exec(s);
  if (v4) {
    const p = parseIp(v4[1]);
    if (!p) return null;
    tail = [Number(p.n >> 16n), Number(p.n & 0xffffn)].map((x) => x.toString(16));
    s = s.slice(0, -v4[1].length) + '0:0';
  }
  const halves = s.split('::');
  if (halves.length > 2) return null;
  const head = halves[0] ? halves[0].split(':') : [];
  const rest = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
  const fill = halves.length === 2 ? 8 - head.length - rest.length : 0;
  let groups = [...head, ...Array(Math.max(fill, 0)).fill('0'), ...rest];
  if (v4) groups = [...groups.slice(0, -2), ...tail];
  if (groups.length !== 8 || groups.some((g) => !/^[0-9a-f]{1,4}$/i.test(g))) return null;
  return { v: 6, n: groups.reduce((acc, g) => (acc << 16n) | BigInt(parseInt(g, 16)), 0n) };
}

/** "1.2.3.0/24" -> { v, net, bits }, or null. */
export function parseCidr(cidr) {
  const [addr, b] = String(cidr).split('/');
  const ip = parseIp(addr);
  if (!ip) return null;
  const size = ip.v === 4 ? 32 : 128;
  const bits = b === undefined ? size : Number(b);
  if (!Number.isInteger(bits) || bits < 0 || bits > size) return null;
  const shift = BigInt(size - bits);
  return { v: ip.v, net: (ip.n >> shift) << shift, bits };
}

export function ipInRanges(ip, ranges) {
  return ranges.some((r) => {
    if (r.v !== ip.v) return false;
    const shift = BigInt((ip.v === 4 ? 32 : 128) - r.bits);
    return (ip.n >> shift) << shift === r.net;
  });
}
