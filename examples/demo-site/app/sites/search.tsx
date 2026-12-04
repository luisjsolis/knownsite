'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';

export type Entry = { host: string; name: string; cats: string[]; level: 'good' | 'partly' | 'poor' | 'unknown'; headline: string; llmsTxt: boolean; text: string };
export type Cat = { slug: string; name: string; count: number };

const LEVELS: { id: Entry['level']; label: string; hint: string }[] = [
  { id: 'good', label: 'Easy to read', hint: 'AI assistants are allowed in and can read the homepage' },
  { id: 'partly', label: 'Partly readable', hint: 'Some assistants kept out, or little homepage text' },
  { id: 'poor', label: 'Hard to find', hint: 'Assistants kept out, or a nearly empty homepage' },
];

/** Search box, readability chips and category chips over every site. With nothing chosen, shows `children` (the category table). */
export default function SiteSearch({ entries, cats, children }: { entries: Entry[]; cats: Cat[]; children: ReactNode }) {
  const [q, setQ] = useState('');
  const [levels, setLevels] = useState<Entry['level'][]>([]);
  const [llms, setLlms] = useState(false);
  const [cat, setCat] = useState('');
  const [allCats, setAllCats] = useState(false);

  // Shareable: ?q= and ?cat= in the address bar, read once on load and kept in sync after.
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    setQ(p.get('q') ?? '');
    const c = p.get('cat') ?? '';
    if (cats.some((x) => x.slug === c)) setCat(c);
  }, [cats]);
  useEffect(() => {
    const p = new URLSearchParams();
    if (q.trim()) p.set('q', q.trim());
    if (cat) p.set('cat', cat);
    const s = p.toString();
    window.history.replaceState(null, '', s ? `?${s}` : window.location.pathname);
  }, [q, cat]);

  const catName = useMemo(() => new Map(cats.map((c) => [c.slug, c.name])), [cats]);
  const active = Boolean(q.trim() || levels.length || llms || cat);
  const results = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return entries.filter((e) =>
      words.every((w) => e.text.includes(w)) &&
      (!levels.length || levels.includes(e.level)) &&
      (!llms || e.llmsTxt) &&
      (!cat || e.cats.includes(cat)));
  }, [entries, q, levels, llms, cat]);

  const toggleLevel = (id: Entry['level']) => setLevels((ls) => (ls.includes(id) ? ls.filter((l) => l !== id) : [...ls, id]));
  const clear = () => { setQ(''); setLevels([]); setLlms(false); setCat(''); };

  return (
    <>
      <div className="dir-search">
        <div className="dir-top">
          <div className="dir-input">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Try “canva”, “invoice” or “video”"
              aria-label="Search sites" autoComplete="off" />
            {q && <button type="button" className="dir-clear" onClick={() => setQ('')} aria-label="Clear search">×</button>}
          </div>
          <div className="dir-chips" role="group" aria-label="Filter by readability">
            {LEVELS.map((l) => (
              <button key={l.id} type="button" className={`chip lvl ${l.id}`} title={l.hint} aria-pressed={levels.includes(l.id)} onClick={() => toggleLevel(l.id)}>
                <span className="legend-dot" aria-hidden="true" />{l.label}
              </button>
            ))}
            <button type="button" className="chip" title="Publishes llms.txt, an optional summary for AI tools" aria-pressed={llms} onClick={() => setLlms(!llms)}>Has llms.txt</button>
          </div>
        </div>
        <div className="dir-cats">
          <span className="dir-label">Categories</span>
          <div className={`dir-cat-list${allCats ? ' open' : ''}`} role="group" aria-label="Filter by category">
            {cats.map((c) => (
              <button key={c.slug} type="button" className="chip" aria-pressed={cat === c.slug} onClick={() => setCat(cat === c.slug ? '' : c.slug)}>
                {c.name} <span className="chip-n">{c.count}</span>
              </button>
            ))}
          </div>
          <button type="button" className="dir-more" aria-expanded={allCats} onClick={() => setAllCats(!allCats)}>
            {allCats ? 'Fewer' : `All ${cats.length}`} <span aria-hidden="true">{allCats ? '▴' : '▾'}</span>
          </button>
        </div>
      </div>

      {active ? (
        <section aria-live="polite">
          <p className="muted small dir-count">
            {results.length} {results.length === 1 ? 'site' : 'sites'}
            {cat && <> in <Link href={`/sites/${cat}`}>{catName.get(cat)}</Link></>}
            {' · '}<button type="button" className="link-btn" onClick={clear}>Clear all</button>
          </p>
          {results.length ? (
            <ul className="dir-results">
              {results.map((e) => (
                <li key={e.host}>
                  <Link href={`/sites/${e.host}`} className="dir-name">{e.name}</Link>
                  <span className="muted small"> {e.host}</span>
                  <div className="small">
                    <span className={`lvl ${e.level}`}><span className="legend-dot" aria-hidden="true" />{e.headline}</span>
                    <span className="muted"> · {e.cats.map((c) => catName.get(c)).join(', ')}</span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">No sites match. Try fewer words or clear a filter.</p>
          )}
        </section>
      ) : children}
    </>
  );
}
