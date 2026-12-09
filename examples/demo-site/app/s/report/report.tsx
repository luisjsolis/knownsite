'use client';

import { useEffect, useState } from 'react';

type Crawler = { agent: string; who: string; purpose: string; visits: number; verified: number; lastAt: string };
type PathCount = { path: string; visits: number; agents: string[]; status?: number };
type Page = {
  path: string; title?: string; changedAt: string; change: 'published' | 'changed';
  notified: { at: string; engines: { engine: string; via: string }[] } | null;
  recrawls: { agent: string; who: string; at: string; hoursAfterChange: number }[];
  referrals: { total: number; bySource: Record<string, number> };
};
type Citations = {
  publishedAt: string; week: string; answers: number; mentioned: number; citedOwn: number; engines: string[];
  competitors: { name: string; count: number }[];
  sources: { host: string; kind: string; answers: number }[];
  questions: { question: string; answers: number; mentioned: number; named: string[] }[];
  weeks: { week: string; answers: number; mentioned: number; cited: number }[];
};
type View = {
  name: string; site: string; plan: 'pro' | 'business'; since: string | null; until: string | null; days: number | null;
  visits: { connected: boolean; crawlers: Crawler[]; spoofed: number; referrals: { total: number; bySource: Record<string, number> }; topReferredPages: { path: string; visits: number }[] } | null;
  agentDemand: { forUsers: PathCount[]; missing: PathCount[]; markdownServed: number; hasStatus: boolean } | null;
  timeline: Page[] | null;
  citations: Citations | null;
};

const day = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const PURPOSE: Record<string, string> = { search: 'AI search', user: 'answering a user', training: 'model training' };
const gap = (h: number) => (h < 1 ? 'within the hour' : h < 48 ? `${h}h later` : `${Math.round(h / 24)} days later`);

export default function Report({ api }: { api: string }) {
  const [token, setToken] = useState('');
  const [view, setView] = useState<View | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const t = window.location.hash.slice(1);
    setToken(t);
    if (!t || !api) { setError('This page needs the private link from your email.'); return; }
    fetch(`${api.replace(/\/$/, '')}/api/report`, { headers: { 'x-customer-token': t } })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? 'Could not load your report.');
        setView(json);
      })
      .catch((e) => setError(e.message));
  }, [api]);

  if (error) return <div className="questions-page"><h1>Your AI report</h1><p className="bad">{error}</p></div>;
  if (!view) return <div className="questions-page"><h1>Your AI report</h1><p className="muted">Loading…</p></div>;

  const v = view.visits;
  const c = view.citations;
  const verified = v ? v.crawlers.reduce((n, x) => n + x.verified, 0) : 0;
  const business = view.plan === 'business';

  return (
    <div className="questions-page report-page">
      <p className="eyebrow">Private · {view.site.replace(/^https?:\/\//, '')}</p>
      <h1>What AI does with {view.name}</h1>
      <p className="lede">Which AI assistants mention you, which of your pages they read, and who arrives from their answers.
        {view.since && view.until && ` Last ${view.days} days (${day(view.since)} to ${day(view.until)}).`}</p>

      <div className="stats">
        {c && <div className="stat"><div className="stat-label">Mentioned</div><div className="stat-value"><strong>{c.mentioned}</strong> of {c.answers} AI answers ({c.week})</div></div>}
        <div className="stat"><div className="stat-label">AI crawler visits</div><div className="stat-value"><strong>{verified}</strong> verified</div></div>
        <div className="stat"><div className="stat-label">Visitors from AI answers</div><div className="stat-value"><strong>{v?.referrals.total ?? 0}</strong></div></div>
        {view.agentDemand && <div className="stat"><div className="stat-label">Markdown copies served</div><div className="stat-value"><strong>{view.agentDemand.markdownServed}</strong> to AI agents</div></div>}
      </div>

      <h2>What AI assistants say</h2>
      {!c ? (
        <p className="muted">Your first weekly citation report appears here after the first run.</p>
      ) : (
        <>
          <p className="muted small">Week {c.week}, asked as a new user with web search on ({c.engines.join(', ')}). Your pages were cited in {c.citedOwn} of {c.answers} answers.</p>
          <table>
            <thead><tr><th>Question</th><th>Named you</th><th>Named instead</th></tr></thead>
            <tbody>
              {c.questions.map((q) => (
                <tr key={q.question}><td>{q.question}</td><td>{q.mentioned} of {q.answers}</td><td>{q.named.join(', ') || <span className="muted">nobody</span>}</td></tr>
              ))}
            </tbody>
          </table>
          {c.competitors.length > 0 && <p><strong>Named most often:</strong> {c.competitors.map((x) => `${x.name} (${x.count})`).join(', ')}</p>}
          {c.sources.length > 0 && <p><strong>Sources the answers cite:</strong> {c.sources.map((x) => `${x.host} (${x.answers})`).join(', ')}</p>}
          {c.weeks.length > 1 && <p className="muted small">Trend: {c.weeks.map((w) => `${w.week} ${w.mentioned}/${w.answers}`).join(' · ')}</p>}
        </>
      )}

      <h2>AI visits</h2>
      {!v || !v.connected ? (
        <p className="muted">Visit tracking isn&rsquo;t connected for your site yet. We set it up with you: it shows which AI crawlers read your pages and how many people arrive from AI answers.</p>
      ) : (
        <>
          {v.crawlers.length === 0 ? <p className="muted">No AI or search crawler has visited yet in this period.</p> : (
            <table>
              <thead><tr><th>Crawler</th><th>Reads for</th><th>Visits</th><th>Verified</th><th>Last seen</th></tr></thead>
              <tbody>
                {v.crawlers.map((x) => (
                  <tr key={x.agent}><td>{x.agent} <span className="muted">({x.who})</span></td><td>{PURPOSE[x.purpose] ?? x.purpose}</td><td>{x.visits}</td><td>{x.verified}</td><td>{day(x.lastAt)}</td></tr>
                ))}
              </tbody>
            </table>
          )}
          <p className="muted small">Verified means the visit came from the operator&rsquo;s published addresses.
            {v.spoofed > 0 && ` ${v.spoofed} visits used a crawler's name from the wrong address and aren't counted.`}</p>
          <p><strong>Visitors from AI answers:</strong> {v.referrals.total ? Object.entries(v.referrals.bySource).map(([s, n]) => `${s} ${n}`).join(', ') : 'none yet'}
            {v.topReferredPages.length > 0 && <span className="muted"> · top pages: {v.topReferredPages.slice(0, 5).map((p) => `${p.path} (${p.visits})`).join(', ')}</span>}</p>
          <p className="muted small">People are counted without IP address, browser details or cookies: only which AI they came from and the page.</p>
        </>
      )}

      <h2>What AIs came for</h2>
      {!business ? (
        <p className="muted">Included in Business: the pages AI assistants read to answer your buyers, and pages they asked for that you don&rsquo;t have.</p>
      ) : !view.agentDemand || (!view.agentDemand.forUsers.length && !view.agentDemand.missing.length) ? (
        <p className="muted">Nothing yet in this period. This fills in as assistants like ChatGPT and Claude read your pages to answer people.</p>
      ) : (
        <>
          {view.agentDemand.forUsers.length > 0 && <>
            <h3>Read while answering someone</h3>
            <ul>{view.agentDemand.forUsers.map((p) => <li key={p.path}><code>{p.path}</code> {p.visits}× <span className="muted">({p.agents.join(', ')})</span></li>)}</ul>
          </>}
          {view.agentDemand.missing.length > 0 && <>
            <h3>Asked for, but failed</h3>
            <p className="muted small">Pages AI crawlers and assistants requested that returned an error. Each is a page to create or redirect.</p>
            <ul>{view.agentDemand.missing.map((p) => <li key={p.path}><code>{p.path}</code> {p.visits}× ({p.status}) <span className="muted">{p.agents.join(', ')}</span></li>)}</ul>
          </>}
        </>
      )}

      <h2>What changed, and what happened next</h2>
      {!business ? (
        <p className="muted">Included in Business: each page you change, when search engines were told, which AI crawlers re-read it and who arrived after.</p>
      ) : !view.timeline?.length ? (
        <p className="muted">No page changed in this period.</p>
      ) : (
        <ul className="timeline">
          {view.timeline.map((p) => (
            <li key={p.path + p.changedAt}>
              <strong><code>{p.path}</code></strong> {p.change} {day(p.changedAt)}
              <div className="muted small">
                {p.notified ? `Told ${p.notified.engines.map((e) => e.engine).join('; ')}` : 'Search engines not told'}
                {' · '}{p.recrawls.length ? `re-read by ${p.recrawls.map((r) => `${r.agent} ${gap(r.hoursAfterChange)}`).join(', ')}` : 'not re-read yet'}
                {p.referrals.total > 0 && ` · ${p.referrals.total} visitors from AI answers since`}
              </div>
            </li>
          ))}
        </ul>
      )}

      <p className="muted small" style={{ marginTop: 32 }}>
        <a href={`/s/questions#${token}`}>Review the questions we track</a> · Questions about this report? Reply to the email that brought you here.
      </p>
    </div>
  );
}
