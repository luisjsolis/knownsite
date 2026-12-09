'use client';

import { useEffect, useState } from 'react';
import { SALES_EMAIL } from '../meta';
import { useTurnstile } from './turnstile';
import NextStep, { SAMPLE_FROM } from './next-step';

type Check = { id: string; group: string; layer?: string; status: 'pass' | 'fail' | 'warn' | 'unknown' | 'na'; message: string; fix?: string | null };
type Crawler = { token: string; who: string; status: Check['status']; message: string };
type Report = {
  url: string; score: number; grade?: string; band: string; critical: string[]; notes?: string[];
  checks: Check[]; crawlers: Crawler[]; training: { token: string; allowed: boolean }[];
  fixes: { fix: string; message?: string }[]; cached?: boolean; access?: 'sample' | 'full';
  // The free sample: the top problems, and how many more the full scan shows.
  sample?: { problems: { status: Check['status']; message: string; fix: string }[]; locked: number; passed: number; url: string };
};
type Paywall = { error: string; url?: string; contact?: string };

const BANDS: Record<string, string> = {
  discoverable: 'Discoverable', 'partly-visible': 'Partly visible', 'mostly-invisible': 'Mostly invisible', unreachable: 'Unreachable',
};
const ICON: Record<Check['status'], string> = { pass: '✓', fail: '✗', warn: '!', unknown: '?', na: '–' };
/** Checker messages mark commands with `backticks`; show those as code. */
const md = (text: string) => text.split(/`([^`]+)`/).map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part));
const tone = (s: Check['status']) => (s === 'pass' ? 'ok' : s === 'fail' ? 'bad' : 'muted');

export default function Checker({ api, siteKey = '' }: { api: string; siteKey?: string }) {
  const turnstile = useTurnstile(api ? siteKey : '');
  const [url, setUrl] = useState('');
  const [state, setState] = useState<{ loading?: boolean; error?: string; report?: Report; paywall?: Paywall }>({});

  async function run(target: string) {
    const value = target.trim();
    if (!value || !api) return;
    setState({ loading: true });
    const share = new URL(window.location.href);
    share.searchParams.set('url', value);
    window.history.replaceState(null, '', share);
    try {
      const ts = await turnstile.getToken();
      const res = await fetch(`${api.replace(/\/$/, '')}/api/check?url=${encodeURIComponent(value)}${ts ? `&ts=${encodeURIComponent(ts)}` : ''}`);
      const json = await res.json();
      if (res.status === 402) setState({ paywall: { error: json.error, url: json.paywall?.url, contact: json.paywall?.contact } });
      else setState(res.ok ? { report: json } : { error: json.error ?? `Check failed (HTTP ${res.status})` });
    } catch {
      setState({ error: 'Could not reach the checker. Try again in a moment.' });
    }
  }

  // Shareable links: /check?url=example.com runs the check on load.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('url');
    if (q) { setUrl(q); run(q); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!api) {
    return (
      <div className="card run-local">
        <h3>The online check is coming soon</h3>
        <p className="muted">Soon you&rsquo;ll be able to enter any address here and see a score from 0 to 100: what Google, Bing,
          ChatGPT, Claude and Perplexity each get from the homepage, and the fixes, biggest first.</p>
        <p>Want it when it opens? Email <a href={`mailto:${SALES_EMAIL}?subject=Tell%20me%20when%20the%20check%20opens`}>{SALES_EMAIL}</a>.</p>
        <p className="muted small">Developers can already fix most of what it looks for on every deploy:{' '}
          <code>npx knownsite init</code>, then add <code>knownsite build</code> after your build (<a href="/how-it-works">how it works</a>).</p>
      </div>
    );
  }

  const r = state.report;
  return (
    <>
      <form className="check-form" onSubmit={(e) => { e.preventDefault(); run(url); }}>
        <input type="text" inputMode="url" autoComplete="url" placeholder="your-site.com" aria-label="Website address"
          value={url} onChange={(e) => setUrl(e.target.value)} required />
        <button type="submit" disabled={state.loading}>{state.loading ? 'Checking…' : 'Check'}</button>
      </form>
      {siteKey && <div ref={turnstile.ref} className="turnstile" />}
      {state.loading && <p className="muted">Fetching your site as each crawler would. This takes 5 to 20 seconds.</p>}
      {state.error && <div className="card"><p className="bad" style={{ margin: 0 }}>{state.error}</p></div>}
      {state.paywall && (
        <div className="card paywall">
          <h3>You&rsquo;ve used your free check</h3>
          {state.paywall.contact
            ? <p>For a full scan of this site, email <a href={`mailto:${state.paywall.contact}`}>{state.paywall.contact}</a>.</p>
            : <>
              <p>The full scan shows every problem search engines and AI assistants find on your site, with the fix for each,
                what each crawler gets, and a re-check within 30 days.</p>
              <p style={{ marginBottom: 0 }}><a className="btn btn-primary" href="/pricing#scan">Get the full scan</a></p>
            </>}
        </div>
      )}
      {r && (
        <div aria-live="polite">
          <div className="card score-card">
            <div className={`score ${r.band === 'discoverable' ? 'ok' : r.band === 'partly-visible' ? '' : 'bad'}`}>{r.score}<span>/100</span></div>
            <div>
              <strong>{r.grade ? `Grade ${r.grade} · ` : ''}{BANDS[r.band] ?? r.band}</strong>
              <div className="muted url">{r.url}</div>
            </div>
          </div>
          {r.critical.map((c) => <p key={c} className="bad">✗ {md(c)}</p>)}
          {(r.notes ?? []).map((n) => <p key={n} className="muted">• {n}</p>)}
          {r.band !== 'unreachable' && <NextStep score={r.score} url={r.url} />}

          {r.sample ? (<>
            <h2>{r.sample.problems.length ? 'The biggest problems' : 'No problems found'}</h2>
            {r.sample.problems.length > 0 && <ol>{r.sample.problems.map((p) => (
              <li key={p.message}><strong>{md(p.message)}</strong><br /><span className="muted">Fix: {md(p.fix)}</span></li>
            ))}</ol>}
            {r.sample.locked > 0 && (
              <div className="card locked">
                <p><strong>{r.sample.locked} more {r.sample.locked === 1 ? 'problem' : 'problems'} found.</strong> The full scan shows every problem
                  with its fix, what each crawler gets, and a re-check within 30 days.</p>
                <p style={{ marginBottom: 0 }}><a className="btn btn-primary" href="/pricing#scan">Get the full scan</a></p>
              </div>
            )}
          </>) : r.fixes.length > 0 && (<>
            <h2>What to fix, most important first</h2>
            <ol>{r.fixes.map((f) => <li key={f.fix}>{md(f.fix)}</li>)}</ol>
            {r.score >= SAMPLE_FROM && <p className="muted">Knownsite fixes most of these on every deploy: <code>npx knownsite init</code>, then add{' '}
              <code>knownsite build</code> after your build. <a href="/how-it-works">How it works</a></p>}
          </>)}

          {r.crawlers.length > 0 && (<>
            <h2>What each crawler gets</h2>
            <table><tbody>{r.crawlers.map((c) => (
              <tr key={c.token}><td className={tone(c.status)}>{ICON[c.status]}</td><td><strong>{c.who}</strong><br /><span className="muted">{c.token}</span></td><td>{md(c.message)}</td></tr>
            ))}</tbody></table>
          </>)}

          {r.checks.length > 0 && (<>
            <h2>All checks</h2>
            <table><tbody>{r.checks.filter((c) => c.group !== 'crawlers').map((c) => (
              <tr key={c.id}><td className={tone(c.status)}>{ICON[c.status]}</td><td>{md(c.message)}</td></tr>
            ))}</tbody></table>
          </>)}
          {r.cached && <p className="muted">Checked in the last 10 minutes; showing that result.</p>}
        </div>
      )}
    </>
  );
}
