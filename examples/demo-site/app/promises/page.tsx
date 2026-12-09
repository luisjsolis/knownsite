import Link from 'next/link';
import { pageMeta, SALES_EMAIL } from '../meta';

export const metadata = pageMeta('/promises', 'Our promises: what is free, and what we never sell',
  'What Knownsite gives away for free, what costs money, and what is never for sale: listings, rankings, facts and links.');

// Every line here must stay true. If a practice changes, change this page in the same commit.
export default function Promises() {
  return (
    <>
      <p className="eyebrow">Our promises</p>
      <h1>Free where we say free. Nothing we list is for sale.</h1>
      <p className="lede">
        Many directories and SEO tools list you without asking, then charge you to correct your page, ask you for a
        link back, or sell the top spots. We don&rsquo;t. Here is what is free, what costs money, and what we never sell.
      </p>

      <h2>Never for sale</h2>
      <ul>
        <li><strong>No paid placement.</strong> No one can pay to be listed, to rank higher in the directory, or to be
          named in our directory, API or MCP answers. Tools made by the Knownsite team are marked as ours.</li>
        <li><strong>No paid corrections.</strong> If a fact about your company is wrong or out of date, email{' '}
          <a href={`mailto:${SALES_EMAIL}`}>{SALES_EMAIL}</a> and we fix it, free. You don&rsquo;t need an account.</li>
        <li><strong>No link or badge required.</strong> We never ask for a link back, a badge or a review in exchange for a
          listing or a correction, and we don&rsquo;t sell links.</li>
        <li><strong>No made-up facts.</strong> Every fact in the directory has the exact quote from the company&rsquo;s own page,
          that page&rsquo;s address and the date we checked it. If the company doesn&rsquo;t say, we show &ldquo;not shown&rdquo;:
          we never guess.</li>
        <li><strong>Removal on request.</strong> Email us and your listing is removed within 7 days, no questions asked.
          Blocking <Link href="/bot">our crawler</Link> in robots.txt also keeps you out.</li>
        <li><strong>No ranking promises.</strong> No one can honestly promise a top spot on Google or in ChatGPT, so we
          don&rsquo;t.</li>
      </ul>

      <h2>Free, with no catch</h2>
      <ul>
        <li><strong>The open standard</strong> (<Link href="/spec">spec</Link>, CC BY 4.0) and <strong>the knownsite tool</strong>{' '}
          (<a href="https://github.com/luisjsolis/knownsite">MIT, open source</a>). It runs inside your own build and sends
          nothing to us.</li>
        <li><strong>The software directory, the <Link href="/api">JSON API</Link> and the MCP server.</strong> No key, no
          account. You may reuse the data, including commercially, if you credit Knownsite.</li>
        <li><strong>The <Link href="/sites">site directory</Link> and the <Link href="/study/ai-crawler-access">AI crawler study</Link>.</strong></li>
      </ul>

      <h2>Free, with a limit we state up front</h2>
      <ul>
        <li><strong>The <Link href="/check">online check</Link>:</strong> one free check every 30 days, no sign-up. It shows your
          score, which crawlers can get in and your three biggest problems, with fixes. The full list of problems is
          the paid full scan. Most fixes are free with the open-source tool either way.</li>
      </ul>

      <h2>What costs money</h2>
      <p>Weekly tracking of what ChatGPT, Claude, Perplexity and Gemini say about you, and one-time full scans. Every plan's price
        is on the <Link href="/pricing">pricing page</Link>, and you can cancel anytime. Paying never changes your directory listing or the facts we show about you.</p>

      <h2>Your data</h2>
      <p>The site sets no cookies and runs no analytics. What we keep, and for how long, is in the{' '}
        <Link href="/privacy">privacy policy</Link>.</p>

      <p className="muted small">If you find something on Knownsite that breaks one of these promises, tell us at{' '}
        <a href={`mailto:${SALES_EMAIL}`}>{SALES_EMAIL}</a> and we&rsquo;ll fix it.</p>
    </>
  );
}
