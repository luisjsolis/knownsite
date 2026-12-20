// `knownsite notify`: run once the deploy is live. Reads the change list that `knownsite build` published,
// pushes it to IndexNow and any Knownsite receivers, and returns a per-engine report. SPEC.md §5.
import { PATHS, PROTOCOL_VERSION } from './build.js';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { signObject } from './sign.js';

/**
 * Experiment hold-out (config "notify": { "holdout": 0.5, "salt": "exp1" }): a fixed share of new or
 * changed pages is deliberately not announced, so `knownsite report` can compare how fast crawlers
 * come back to announced vs held-back pages. Bucketing is by URL hash, so a page stays in the same
 * group across deploys. Removals are always announced. Held-back pages stay in the sitemap.
 */
export function isHeldOut(url, { holdout = 0, salt = '' } = {}) {
  if (!(holdout > 0)) return false;
  const n = createHash('sha256').update(`${salt}|${url}`).digest().readUInt32BE(0) / 0x100000000;
  return n < Math.min(holdout, 1);
}

const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';
const INDEXNOW_BATCH = 10_000;
const INDEXNOW_STATUS = {
  200: 'accepted',
  202: 'accepted (key validation pending)',
  400: 'bad request',
  403: 'key not valid (is the key file live?)',
  422: 'URLs do not belong to host',
  429: 'rate limited',
};
// Engines IndexNow fans out to; one ping covers all of them.
export const INDEXNOW_ENGINES = ['Bing', 'Yandex', 'Naver', 'Seznam', 'Yep'];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * The deploy the local build just made (last-deploy.json in the build output: outDir for static sites,
 * public/ in Next.js server mode), if it is for this site and recent. notify waits for the live site to
 * serve exactly this deploy: right after a deploy, hosts and CDNs often still serve the previous
 * last-deploy.json, and announcing that one sends the previous deploy's pages and skips this one's.
 */
export async function localLastDeploy(cwd, config, { now = Date.now(), maxAgeHours = 24 } = {}) {
  let best = null;
  for (const dir of new Set([config.outDir ?? 'out', config.publicDir ?? 'public'])) {
    try {
      const info = JSON.parse(await readFile(path.resolve(cwd, dir, PATHS.lastDeploy), 'utf8'));
      const at = Date.parse(info.deploy?.at);
      if (info.site !== config.site || !info.deploy?.id || !(now - at < maxAgeHours * 3600_000)) continue;
      if (!best || at > Date.parse(best.deploy.at)) best = info;
    } catch { /* no build output here */ }
  }
  return best;
}

/** Fetch last-deploy.json from the live site; optionally wait until it reports `expectDeploy`. */
export async function fetchLastDeploy(site, { expectDeploy, waitSeconds = 0, pollMs = 3000, fetchImpl = fetch } = {}) {
  const deadline = Date.now() + waitSeconds * 1000;
  for (let attempt = 0; ; attempt++) {
    let info;
    try {
      // The query string keeps CDNs from answering with a copy cached before this deploy.
      const res = await fetchImpl(`${site}/${PATHS.lastDeploy}?t=${Date.now()}-${attempt}`, {
        headers: { 'cache-control': 'no-cache' },
        signal: AbortSignal.timeout(10_000),
      });
      if (res.ok) info = await res.json();
    } catch {
      // fall through to retry
    }
    if (info && (!expectDeploy || info.deploy?.id === expectDeploy)) return info;
    if (Date.now() >= deadline) {
      throw new Error(
        info
          ? `Live site still serves deploy ${info.deploy?.id}, not ${expectDeploy} (your build). Nothing was sent. `
            + 'If the deploy has finished, run `knownsite notify --wait 300` to wait longer.'
          : `Could not read ${site}/${PATHS.lastDeploy}. Has \`knownsite build\` output been deployed?`,
      );
    }
    await sleep(pollMs);
  }
}

async function pingIndexNow({ site, key, urls, fetchImpl }) {
  const host = new URL(site).host;
  const results = [];
  for (let i = 0; i < urls.length; i += INDEXNOW_BATCH) {
    const urlList = urls.slice(i, i + INDEXNOW_BATCH);
    try {
      const res = await fetchImpl(INDEXNOW_ENDPOINT, {
        method: 'POST',
        headers: { 'content-type': 'application/json; charset=utf-8' },
        body: JSON.stringify({ host, key, keyLocation: `${site}/${key}.txt`, urlList }),
        signal: AbortSignal.timeout(15_000),
      });
      results.push({ ok: res.status === 200 || res.status === 202, status: res.status,
        detail: INDEXNOW_STATUS[res.status] ?? res.statusText });
    } catch (err) {
      results.push({ ok: false, status: 0, detail: err.message });
    }
  }
  return results.every((r) => r.ok)
    ? { ok: true, status: results.at(-1).status, detail: results.at(-1).detail }
    : results.find((r) => !r.ok);
}

async function pingReceiver({ receiver, payload, fetchImpl }) {
  const url = `${receiver.replace(/\/$/, '')}/knownsite/notify`;
  try {
    const res = await fetchImpl(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15_000),
    });
    return { ok: res.status === 202 || res.ok, status: res.status, detail: res.statusText };
  } catch (err) {
    return { ok: false, status: 0, detail: err.message };
  }
}

/**
 * @returns {Promise<{site, deploy, changes, engines: Array<{engine, via, ok, status, detail}>}>}
 */
export async function notify({ config, privateKey, expectDeploy, waitSeconds = 0, pollMs, dryRun = false, fetchImpl = fetch }) {
  const info = await fetchLastDeploy(config.site, { expectDeploy, waitSeconds, pollMs, fetchImpl });
  const at = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  const { changes, deploy } = info;
  // IndexNow rejects a whole batch if any URL is on another host, so send only this site's URLs.
  const own = (u) => { try { return new URL(u).host === new URL(config.site).host; } catch { return false; } };
  const exp = config.notify ?? {};
  const changed = [...changes.added, ...changes.updated].filter(own);
  const heldOut = changed.filter((u) => isHeldOut(u, exp));
  const urls = [...changed.filter((u) => !heldOut.includes(u)), ...changes.removed.filter(own)];
  const engines = [];
  const add = (engine, via, result) => engines.push({ engine, via, ...result });

  if (urls.length === 0) {
    return { site: config.site, at, deploy, changes, engines, heldOut,
      note: heldOut.length ? `All ${heldOut.length} changed pages held out (experiment); nothing sent.` : 'No content changes in this deploy; nothing sent.' };
  }

  if (!config.indexnow?.key) {
    add(INDEXNOW_ENGINES.join(', '), 'IndexNow', { ok: false, status: 0, detail: 'skipped: no indexnow.key in knownsite.config.json' });
  } else if (dryRun) {
    add(INDEXNOW_ENGINES.join(', '), 'IndexNow', { ok: true, status: 0, detail: `dry run: would send ${urls.length} URLs` });
  } else {
    add(INDEXNOW_ENGINES.join(', '), 'IndexNow', await pingIndexNow({ site: config.site, key: config.indexnow.key, urls, fetchImpl }));
  }

  // Google does not support IndexNow and retired sitemap pings in 2023. Its Indexing API is limited
  // to job postings and livestreams. The sitemap is discoverable via robots.txt; Search Console
  // submission is a one-time manual step until Google offers an open push mechanism.
  add('Google', 'sitemap (robots.txt)', {
    ok: null, status: 0,
    detail: `manual, one time: submit ${config.site}/sitemap.xml in Google Search Console`,
  });

  const payload = { knownsite: PROTOCOL_VERSION, site: config.site, deploy, changes, records: `${config.site}/${PATHS.records}` };
  const signed = privateKey ? signObject(payload, privateKey, config.keys[0].kid) : payload;
  for (const receiver of config.receivers) {
    add(receiver, privateKey ? 'Knownsite (signed)' : 'Knownsite (unsigned)',
      dryRun ? { ok: true, status: 0, detail: 'dry run' } : await pingReceiver({ receiver, payload: signed, fetchImpl }));
  }

  return { site: config.site, at, deploy, changes, engines, heldOut };
}
