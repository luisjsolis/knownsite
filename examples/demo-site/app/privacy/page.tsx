import Link from 'next/link';
import { pageMeta, SALES_EMAIL } from '../meta';

export const metadata = pageMeta('/privacy', 'Privacy policy',
  'What Knownsite collects when you use the site, the free check, the MCP server and paid plans, why, how long it is kept, and who it is shared with.');

const UPDATED = '2026-12-07';

export default function Privacy() {
  return (
    <>
      <p className="eyebrow">Legal</p>
      <h1>Privacy policy</h1>
      <p className="muted">Last updated {UPDATED}</p>
      <p className="lede">Knownsite (knownsite.dev) is run by WellnessLabs. We collect as little as we can: no ads, no tracking
        cookies, no analytics scripts, and we never sell data.</p>

      <h2>Browsing the site</h2>
      <p>The site sets no cookies and runs no analytics. Our hosting provider (Google Firebase and Google Cloud) keeps
        standard request logs, which include your IP address and browser, for up to 30 days, to run and secure the service.</p>

      <h2>The free check</h2>
      <ul>
        <li><strong>The site you check.</strong> We fetch its public pages, as a crawler would, and keep the result in memory for
          about 10 minutes so a repeat check is fast.</li>
        <li><strong>Your IP address, hashed.</strong> To allow one free check every 30 days, we store a one-way hash of your IP
          address (not the address itself), the site you checked and the date. The record is replaced the next time you
          check. Your address itself is held only briefly in memory for rate limits, never written to storage.</li>
        <li><strong>Bot protection.</strong> The check form uses Cloudflare Turnstile to tell people from bots. Cloudflare
          processes your browser and network details for that purpose under its own privacy policy.</li>
      </ul>

      <h2>The MCP server and API</h2>
      <p>When an assistant or app calls our MCP server (knownsite.dev/mcp) or the public API, we log which tool was called and
        whether the answer came from cache. We don&apos;t store the questions asked or the text sent to the tool. Your IP
        address is held only briefly in memory for rate limits, never written to storage. We receive only what the assistant sends to the
        tool, never your conversation, chat history or files.</p>

      <h2>Customers</h2>
      <ul>
        <li><strong>Contact details</strong> you send us by email, to deliver what you bought and to reply to you.</li>
        <li><strong>Payments</strong> are handled by Stripe. We never see or store your card number; Stripe tells us what was
          paid and the email used.</li>
        <li><strong>Your questions and competitors</strong>, which you enter on your private questions page, and the results of
          tracking them: the AI answers, the companies named and the pages cited.</li>
        <li><strong>Private links.</strong> Your report and questions pages open with a link only you receive. We store a hash of
          the link, not the link itself.</li>
        <li><strong>Visit data for connected sites.</strong> If you connect your site, we record visits from search and AI
          crawlers, and visits that arrive from AI answers. For people, we record the page, the time and which assistant they
          came from, never their IP address or browser.</li>
      </ul>
      <p>To track AI answers, we send your approved questions to AI providers (such as OpenAI, Anthropic and Google) through
        their APIs. The questions are about your market, not about any person.</p>

      <h2>Who we share data with</h2>
      <p>Only the providers that run the service for us: Google Cloud and Firebase (hosting and storage, in the United States),
        Cloudflare (bot protection, DNS), Stripe (payments) and the AI providers above. We don&apos;t sell or rent data, and we
        don&apos;t share it for advertising.</p>

      <h2>How long we keep it</h2>
      <p>Request logs: up to 30 days. Free-check records: until your next check replaces them. Customer data: while you are a
        customer, and deleted within 90 days after you leave unless the law requires us to keep it (for example, payment
        records).</p>

      <h2>Your choices</h2>
      <p>You can ask us to show you, correct or delete data about you, or to stop using it, by emailing{' '}
        <a href={`mailto:${SALES_EMAIL}`}>{SALES_EMAIL}</a>. We reply within 30 days. To keep KnownsiteBot off your site, see{' '}
        <Link href="/bot">how to block it</Link>.</p>

      <h2>Changes</h2>
      <p>If we change this policy, we update this page and the date at the top. For a significant change, we tell customers by
        email first.</p>

      <h2 id="contact">Contact</h2>
      <p>WellnessLabs, <a href={`mailto:${SALES_EMAIL}`}>{SALES_EMAIL}</a>.</p>
    </>
  );
}
