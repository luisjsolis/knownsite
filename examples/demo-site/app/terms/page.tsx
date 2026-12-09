import Link from 'next/link';
import { pageMeta, SALES_EMAIL } from '../meta';

export const metadata = pageMeta('/terms', 'Terms of service',
  'The terms for using Knownsite: the free check, the MCP server and API, the directory data, and paid scans and plans.');

const UPDATED = '2026-12-07';

export default function Terms() {
  return (
    <>
      <p className="eyebrow">Legal</p>
      <h1>Terms of service</h1>
      <p className="muted">Last updated {UPDATED}</p>
      <p className="lede">Knownsite (knownsite.dev) is run by WellnessLabs. By using the site, the check, the MCP server, the API or
        a paid plan, you agree to these terms.</p>

      <h2>Using the free check, the MCP server and the API</h2>
      <ul>
        <li>Check only sites you own or have permission to check, or public sites for research, within the limits shown.</li>
        <li>Don&apos;t try to get around the limits, for example with many addresses or automated sign-ups, and don&apos;t
          overload, probe or attack the service.</li>
        <li>We may change limits, refuse requests or block access to keep the service working for everyone.</li>
      </ul>

      <h2>Directory data</h2>
      <p>The software directory, the API and the MCP server answers are published under{' '}
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>: you may reuse them if you credit Knownsite
        (knownsite.dev). Facts come from each company&apos;s own pages and are dated; prices and plans change, so check the source
        page before you rely on one. Listings are never paid for. See the <Link href="/api">API docs</Link>.</p>

      <h2>The open standard and the open-source tool</h2>
      <p>The <Link href="/spec">specification</Link> is licensed CC BY 4.0 and the knownsite npm package is MIT licensed. Those
        licenses, not these terms, cover them.</p>

      <h2>Paid scans and plans</h2>
      <ul>
        <li>Prices are on the <Link href="/pricing">pricing page</Link>. Payments are handled by Stripe.</li>
        <li>A one-time scan is delivered by email, usually within two business days. If we can&apos;t deliver it, we refund it.</li>
        <li>Monthly plans renew each month until you cancel. Cancel any time by emailing us; the plan runs to the end of the
          month you paid for.</li>
        <li>AI answers vary from day to day and between assistants. We report what the assistants said when we asked; we
          don&apos;t promise any ranking, mention or traffic.</li>
      </ul>

      <h2>No warranty</h2>
      <p>The service is provided as is. Scores, checks and reports are our best measurement at the time and may be incomplete
        or wrong. To the extent the law allows, we aren&apos;t liable for indirect or consequential losses, and our total
        liability is limited to what you paid us in the 12 months before the claim.</p>

      <h2>Changes</h2>
      <p>We may update these terms. We change the date at the top, and tell customers by email before a significant change
        takes effect.</p>

      <h2 id="contact">Contact</h2>
      <p>WellnessLabs, <a href={`mailto:${SALES_EMAIL}`}>{SALES_EMAIL}</a>. Privacy: see the <Link href="/privacy">privacy policy</Link>.</p>
    </>
  );
}
