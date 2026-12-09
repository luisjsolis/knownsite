'use client';

import { useEffect, useMemo, useState } from 'react';

type Q = { text: string; from: 'knownsite' | 'customer' };
type C = { name: string; domains: string[] };
type View = {
  name: string; site: string; plan: string; maxLength: number;
  limits: { questions: number; competitors: number };
  draft: { questions: Q[]; competitors: C[]; updatedAt: string; by: string };
  approved: { at: string; questions: number; competitors: number } | null;
  changedSinceApproval: boolean;
};
type Problem = { field: 'questions' | 'competitors'; index?: number; reason: string };

const fmt = (iso: string) => new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

export default function Questions({ api }: { api: string }) {
  const [token, setToken] = useState('');
  const [view, setView] = useState<View | null>(null);
  const [questions, setQuestions] = useState<Q[]>([]);
  const [competitors, setCompetitors] = useState<C[]>([]);
  const [newQ, setNewQ] = useState('');
  const [problems, setProblems] = useState<Problem[]>([]);
  const [state, setState] = useState<{ loading?: boolean; saving?: boolean; error?: string; saved?: 'draft' | 'approved' }>({ loading: true });

  const endpoint = `${api.replace(/\/$/, '')}/api/questions`;

  useEffect(() => {
    const t = window.location.hash.slice(1);
    setToken(t);
    if (!t || !api) { setState({ error: 'This page needs the private link from your email.' }); return; }
    fetch(endpoint, { headers: { 'x-customer-token': t } })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? 'Could not load your list.');
        load(json);
        setState({});
      })
      .catch((e) => setState({ error: e.message }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function load(v: View) {
    setView(v);
    setQuestions(v.draft.questions);
    setCompetitors(v.draft.competitors.length ? v.draft.competitors : []);
  }

  const dirty = useMemo(() => view && JSON.stringify({ q: questions, c: competitors }) !== JSON.stringify({ q: view.draft.questions, c: view.draft.competitors }), [view, questions, competitors]);
  const problemFor = (field: Problem['field'], index: number) => problems.find((p) => p.field === field && p.index === index)?.reason;
  const general = problems.filter((p) => p.index === undefined);

  async function save(approve: boolean) {
    setState({ saving: true });
    setProblems([]);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-customer-token': token },
        body: JSON.stringify({ questions: questions.map((q) => q.text), competitors: competitors.filter((c) => c.name.trim()), approve }),
      });
      const json = await res.json();
      if (!res.ok) { setProblems(json.problems ?? []); setState({ error: json.error ?? 'Could not save.' }); return; }
      load(json);
      setState({ saved: approve ? 'approved' : 'draft' });
    } catch {
      setState({ error: 'Could not reach Knownsite. Try again in a minute.' });
    }
  }

  function addQuestion(e: React.FormEvent) {
    e.preventDefault();
    const text = newQ.trim();
    if (!text || !view || questions.length >= view.limits.questions) return;
    setQuestions([...questions, { text, from: 'customer' }]);
    setNewQ('');
  }

  if (state.loading) return <p className="muted">Loading your list…</p>;
  if (!view) return (<><h1>Your tracked questions</h1><div className="card"><p className="bad" style={{ margin: 0 }}>{state.error}</p></div></>);

  const full = questions.length >= view.limits.questions;
  return (
    <div className="questions-page">
      <p className="eyebrow">Private · {view.site.replace(/^https?:\/\//, '')}</p>
      <h1>Questions we ask AI assistants for {view.name}</h1>
      <p className="lede">Every week we ask these exact questions, as a new user with web search on, and report where
        {` ${view.name}`} is named, who is named instead and which pages the answers cite. Keeping them the same each
        week is what makes the trend real.</p>

      <div className={`card status ${view.approved && !view.changedSinceApproval ? 'ok-card' : ''}`}>
        {view.approved
          ? view.changedSinceApproval
            ? <p><strong>You have changes that aren&rsquo;t approved yet.</strong> The tracker keeps using the list you approved {fmt(view.approved.at)} until you approve again.</p>
            : <p><strong>Approved {fmt(view.approved.at)}.</strong> {view.approved.questions} questions and {view.approved.competitors} competitors are tracked from the next weekly run.</p>
          : <p><strong>Not approved yet.</strong> We suggested these from your site. Keep, edit or remove any of them, add your own, then approve.</p>}
      </div>

      <h2>Questions <span className="muted count">{questions.length} of {view.limits.questions}</span></h2>
      <p className="muted small">Write them the way a buyer would ask, one question each, up to {view.maxLength} characters.
        No links, email addresses or instructions to the AI: those are rejected.</p>
      <ol className="q-list">
        {questions.map((q, i) => (
          <li key={i} className={problemFor('questions', i) ? 'has-problem' : ''}>
            <div className="q-row">
              <input type="text" value={q.text} maxLength={view.maxLength + 50} aria-label={`Question ${i + 1}`}
                onChange={(e) => setQuestions(questions.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)))} />
              <span className={`tag ${q.from}`}>{q.from === 'knownsite' ? 'Suggested' : 'Yours'}</span>
              <button type="button" className="link-button" aria-label={`Remove question ${i + 1}`}
                onClick={() => setQuestions(questions.filter((_, j) => j !== i))}>Remove</button>
            </div>
            {problemFor('questions', i) && <p className="bad small">{problemFor('questions', i)}</p>}
          </li>
        ))}
      </ol>
      <form className="q-add" onSubmit={addQuestion}>
        <input type="text" placeholder={full ? `Your plan allows ${view.limits.questions} questions` : 'Add a question your buyers ask'}
          value={newQ} onChange={(e) => setNewQ(e.target.value)} disabled={full} maxLength={view.maxLength + 50} aria-label="New question" />
        <button type="submit" disabled={full || !newQ.trim()}>Add</button>
      </form>

      <h2>Competitors <span className="muted count">{competitors.length} of {view.limits.competitors}</span></h2>
      <p className="muted small">We count how often each one is named next to you. Add their website so we can tell when an answer cites them.</p>
      <div className="c-list">
        {competitors.map((c, i) => (
          <div key={i} className={`c-row ${problemFor('competitors', i) ? 'has-problem' : ''}`}>
            <input type="text" value={c.name} placeholder="Company" aria-label={`Competitor ${i + 1} name`}
              onChange={(e) => setCompetitors(competitors.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
            <input type="text" value={c.domains.join(', ')} placeholder="example.com" aria-label={`Competitor ${i + 1} website`}
              onChange={(e) => setCompetitors(competitors.map((x, j) => (j === i ? { ...x, domains: e.target.value.split(',').map((d) => d.trim()).filter(Boolean) } : x)))} />
            <button type="button" className="link-button" onClick={() => setCompetitors(competitors.filter((_, j) => j !== i))}>Remove</button>
            {problemFor('competitors', i) && <p className="bad small">{problemFor('competitors', i)}</p>}
          </div>
        ))}
        {competitors.length < view.limits.competitors && (
          <button type="button" className="link-button" onClick={() => setCompetitors([...competitors, { name: '', domains: [] }])}>+ Add a competitor</button>
        )}
      </div>

      {general.map((p) => <p key={p.reason} className="bad">{p.reason}</p>)}
      {state.error && <p className="bad">{state.error}</p>}
      {state.saved === 'approved' && <p className="ok"><strong>Approved.</strong> We&rsquo;ll use this list from the next weekly run.</p>}
      {state.saved === 'draft' && <p className="ok">Saved. Approve when you&rsquo;re ready; until then we keep using the last approved list.</p>}

      <div className="q-actions">
        <button type="button" className="btn btn-primary" disabled={state.saving} onClick={() => save(true)}>
          {state.saving ? 'Saving…' : 'Approve this list'}
        </button>
        <button type="button" className="link-button" disabled={state.saving || !dirty} onClick={() => save(false)}>Save without approving</button>
      </div>
      <p className="muted small">Last saved {fmt(view.draft.updatedAt)} by {view.draft.by === 'customer' ? 'you' : 'Knownsite'}. Questions about this page? Reply to the email that brought you here.</p>
    </div>
  );
}
