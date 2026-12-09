import Link from 'next/link';
import { pageMeta, SALES_EMAIL } from '../meta';
import { directory, listed, study, fmtDate, allHosts, verdict } from './data';
import SiteSearch, { type Entry } from './search';
import { data as altData, publishedPages } from '../alternatives/data';

export const metadata = pageMeta('/sites', 'Can AI assistants read these sites?',
  'Tools compared side by side, and for each one whether ChatGPT, Claude and Perplexity can read its site, and so recommend it.');

export default function Sites() {
  const d = directory();
  const s = study();
  const total = allHosts().length;
  const alt = altData();
  const altPages = publishedPages(alt).map((p) => ({ host: p.host, name: alt.products[p.host].name }))
    .sort((a, b) => a.name.localeCompare(b.name));
  // One entry per site across all its categories, with the text search matches against.
  const byHost = new Map<string, Entry>();
  for (const c of d.categories) {
    for (const site of listed(c)) {
      const e = byHost.get(site.host);
      if (e) { e.cats.push(c.slug); e.text += ` ${c.name.toLowerCase()}`; continue; }
      const v = verdict(site);
      byHost.set(site.host, {
        host: site.host, name: site.name ?? site.host, cats: [c.slug], level: v.level, headline: v.headline, llmsTxt: Boolean(site.llmsTxt),
        text: [site.name, site.host, c.name, site.title, site.description, ...(site.products ?? [])].filter(Boolean).join(' ').toLowerCase(),
      });
    }
  }
  const entries = [...byHost.values()].sort((a, b) => a.name.localeCompare(b.name));
  const cats = d.categories.map((c) => ({ slug: c.slug, name: c.name, count: listed(c).length }));
  const countOf = (level: Entry['level']) => entries.filter((e) => e.level === level).length;
  const LEGEND: { level: Entry['level']; label: string; meaning: string }[] = [
    { level: 'good', label: 'Easy to read', meaning: 'ChatGPT, Claude and Perplexity are all allowed in, and the homepage has real text they can read.' },
    { level: 'partly', label: 'Partly readable', meaning: 'Some assistants are kept out, the site turns away unknown bots, or the homepage has little text.' },
    { level: 'poor', label: 'Hard to find', meaning: 'Every assistant is kept out, the homepage asks not to be listed, or it’s nearly empty without extra code.' },
  ];
  return (
    <>
      <p className="eyebrow">Directory</p>
      <h1>Can AI assistants read these sites?</h1>
      <p className="lede">
        When you ask ChatGPT, Claude or Google for the best tool for a job, the assistant can only recommend and link to websites
        it&rsquo;s able to read. We compare popular tools side by side, and check each one&rsquo;s website to see what AI assistants can
        read there. {total} sites so far, explained in plain terms.
      </p>

      <h2>Which sites can AI assistants read?</h2>
      <p>Each site gets one of three labels, from what our crawler finds on its public homepage:</p>
      <div className="legend">
        {LEGEND.map((l) => (
          <div key={l.level} className={`legend-card ${l.level}`}>
            <div className="legend-head"><span className="legend-dot" aria-hidden="true" />{l.label}<span className="legend-n">{countOf(l.level)} sites</span></div>
            <p>{l.meaning}</p>
          </div>
        ))}
      </div>
      <p className="muted small">
        We check three things: whether the site&rsquo;s robots.txt lets ChatGPT, Claude and Perplexity in; how much homepage text they can read
        without running extra code; and whether it lists its pages for search engines. <strong>Has llms.txt</strong> finds sites that also publish
        llms.txt, an optional summary written for AI tools. Open any site for the full details.
      </p>
      <p>Search by name or by what the tool does, filter by label, or pick a category.</p>
      <SiteSearch entries={entries} cats={cats}>
      <table>
        <thead><tr><th>Category</th><th>Sites</th></tr></thead>
        <tbody>
          {d.categories.map((c) => (
            <tr key={c.slug}>
              <td><Link href={`/sites/${c.slug}`}>{c.name}</Link><div className="muted small">{c.description}</div></td>
              <td>{listed(c).length}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </SiteSearch>

      {altPages.length > 0 && (
        <>
          <h2>Compare tools</h2>
          <p>Each page compares a popular tool with others that do the same job: prices, free plans and what you get, from each company&rsquo;s own website.</p>
          <p>{altPages.map((p, i) => <span key={p.host}>{i ? ' · ' : ''}<Link href={`/alternatives/${p.host}`}>{p.name} alternatives</Link></span>)}</p>
        </>
      )}

      {s && (
        <div className="card">
          <h2 style={{ margin: 0 }}><Link href="/study/ai-crawler-access">Study: which of the top {s.top.toLocaleString('en-US')} websites block AI?</Link></h2>
          <p style={{ margin: '4px 0 0' }}>The same check across the most-visited websites, updated monthly.</p>
        </div>
      )}

      <h2>Own a site here, or want one added?</h2>
      <ul>
        <li><strong>Claim your page:</strong> add Knownsite to your website (developers: <code>npx knownsite init</code>) and your page will show your own description and terms. Claiming opens soon.</li>
        <li><strong>Suggest a site or ask for removal:</strong> email <a href={`mailto:${SALES_EMAIL}`}>{SALES_EMAIL}</a>. Removals are done within 7 days, no questions asked.</li>
        <li><strong>Check any site now:</strong> <Link href="/check">run the free check</Link>.</li>
      </ul>
      <p className="muted small">
        Checked {fmtDate(d.generatedAt)} from each site&rsquo;s public pages by <Link href="/bot">our crawler</Link>. Facts only: being listed
        doesn&rsquo;t mean a site uses or endorses Knownsite. No paid placement (<Link href="/promises">our promises</Link>).
      </p>
    </>
  );
}
