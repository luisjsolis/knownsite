// Crawler visits and AI-answer referrals, recorded at request time.
//
// Crawlers don't run JavaScript, so analytics scripts never see them; request-time code (a
// Next.js proxy, a server, an edge function) is the only place they show up. This module is
// framework-agnostic: it takes a standard Request (or anything with url, method, headers) and
// hands one event per interesting request to a sink you choose.
//
// "Verified" means the request came from the operator's published IP ranges. Anyone can put
// "OAI-SearchBot" in a User-Agent, so unverified events are claims, not visits. Operators that
// publish no list (Anthropic, Apple, DuckDuckGo) stay verified = null (can't tell).
//
// Privacy: referral events are people. They never carry an IP or a User-Agent, only the AI
// assistant they came from and the page. Crawler events keep the IP: it is the bot's, and it is
// what verification rests on.
import { appendFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { classifyVisit, visitEvent } from './agents.js';

export { BOTS, AI_REFERRERS, verifyBotIp, clientIp, classifyVisit, visitEvent } from './agents.js';

/**
 * Record a request if it is a crawler visit or an AI referral. Never throws: logging must not
 * break a page. Returns a promise (hand it to waitUntil) or null when there is nothing to record.
 */
export function recordVisit(request, { sink = consoleSink(), ip, verify, fetchImpl } = {}) {
  if (!classifyVisit(request)) return null;
  return (async () => {
    try {
      const event = await visitEvent(request, { ip, verify, fetchImpl });
      if (event) await sink(event);
    } catch {
      // swallow: a logging failure must never surface to the visitor
    }
  })();
}

// ---- sinks: where events go. Any async function (event) => void works.

/** One JSON line per event on stdout (shows up in Vercel / Cloud Run / server logs). */
export function consoleSink(log = console.log) {
  return async (event) => log(JSON.stringify({ knownsite_visit: event }));
}

/** POST each event as JSON, e.g. to a Supabase table: httpSink(`${url}/rest/v1/visits`, { headers }). */
export function httpSink(url, { headers = {}, fetchImpl = fetch } = {}) {
  return async (event) => {
    await fetchImpl(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', prefer: 'return=minimal', ...headers },
      body: JSON.stringify(event),
      signal: AbortSignal.timeout(5000),
    });
  };
}

/** Send events to a Knownsite collector (see `knownsite connect`), with the site's write-only token. */
export function collectorSink(url = process.env.KNOWNSITE_COLLECTOR, token = process.env.KNOWNSITE_INGEST_TOKEN, { fetchImpl = fetch } = {}) {
  if (!url || !token) throw new Error('collectorSink needs KNOWNSITE_COLLECTOR and KNOWNSITE_INGEST_TOKEN');
  return httpSink(`${url.replace(/\/$/, '')}/v1/visits`, { headers: { authorization: `Bearer ${token}` }, fetchImpl });
}

/** Default sink: the collector when it is configured in the environment, else console JSON lines. */
export function defaultSink() {
  return process.env.KNOWNSITE_COLLECTOR && process.env.KNOWNSITE_INGEST_TOKEN ? collectorSink() : consoleSink();
}

/** Append JSON lines to a file (a long-running Node server or local testing). */
export function fileSink(file) {
  return async (event) => {
    await mkdir(path.dirname(file), { recursive: true });
    await appendFile(file, `${JSON.stringify(event)}\n`);
  };
}

/** Parse stored events: a JSON array, JSON lines, or log lines containing {"knownsite_visit": ...}. */
export function parseVisits(text) {
  const trimmed = text.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith('[')) return JSON.parse(trimmed);
  const out = [];
  for (const line of trimmed.split('\n')) {
    const i = line.indexOf('{');
    if (i < 0) continue;
    try {
      const obj = JSON.parse(line.slice(i));
      const ev = obj.knownsite_visit ?? obj;
      if (ev && ev.kind && ev.at) out.push(ev);
    } catch {
      // not an event line
    }
  }
  return out;
}
