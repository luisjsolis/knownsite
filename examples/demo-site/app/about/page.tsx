import Link from 'next/link';
import { pageMeta, SALES_EMAIL } from '../meta';

export const metadata = pageMeta('/about', 'About Knownsite',
  'Who runs Knownsite, what is free and open source, what the paid plans do, and how to reach us.');

export default function About() {
  return (
    <>
      <p className="eyebrow">About</p>
      <h1>About Knownsite</h1>
      <p className="lede">
        Knownsite helps businesses get found and named by search engines and AI assistants such as ChatGPT, Claude,
        Perplexity and Gemini. It is made by WellnessLabs.
      </p>

      <h2>What we make</h2>
      <ul>
        <li><strong>An open standard</strong> (<Link href="/spec">the Knownsite spec</Link>, CC BY 4.0) for how a website
          tells search engines and AI assistants about itself and its changes when it is deployed.</li>
        <li><strong>The knownsite tool</strong> (<a href="https://github.com/luisjsolis/knownsite">open source, MIT</a>),
          which runs in a site&rsquo;s own build: sitemap, structured data, llms.txt, Markdown copies of pages and change
          notifications. It sends nothing to us.</li>
        <li><strong>A free <Link href="/check">site check</Link></strong> that scores how readable a site is for search
          engines and AI assistants, and lists what to fix.</li>
        <li><strong>A <Link href="/sites">software directory</Link></strong> and free <Link href="/api">API</Link>: prices
          and plans quoted from each company&rsquo;s own pages, with the source and the date we checked.</li>
        <li><strong><Link href="/pricing">Paid plans</Link></strong> for marketing teams and agencies: we ask AI
          assistants the questions your buyers ask, every week, and report who gets named, which pages get cited and
          what changed after you made a fix.</li>
      </ul>

      <h2>How we work</h2>
      <p>
        No one can pay to be listed, ranked or named by us, and corrections are free. The full list is on{' '}
        <Link href="/promises">our promises</Link> page.
      </p>

      <h2>Contact</h2>
      <p>
        Email <a href={`mailto:${SALES_EMAIL}`}>{SALES_EMAIL}</a>. We reply within one business day.
      </p>
    </>
  );
}
