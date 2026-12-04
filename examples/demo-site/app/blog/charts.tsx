// Charts for blog posts, rendered to plain HTML at build time: no script, and the numbers stay in the
// page text, so search engines and AI crawlers read them too. Bars carry identity in text (label, tag,
// value); color only says which series. Hovering a row shows its full sentence (native title).

export type Figure =
  | { kind: 'stats'; items: { value: string; label: string }[] }
  | { kind: 'bars'; title: string; note?: string; of: number; unit: string; rows: { label: string; value: number; tag?: string }[] }
  | { kind: 'paired'; title: string; note?: string; of: number; unit: string; series: [string, string];
      rows: { label: string; values: [number, number] }[] };

const pct = (v: number, of: number) => `${of ? Math.max(v ? 2 : 0, (v / of) * 100) : 0}%`;

function Caption({ title, note }: { title: string; note?: string }) {
  return (
    <figcaption>
      <strong>{title}</strong>
      {note && <span className="muted"> {note}</span>}
    </figcaption>
  );
}

export function Chart({ f }: { f: Figure }) {
  if (f.kind === 'stats') {
    return (
      <div className="kpis">
        {f.items.map((s) => (
          <div className="kpi" key={s.label}><span className="kpi-value">{s.value}</span><span className="kpi-label">{s.label}</span></div>
        ))}
      </div>
    );
  }
  if (f.kind === 'bars') {
    return (
      <figure className="chart">
        <Caption title={f.title} note={f.note} />
        {f.rows.map((r) => (
          <div className="chart-row" key={r.label} title={`${r.label}: ${r.value} of ${f.of} ${f.unit}`}>
            <span className="chart-label">{r.label}{r.tag && <span className="chart-tag">{r.tag}</span>}</span>
            <span className="chart-track"><span className="chart-bar s1" style={{ width: pct(r.value, f.of) }} /></span>
            <span className="chart-value">{r.value}</span>
          </div>
        ))}
        <div className="chart-axis"><span>0</span><span>{f.of} {f.unit}</span></div>
      </figure>
    );
  }
  return (
    <figure className="chart">
      <Caption title={f.title} note={f.note} />
      <div className="chart-legend">
        <span><i className="key s1" />{f.series[0]}</span>
        <span><i className="key s2" />{f.series[1]}</span>
      </div>
      {f.rows.map((r) => (
        <div className="chart-row paired" key={r.label}
          title={`${r.label}: ${f.series[0]} ${r.values[0]} of ${f.of}, ${f.series[1]} ${r.values[1]} of ${f.of}`}>
          <span className="chart-label">{r.label}</span>
          <span className="chart-pair">
            {r.values.map((v, i) => (
              <span className="chart-sub" key={i}>
                <span className="chart-track"><span className={`chart-bar s${i + 1}`} style={{ width: pct(v, f.of) }} /></span>
                <span className="chart-value">{v}<span className="sr-only"> ({f.series[i]})</span></span>
              </span>
            ))}
          </span>
        </div>
      ))}
      <div className="chart-axis"><span>0</span><span>{f.of} {f.unit}</span></div>
    </figure>
  );
}
