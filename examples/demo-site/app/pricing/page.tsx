import { pageMeta } from '../meta';
import Contact from './contact';
import { SALES_EMAIL } from '../meta';

export const metadata = pageMeta('/pricing', 'Pricing',
  'Free check and open-source tool. Pro and Business plans track what ChatGPT, Claude, Perplexity and Gemini say about you every week.');

// One-time scans (sold from the check's paywall, /pricing#scan). Delivered by email within 1 business day.
const SCANS = [
  { id: 'scan', name: 'Full scan', price: '$29', note: 'one time', link: process.env.NEXT_PUBLIC_STRIPE_SCAN_LINK,
    features: ['Every problem search engines and AI assistants find on your site, with the fix for each',
      'What each crawler gets: Google, Bing, ChatGPT, Claude, Perplexity', 'One re-check within 30 days'] },
  { id: 'scan-ai', name: 'Full scan + AI answers', price: '$99', note: 'one time', link: process.env.NEXT_PUBLIC_STRIPE_SCAN_AI_LINK, featured: true,
    features: ['Everything in the full scan', '10 questions your buyers ask, put to ChatGPT and Claude: whether you\'re named, who\'s named instead, which pages they cite',
      '$99 credited toward Pro if you start within 30 days'] },
];

const PLANS = [
  {
    id: 'free', name: 'Free', price: '$0', note: 'forever',
    features: ['Free sample check: your score, which crawlers get in, your top 3 problems', 'Open-source tool: readable pages, sitemap, structured data, change notifications and signed records on every deploy', 'Discovery report: which crawlers came back after a change, visitors from AI answers'],
    cta: { label: 'Check your site', href: '/check' },
  },
  {
    id: 'pro', name: 'Pro', price: '$199', note: 'per month',
    features: ['1 site', '20 buyer questions tracked weekly', 'ChatGPT and Claude', 'Weekly report: where you were mentioned, which pages got cited'],
    link: process.env.NEXT_PUBLIC_STRIPE_PRO_LINK,
  },
  {
    id: 'business', name: 'Business', price: '$600', note: 'per month', featured: true,
    features: ['Up to 3 sites', '50 buyer questions per site, weekly', 'ChatGPT, Claude, Perplexity and Gemini', 'Competitor tracking: who gets named instead of you', 'Weekly report with recommended changes, and proof of what worked: change → recrawl → citation → visitors', 'Onboarding call'],
    link: process.env.NEXT_PUBLIC_STRIPE_BUSINESS_LINK,
  },
];

export default function Pricing() {
  // The contact form posts to the check API, but only once leads storage is live (NEXT_PUBLIC_LEADS_ON=1).
  const api = process.env.NEXT_PUBLIC_LEADS_ON === '1' ? process.env.NEXT_PUBLIC_CHECK_API ?? '' : '';
  return (
    <>
      <p className="eyebrow">Pricing</p>
      <h1>Know what AI says about you, and prove what works.</h1>
      <p className="lede">Monitoring tools tell you what AI says. Knownsite also fixes the technical side on every deploy
        and shows cause and effect: you changed a page, engines were told, AI crawlers re-read it, AI answers started
        citing it, people arrived.</p>
      <div className="plans">
        {PLANS.map((p) => (
          <div key={p.id} className={`card plan${p.featured ? ' featured' : ''}`}>
            <h2>{p.name}</h2>
            <div className="price">{p.price} <span>{p.note}</span></div>
            <ul>{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
            {p.cta ? <a className="button" href={p.cta.href}>{p.cta.label}</a>
              : p.link ? <a className="button" href={p.link}>Start {p.name}</a>
              : api ? <a className="button" href={`?plan=${p.id}#talk`}>Get {p.name}</a>
              : <a className="button" href={`mailto:${SALES_EMAIL}?subject=Knownsite%20${p.name}`}>Email us</a>}
            {!p.cta && p.link && <a className="muted small" href={api ? `?plan=${p.id}#talk` : `mailto:${SALES_EMAIL}?subject=Knownsite%20${p.name}`}>or talk to us first</a>}
          </div>
        ))}
      </div>
      <div className="card founding">
        <strong>Founding customers:</strong> the first 10 Business customers pay <strong>$400/month</strong>, locked in for
        their first 12 months, in exchange for letting us share their results as a case study.{' '}
        {api ? <a href="?plan=business#talk">Ask for a founding code</a> : <>Email <a href={`mailto:${SALES_EMAIL}?subject=Founding%20code`}>{SALES_EMAIL}</a> for a founding code.</>}
      </div>
      <h2 id="scan">One-time full scan</h2>
      <p>Not ready for weekly tracking? Get the complete picture once. Delivered by email within one business day.</p>
      <div className="plans scans">
        {SCANS.map((p) => (
          <div key={p.id} className={`card plan${p.featured ? ' featured' : ''}`}>
            <h3>{p.name}</h3>
            <div className="price">{p.price} <span>{p.note}</span></div>
            <ul>{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
            <a className="btn btn-primary" href={p.link ?? `mailto:${SALES_EMAIL}?subject=${encodeURIComponent(`Knownsite ${p.name}`)}`}>
              {p.link ? `Buy the ${p.name.toLowerCase()}` : 'Email us'}</a>
          </div>
        ))}
      </div>

      <p className="muted">Early access: weekly reports arrive by email while the dashboard is being built. Cancel anytime.</p>

      <h2>Why not just ask ChatGPT yourself?</h2>
      <table><tbody>
        <tr><td><strong>Your own ChatGPT is personalized.</strong> It remembers your chats and may know your business, so it
          can mention you when it wouldn&apos;t for a stranger.</td><td>We ask every question fresh, with no history or memory:
          much closer to what a new customer sees.</td></tr>
        <tr><td>One question, one assistant, one moment.</td><td>20 to 50 questions across ChatGPT, Claude, Perplexity and Gemini,
          every week, automatically.</td></tr>
        <tr><td>An anecdote: &ldquo;it mentioned us once.&rdquo;</td><td>Numbers over time: mentioned in 12 of 50 answers, up from 4;
          which competitors are named instead, and how often.</td></tr>
        <tr><td>You see the answer, not why.</td><td>The pages each assistant cited, for you and for your competitors: what it
          actually read.</td></tr>
        <tr><td>No link to what you changed.</td><td>Cause and effect: you changed a page, engines were told, AI crawlers re-read
          it, answers started citing it, visitors arrived.</td></tr>
        <tr><td>You still have to fix things.</td><td>The technical fixes happen on every deploy, plus recommended changes each week.</td></tr>
      </tbody></table>
      <p className="muted">Answers can vary from person to person and day to day; that&apos;s why we track many questions every week
        instead of trusting one.</p>
      <h2 id="talk">Talk to us</h2>
      {api ? <Contact api={api} /> : <p>Email <a href={`mailto:${SALES_EMAIL}`}>{SALES_EMAIL}</a> with your site and questions. We reply within one business day.</p>}
    </>
  );
}
