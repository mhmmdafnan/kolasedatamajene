import { MONTHS_SHORT } from "../../utils/format";

/** Grafik batang 12 bulan. data: [{ month, value }] */
export default function MetricChart({ data, unit = "", label = "Grafik per bulan" }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="bar-chart" role="img" aria-label={label}>
      {data.map((d) => (
        <div className="bar-col" key={d.month} title={`${MONTHS_SHORT[d.month - 1]}: ${fmt(d.value)} ${unit}`.trim()}>
          <span className="bar-value">{d.value ? fmt(d.value) : ""}</span>
          <div className="bar" style={{ height: `${(d.value / max) * 100}%` }} />
          <span className="bar-label">{MONTHS_SHORT[d.month - 1]}</span>
        </div>
      ))}
    </div>
  );
}

export const fmt = (n) => Number(n || 0).toLocaleString("id-ID");

export function Progress({ value }) {
  if (value === null || value === undefined) return <span className="muted-small">—</span>;
  const tone = value >= 80 ? "good" : value >= 50 ? "mid" : "low";
  return (
    <span className="progress" title={`${value}%`}>
      <span className="progress-track"><span className={`progress-fill ${tone}`} style={{ width: `${value}%` }} /></span>
      <span className="progress-text">{value}%</span>
    </span>
  );
}

export function YearSelect({ year, years, onChange }) {
  const options = Array.from(new Set([year, new Date().getFullYear(), ...(years || [])])).sort((a, b) => b - a);
  return (
    <label className="year-tag">
      <select value={year} onChange={(e) => onChange(Number(e.target.value))} aria-label="Pilih tahun">
        {options.map((y) => <option key={y} value={y}>{y}</option>)}
      </select>
    </label>
  );
}
