// Reads the Knownsite tool facts API (knownsite.dev/api/v1): the index, one JSON file per tool, and
// one per category. Responses are cached in memory; the data changes at most a few times a month.

export const DEFAULT_API = 'https://knownsite.dev/api/v1';
const HOUR = 3600_000;

/** File name for a tool key: host#category becomes host_category, as on the server. */
export const fileKey = (key) => key.replace('#', '_');

/** "https://www.HelpScout.com/pricing" -> "helpscout.com"; plain names are just lowercased. */
export const normalize = (s) => String(s).trim().toLowerCase()
  .replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/[/?#].*$/, '');

export function createClient({ api = process.env.KNOWNSITE_API || DEFAULT_API, fetchImpl = fetch, ttlMs = HOUR, now = Date.now, userAgent = 'knownsite-mcp' } = {}) {
  const base = api.replace(/\/$/, '');
  const cache = new Map();

  async function get(path) {
    const hit = cache.get(path);
    if (hit && now() - hit.at < ttlMs) return hit.value;
    const res = await fetchImpl(`${base}${path}`, { headers: { accept: 'application/json', 'user-agent': userAgent } });
    if (!res.ok) throw new Error(`Knownsite API returned ${res.status} for ${path}`);
    const value = await res.json();
    cache.set(path, { at: now(), value });
    return value;
  }

  const index = () => get('/index.json');

  /**
   * Finds a tool by key, host, URL or name. Returns { tool } for one match, else { candidates }
   * (empty when nothing matches). Only keys from the index ever reach a URL.
   */
  async function resolve(query) {
    const { tools } = await index();
    const q = normalize(query);
    const host = (k) => k.split('#')[0];
    const exact = tools.filter((t) => t.key === q || host(t.key) === q || t.name.toLowerCase() === q);
    if (exact.length === 1) return { tool: exact[0] };
    if (exact.length > 1) return { candidates: exact };
    const loose = tools.filter((t) => t.key.includes(q) || t.name.toLowerCase().includes(q));
    return loose.length === 1 ? { tool: loose[0] } : { candidates: loose };
  }

  const toolUrl = (key) => `${base}/tools/${fileKey(key)}.json`;
  const tool = (key) => get(`/tools/${fileKey(key)}.json`);

  return { index, resolve, tool, toolUrl };
}
