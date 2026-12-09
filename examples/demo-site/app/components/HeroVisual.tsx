/**
 * Hero visual: an example Knownsite report (labelled as an example): how often AI answers name you vs
 * competitors, then the cause-and-effect timeline only Knownsite can show.
 */
const SHARE = [
  { name: 'Your brand', named: 7, you: true },
  { name: 'Competitor A', named: 12 },
  { name: 'Competitor B', named: 5 },
];
const OF = 20;
const STEPS = [
  { when: 'Tue 9:02', what: 'You updated /pricing', tone: 'neutral' },
  { when: 'Tue 9:04', what: 'Bing, Yandex and others told (IndexNow)', tone: 'ok' },
  { when: 'Wed 3:10', what: 'OAI-SearchBot re-read it · +18h', tone: 'ok' },
  { when: 'Fri', what: 'ChatGPT started citing /pricing', tone: 'accent' },
  { when: 'This week', what: '40 visitors from ChatGPT answers', tone: 'accent' },
];

export default function HeroVisual() {
  return (
    <div className="hero-visual" aria-label="Example Knownsite report">
      <div className="window">
        <div className="window-bar"><span /><span /><span /><em>knownsite report · example</em></div>
        <div className="share">
          <div className="share-title">Named in AI answers <span>· 20 buyer questions, this week</span></div>
          {SHARE.map((r) => (
            <div key={r.name} className={`share-row${r.you ? ' you' : ''}`}>
              <span className="share-name">{r.name}</span>
              <span className="share-bar"><i style={{ width: `${(r.named / OF) * 100}%` }} /></span>
              <span className="share-n">{r.named} of {OF}</span>
            </div>
          ))}
        </div>
        <ol className="timeline">
          {STEPS.map((s, i) => (
            <li key={s.what} className={`t-${s.tone}`} style={{ animationDelay: `${0.25 + i * 0.35}s` }}>
              <span className="t-dot" /><span className="t-when">{s.when}</span><span className="t-what">{s.what}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
