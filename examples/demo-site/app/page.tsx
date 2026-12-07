import Link from 'next/link';
import { pageMeta, SALES_EMAIL } from './meta';
import { study } from './sites/data';
import { posts } from './blog/posts';
import HeroVisual from './components/HeroVisual';
import HeroCheck from './components/HeroCheck';

export const metadata = pageMeta('/', 'Knownsite: get found in Google and AI answers, and see proof it worked',
  'See what Google and AI assistants see on your site, fix it automatically on every deploy with a free open-source tool, and track when ChatGPT and Claude start recommending you.',
  { absoluteTitle: true });

const pct = (n: number, d: number) => Math.round((n / d) * 100);

/** Headline numbers from the top-sites study, counted the same way as /study/ai-crawler-access. */
function studyNumbers() {
  const s = study();
  if (!s) return null;
  const web = s.sites.filter((v) => v.website && v.robots);
  const read = web.filter((v) => !v.blocked && v.words != null);
  if (!web.length || !read.length) return null;
  return {
    top: s.top.toLocaleString('en-US'),
    llms: pct(web.filter((v) => v.llmsTxt).length, web.length),
    jsonLd: pct(read.filter((v) => v.jsonLd).length, read.length),
    thin: pct(read.filter((v) => (v.words ?? 0) < 50).length, read.length),
  };
}

export default function Home() {
  const n = studyNumbers();
  const latest = posts[0];
  return (
    <>
      <section className="hero">
        <div className="hero-grid">
          <div>
            <h1>Get found in Google and AI answers. <span className="grad">Then see proof it worked.</span></h1>
            <p className="lede">Knownsite shows what search engines and AI assistants see on your site, fixes it
              automatically on every deploy, and tracks when ChatGPT, Claude and others start recommending you.</p>
            <HeroCheck api={process.env.NEXT_PUBLIC_CHECK_API ?? ''} />
            <div className="paths">
              <Link href="/check" className="path"><span className="path-n">1 · Check</span><strong>Free online scan</strong><span>A score out of 100, and the fix for each problem. No sign-up.</span></Link>
              <Link href="/how-it-works" className="path"><span className="path-n">2 · Fix</span><strong>Free, open source</strong><span>Runs on every deploy for developers and site builders.</span></Link>
              <Link href="/pricing" className="path path-paid"><span className="path-n">3 · Prove</span><strong>For marketing teams</strong><span>Weekly AI-answer tracking, from $199/month →</span></Link>
            </div>
          </div>
          <HeroVisual />
        </div>
        <div className="works-with">
          <span className="ww-label">Works with</span>
          {['Next.js', 'Astro', 'Vite', 'Bolt', 'Hugo', 'Eleventy', 'Vercel', 'Firebase', 'Netlify'].map((n) => <span key={n} className="ww-item">{n}</span>)}
        </div>
      </section>

      {n && (
        <section className="section">
          <p className="eyebrow" style={{ marginTop: 0 }}>Our study · the {n.top} most-visited websites</p>
          <h2>Even the biggest sites aren&apos;t ready for AI answers</h2>
          <div className="stat-band">
            <div className="feature"><span className="stat-num">{n.llms}%</span><p>have an llms.txt, the plain summary AI assistants look for.</p></div>
            <div className="feature"><span className="stat-num">{n.jsonLd}%</span><p>have structured data on their homepage, so engines know what the page is about.</p></div>
            <div className="feature"><span className="stat-num">{n.thin}%</span><p>show crawlers fewer than 50 words on their homepage, because the text only appears after JavaScript runs.</p></div>
          </div>
          <p className="muted small">Read from each site&apos;s robots.txt and homepage. <Link href="/study/ai-crawler-access">See the full study and method →</Link></p>
        </section>
      )}

      <section className="section">
        <p className="eyebrow" style={{ marginTop: 0 }}>The problem</p>
        <h2>If a crawler can&apos;t read your page, AI can&apos;t recommend you</h2>
        <p className="muted">Most AI crawlers don&apos;t run JavaScript, and your analytics never see them. A page that looks
          complete to you can look empty to ChatGPT, and nothing tells you. This is what one did see on a real homepage:</p>
        <div className="compare">
          <div className="compare-col">
            <div className="compare-label bad">What you see</div>
            <pre className="crawler-view">{`Hoy Sábado, 21 de noviembre
Evangelio Lucas 20, 27-40
27 Llegaron despues algunos de los
sadduceos…`}</pre>
            <div className="small muted">Today&apos;s Gospel, loaded by JavaScript</div>
          </div>
          <div className="compare-col">
            <div className="compare-label bad">What an AI crawler read</div>
            <pre className="crawler-view">{`Cargando la oración de hoy…
("Loading today's prayer…")`}</pre>
            <div className="small muted">6 words, and nothing to cite</div>
          </div>
        </div>
      </section>

      <section className="section">
        <p className="eyebrow" style={{ marginTop: 0 }}>How it works</p>
        <h2>Three steps, then it runs on every deploy</h2>
        <div className="grid">
          <div className="feature"><span className="step-n">1</span><h3>See where you stand</h3>
            <p>What Google, Bing, ChatGPT, Claude and Perplexity actually get from your site, scored 0 to 100, with the fix for each problem. <Link href="/check">Run the check</Link>.</p></div>
          <div className="feature"><span className="step-n">2</span><h3>Add it to your build</h3>
            <p>One line after your framework&apos;s build. Every deploy gets a sitemap, structured data, an AI summary and signed records.</p></div>
          <div className="feature"><span className="step-n">3</span><h3>See what happened</h3>
            <p>Which AI and search crawlers re-read your pages after a change, and how many people arrived from AI answers.</p></div>
        </div>
        <pre>{`npx knownsite init --site https://your-site.com   # once: config + signing key
"build": "next build && knownsite build"          # every build
npx knownsite notify                              # after each deploy`}</pre>
        <p className="muted small">Works today with static HTML builds (Next.js, Astro, Hugo, Eleventy), Next.js server mode, and
          single-page apps (Vite, Bolt) through <code>knownsite prerender</code>.</p>
        <div className="works-with">
          <span className="ww-label">Notifies</span>
          {['Bing', 'Yandex', 'Naver', 'Seznam', 'Yep'].map((n) => <span key={n} className="ww-item">{n}</span>)}
          <span className="muted small">· Bing also feeds ChatGPT search and Copilot</span>
        </div>
      </section>

      <section className="section">
        <p className="eyebrow" style={{ marginTop: 0 }}>Every build</p>
        <h2>What Knownsite adds</h2>
        <div className="grid">
          <div className="feature"><h3>Sitemap and robots.txt</h3><p>So every engine finds every page, without a setup per engine.</p>
            <Link className="more" href="/how-it-works">How it works →</Link></div>
          <div className="feature"><h3>Readable pages</h3><p>Real HTML for crawlers that don&apos;t run JavaScript, including single-page apps.</p>
            <Link className="more" href="/check">Check what crawlers see →</Link></div>
          <div className="feature"><h3>Structured data and llms.txt</h3><p>Schema.org JSON-LD in every page, and a plain summary AI assistants can read.</p>
            <Link className="more" href="/how-it-works">What gets generated →</Link></div>
          <div className="feature"><h3>Instant change notifications</h3><p>Bing (and through it ChatGPT search and Copilot) learns which pages changed, in hours instead of weeks.</p>
            <Link className="more" href="/discovery">See the discovery report →</Link></div>
          <div className="feature"><h3>Signed records</h3><p>Anyone can confirm what you published and when, with a key only you hold.</p>
            <Link className="more" href="/spec">Read the spec →</Link></div>
          <div className="feature"><h3>Your usage terms</h3><p>Search, AI answers with citation, model training: each allowed or not, by you.</p>
            <Link className="more" href="/spec">Read the spec →</Link></div>
        </div>
      </section>

      <section className="section">
        <p className="eyebrow" style={{ marginTop: 0 }}>Case study · our own site</p>
        <h2>reina.web.app: from 6 words to 100/100</h2>
        <p className="muted">The homepage above is Reina de la Paz, a daily Catholic prayer site we built at WellnessLabs. Its
          homepage loaded the day&apos;s Gospel with JavaScript, so most AI crawlers saw almost nothing. Here is how we fixed it.</p>
        <div className="compare">
          <div className="compare-col">
            <div className="compare-label bad">Before · what a crawler read on Nov 9</div>
            <pre className="crawler-view">{`Cargando la oración de hoy…
("Loading today's prayer…")`}</pre>
            <div className="small muted">6 words · no structured data · no llms.txt</div>
          </div>
          <div className="compare-col">
            <div className="compare-label ok">After · what a crawler read on Nov 21</div>
            <pre className="crawler-view">{`Hoy Sábado, 21 de noviembre
Evangelio Lucas 20, 27-40
27 Llegaron despues algunos de los
sadduceos, los cuales niegan la
resurreccion…`}</pre>
            <div className="small muted">477 words · structured data · llms.txt · signed records</div>
          </div>
        </div>
        <ol className="case-steps">
          <li><span className="case-date">Nov 9</span><span><strong>40/100.</strong> The Knownsite check found the empty homepage, missing structured data and no llms.txt.</span></li>
          <li><span className="case-date">Nov 9</span><span><strong>85/100.</strong> Same day: the prayer is rendered into the page&apos;s HTML, plus structured data and llms.txt.</span></li>
          <li><span className="case-date">Nov 21</span><span><strong>100/100.</strong> Knownsite installed in the build: 80 pages signed, and every deploy tells Bing and other engines what changed.</span></li>
        </ol>
        <p className="muted small">Scores are from the free check, which you can run on reina.web.app yourself. We don&apos;t have
          traffic results to share yet; we&apos;ll publish them when we do.</p>
      </section>

      <section className="section">
        <p className="eyebrow" style={{ marginTop: 0 }}>The report</p>
        <h2>See which AI crawlers read you, and who arrived</h2>
        <p className="muted">Your analytics never see crawlers. Knownsite records them where they arrive, checks each one against the
          operator&apos;s published addresses, and counts people coming from AI answers.</p>
        <div className="window report-preview">
          <div className="window-bar"><span /><span /><span /><em>knownsite report · last 30 days · example</em></div>
          <table>
            <thead><tr><th>Crawler</th><th className="col-for">For</th><th>Visits</th><th>Verified</th></tr></thead>
            <tbody>
              <tr><td><strong>OAI-SearchBot</strong></td><td className="col-for">ChatGPT search</td><td>48</td><td className="ok">48 ✓</td></tr>
              <tr><td><strong>bingbot</strong></td><td className="col-for">Bing, Copilot, ChatGPT</td><td>112</td><td className="ok">112 ✓</td></tr>
              <tr><td><strong>Claude-SearchBot</strong></td><td className="col-for">Claude</td><td>19</td><td className="muted">no public list</td></tr>
              <tr><td><strong>PerplexityBot</strong></td><td className="col-for">Perplexity</td><td>23</td><td className="ok">21 ✓</td></tr>
            </tbody>
          </table>
          <div className="preview-foot">
            <span>Visitors from AI answers: <strong>ChatGPT 40</strong> · Perplexity 9 · Claude 3</span>
            <span className="bad">2 fake &ldquo;crawlers&rdquo; from the wrong IPs, not counted</span>
          </div>
        </div>
      </section>

      <section className="section">
        <p className="eyebrow" style={{ marginTop: 0 }}>Why Knownsite</p>
        <h2>Fixes the cause, and proves what worked</h2>
        <div className="grid">
          <div className="feature"><h3>Fixes, not just reports</h3><p>Monitoring tools tell you what&apos;s wrong. Knownsite fixes the technical side on every deploy.</p></div>
          <div className="feature"><h3>Proof of cause and effect</h3><p>You changed a page, engines were told, AI crawlers re-read it, answers started citing it, people arrived.</p></div>
        </div>
      </section>

      <section className="section">
        <p className="eyebrow" style={{ marginTop: 0 }}>Safe to add</p>
        <h2>Open, standard, and nothing sent to us</h2>
        <ul className="trust-list">
          <li><strong>Open source.</strong> MIT-licensed code, <a href="https://github.com/luisjsolis/knownsite">on GitHub</a>.</li>
          <li><strong>Open standard.</strong> The spec is CC BY 4.0, so any platform can adopt it.</li>
          <li><strong>Zero dependencies.</strong> One small npm package, nothing else pulled in.</li>
          <li><strong>Runs in your build.</strong> Your site and data never pass through us.</li>
          <li><strong>Documented methods only.</strong> Sitemaps, robots.txt, schema.org and IndexNow.</li>
          <li><strong>Verified crawlers.</strong> Each visit is checked against the operator&apos;s published addresses.</li>
          <li><strong>No lock-in.</strong> Plain files in your output. Remove it and your site still works.</li>
        </ul>
      </section>

      <section className="section">
        <p className="eyebrow" style={{ marginTop: 0 }}>Learn more</p>
        <h2>Free research on getting found by AI</h2>
        <div className="grid">
          {latest && (
            <Link className="feature resource" href={`/blog/${latest.slug}`}><span className="resource-kind">Research</span>
              <h3>{latest.title}</h3><p>{latest.summary}</p></Link>
          )}
          <Link className="feature resource" href="/study/ai-crawler-access"><span className="resource-kind">Study</span>
            <h3>Which top websites block AI crawlers?</h3><p>Robots.txt rules, llms.txt and readable homepages across the most-visited sites.</p></Link>
          <Link className="feature resource" href="/sites"><span className="resource-kind">Directory</span>
            <h3>How AI-ready is your category?</h3><p>Look up any site in the directory and see what AI assistants can read on it.</p></Link>
        </div>
        <p className="muted small"><Link href="/blog">All posts →</Link></p>
      </section>

      <section className="section">
        <p className="eyebrow" style={{ marginTop: 0 }}>Questions</p>
        <h2>Straight answers</h2>
        <div className="faq">
          <details><summary>Will Knownsite get me to the top of Google or ChatGPT?</summary>
            <p>No one can honestly promise rankings. Knownsite makes sure search engines and AI assistants can read every
              page, find it, and hear about changes quickly. What ranks still depends on your content and your competition.</p></details>
          <details><summary>Does it write content or build backlinks?</summary>
            <p>No. It doesn&apos;t generate articles or join link networks, the things search engines&apos; spam policies
              warn about. It works on the pages you already have.</p></details>
          <details><summary>Is it safe with Google?</summary>
            <p>Yes. It uses standard, documented methods: sitemaps, robots.txt, schema.org structured data and IndexNow
              notifications. Google doesn&apos;t use IndexNow, so for Google you submit your sitemap once in Search Console.</p></details>
          <details><summary>Does it work with my site builder?</summary>
            <p>Sites that build to HTML (Next.js, Astro, Hugo, Eleventy, plain HTML) work today, including Next.js without
              static export. Single-page apps (Vite, Bolt, Create React App) work through <code>knownsite prerender</code>.
              Run the free check first to see where you stand.</p></details>
          <details><summary>What does it cost?</summary>
            <p>The tool and the standard are free and open source. Paid plans add weekly tracking of what ChatGPT, Claude,
              Perplexity and Gemini say about you. <Link href="/pricing">See plans</Link>.</p></details>
          <details><summary>Do you collect my site&apos;s data?</summary>
            <p>The tool runs inside your own build; nothing is sent to us. The online check reads your public pages the
              way crawlers do and doesn&apos;t keep anything about you. Paid plans only see what you connect.</p></details>
        </div>
      </section>

      <section className="section about">
        <p className="eyebrow" style={{ marginTop: 0 }}>Who&apos;s behind it</p>
        <p>Knownsite is built by <strong>WellnessLabs</strong>, a small team that builds and runs its own sites, and kept
          finding that search engines and AI assistants couldn&apos;t read them. The standard and the tool are open, so
          any platform can adopt them. Questions? <a href={`mailto:${SALES_EMAIL}`}>{SALES_EMAIL}</a></p>
      </section>

      <div className="cta-band">
        <h2>Does ChatGPT recommend you?</h2>
        <p>Start with the free check. Install the open-source tool to fix what it finds. Track what ChatGPT, Claude,
          Perplexity and Gemini say about you every week when you&apos;re ready.</p>
        <div className="actions" style={{ marginBottom: 0 }}>
          <Link href="/check" className="btn">Run the free check <span className="arrow">→</span></Link>
          <Link href="/how-it-works" className="btn btn-ghost">Install from npm</Link>
          <Link href="/pricing" className="btn btn-ghost">See plans</Link>
        </div>
      </div>
    </>
  );
}
