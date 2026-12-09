import Link from 'next/link';
import { pageMeta } from '../meta';
import Checker from '../check/checker';

export const metadata = pageMeta('/aeo-checker', 'Free AEO checker: can AI read and cite your site?',
  'Free AEO check: what ChatGPT, Claude, Perplexity, Google and Bing crawlers get from your site, scored 0 to 100, with your top problems and fixes.');

const FAQ = [
  { q: 'What does an AEO checker check?', a: 'Whether answer engines can get to your site and understand it: if robots.txt or a firewall lets the AI and search crawlers in, if your text is in the HTML before JavaScript runs, if your pages say who you are and what you sell, and if you publish the files AI tools look for, such as a sitemap and llms.txt.' },
  { q: 'Does a high score mean ChatGPT will recommend me?', a: 'No. The score means AI assistants can read you. Whether they name you depends on what the rest of the web says about you and your competitors. The full scan with AI answers asks ChatGPT and Claude the questions your buyers ask and shows who they named.' },
  { q: 'Is it free?', a: 'The first check is free: your score, which crawlers can get in, and your three biggest problems with fixes. The full scan lists every problem and every check.' },
  { q: 'What is AEO?', a: 'Answer engine optimization: making sure AI assistants like ChatGPT, Claude and Perplexity can find your site, understand it and name you in their answers. It is also called GEO (generative engine optimization).' },
];

export default function AeoCheckerPage() {
  const ld = { '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) };
  return (
    <>
      <p className="eyebrow">Free AEO checker</p>
      <h1>Can AI assistants read and cite your site?</h1>
      <p className="lede">Answer engine optimization (AEO) starts with access. If ChatGPT, Claude or Perplexity can&apos;t get to
        your pages, or get an empty page, they can&apos;t name you. Check what each crawler actually gets, scored from 0 to 100,
        with your biggest problems and how to fix them.</p>
      <Checker api={process.env.NEXT_PUBLIC_CHECK_API ?? ''} siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? ''} />
      <p className="muted">The check reads your homepage, robots.txt, sitemap and llms.txt the way each crawler would:
        public pages only, a few requests, nothing stored about you.</p>

      <h2>What the AEO check looks at</h2>
      <ul>
        <li><strong>Can AI get in?</strong> Whether robots.txt and your firewall let in the crawlers behind ChatGPT search, Claude,
          Perplexity, Google and Bing.</li>
        <li><strong>Can it read the page?</strong> Whether your text is in the HTML or only appears after JavaScript runs. Many
          AI crawlers don&apos;t run JavaScript, so a site built that way looks empty to them.</li>
        <li><strong>Does it know who you are?</strong> Whether your pages say who runs the site, what you sell and what it costs,
          in a form machines can read.</li>
        <li><strong>Files for AI.</strong> A sitemap, llms.txt and Markdown copies of your pages, so assistants find the right
          pages and read them cleanly.</li>
      </ul>

      <h2>Being readable is step one. Being named is the goal.</h2>
      <p>A site can score 100 and still never be named, because assistants name the companies the rest of the web talks about.
        The <Link href="/pricing#scan">full scan with AI answers</Link> asks ChatGPT and Claude 10 questions your buyers ask and shows
        who they named instead of you, and which pages they cited. New to the term? Read <Link href="/blog/what-is-aeo">what AEO is
        and how it works</Link>.</p>

      <h2 id="faq">Questions</h2>
      {FAQ.map((f) => <div key={f.q}><h3>{f.q}</h3><p>{f.a}</p></div>)}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
    </>
  );
}
