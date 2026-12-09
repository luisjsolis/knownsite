/**
 * What to do next, by result. A site that already scores well doesn't need the open-source tool as much
 * as it needs to know whether AI assistants actually name it, so it gets the full scan with AI answers
 * first. Lower scores get the fix first (the tool), and the scan as a second option. Honest by design:
 * the score itself never changes to sell anything.
 */
export const SAMPLE_FROM = 80;

export default function NextStep({ score, url }: { score: number; url: string }) {
  let host = url;
  try { host = new URL(url).hostname.replace(/^www\./, ''); } catch {}

  if (score >= SAMPLE_FROM) {
    return (
      <div className="card next-step">
        <h3>AI can read your site. Does it recommend you?</h3>
        <p>This check shows what crawlers get from {host}. It can&rsquo;t show whether ChatGPT and Claude name you when
          your buyers ask, or who they name instead. The full scan with AI answers asks them 10 real buyer questions
          and shows who gets named and which pages they cite.</p>
        <p className="next-step-actions">
          <a className="button" href="/pricing#scan">Full scan + AI answers, $99</a>
          <a href="/pricing">See weekly tracking plans</a>
        </p>
      </div>
    );
  }
  return (
    <div className="card next-step">
      <h3>Fix the basics on every deploy</h3>
      <p>Most of the fixes below are automatic with the free, open-source tool: <code>npx knownsite init</code>, then
        add <code>knownsite build</code> after your build (<a href="/how-it-works">how it works</a>).</p>
      <p className="muted small">Want to know what AI assistants say about you today?{' '}
        <a href="/pricing#scan">Full scan + AI answers</a>: 10 buyer questions, the answers and who gets named.</p>
    </div>
  );
}
