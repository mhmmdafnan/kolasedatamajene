import { useState } from "react";
import { Building2, CheckCircle2, Download, Eye, FileDown } from "lucide-react";
import { statsApi } from "../../api";
import { useToast } from "../../context/ToastContext";
import { useAsync } from "../../hooks/useAsync";
import { formatDate } from "../../utils/format";
import { StatCard } from "../ui/Cards";
import { AsyncContent, Empty } from "../ui/Feedback";
import PageTitle from "../ui/PageTitle";
import MetricChart, { fmt, Progress, YearSelect } from "./MetricChart";

const METRICS = [
  { key: "views", label: "Kunjungan", unit: "kunjungan" },
  { key: "visitors", label: "Pengunjung", unit: "pengunjung" },
  { key: "downloads", label: "Dokumen diakses", unit: "kali" },
  { key: "logins", label: "Login internal", unit: "login" },
  { key: "realisations", label: "Realisasi diinput", unit: "realisasi" },
  { key: "documents", label: "Dokumen diunggah", unit: "dokumen" },
];

/** Tampilan super admin: gambaran seluruh aplikasi. */
export default function OverviewStats({ onOpenInstitution }) {
  const toast = useToast();
  const [year, setYear] = useState(new Date().getFullYear());
  const [metric, setMetric] = useState("views");
  const [exporting, setExporting] = useState(false);
  const { data, loading, error, reload } = useAsync(() => statsApi.overview(year), [year]);
  const o = data?.data;
  const m = METRICS.find((x) => x.key === metric);

  async function exportXlsx() {
    setExporting(true);
    try {
      await statsApi.exportXlsx(year);
    } catch (err) {
      toast.error(err.message || "Gagal membuat file Excel.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <>
      <PageTitle
        kicker="EVALUASI"
        title="Statistik Penggunaan"
        desc="Mengukur pemanfaatan aplikasi: kunjungan, akses dokumen, dan keaktifan instansi."
        actions={(
          <>
            <YearSelect year={year} years={o?.available_years} onChange={setYear} />
            <button className="btn btn-primary btn-small" onClick={exportXlsx} disabled={exporting || !o}>
              <FileDown size={15} /> {exporting ? "Menyiapkan…" : "Ekspor Excel"}
            </button>
          </>
        )}
      />

      <AsyncContent loading={loading} error={error} onRetry={reload}>
        {o && (
          <>
            <p className="stats-note">
              {o.tracking_since
                ? `Data kunjungan tercatat sejak ${formatDate(o.tracking_since)}. `
                : "Data kunjungan mulai tercatat setelah fitur ini aktif. "}
              Hanya angka rekap yang disimpan, tanpa alamat IP atau identitas pengunjung.
            </p>

            <section className="stats-grid stats-grid-4">
              <StatCard icon={Eye} label="Kunjungan halaman" value={fmt(o.totals.views)} hint={`± ${fmt(o.totals.visitors)} pengunjung`} tone="blue" />
              <StatCard icon={Download} label="Dokumen diakses" value={fmt(o.totals.downloads)} hint="Dibuka atau diunduh" tone="green" />
              <StatCard icon={Building2} label="Instansi aktif" value={`${o.totals.institutions_active}/${o.totals.institutions_total}`} hint={`${fmt(o.totals.logins)} kali login`} tone="amber" />
              <StatCard icon={CheckCircle2} label="Kelengkapan dokumen" value={o.totals.completeness_pct === null ? "—" : `${o.totals.completeness_pct}%`} hint="Realisasi dengan 5 jenis dokumen" tone="blue" />
            </section>

            <section className="panel">
              <div className="panel-head">
                <div>
                  <h3>Tren per bulan</h3>
                  <p>{m.label} tahun {o.year}</p>
                </div>
              </div>
              <div className="metric-tabs" role="tablist" aria-label="Pilih data grafik">
                {METRICS.map((x) => (
                  <button key={x.key} role="tab" aria-selected={metric === x.key} className={metric === x.key ? "active" : ""} onClick={() => setMetric(x.key)}>
                    {x.label}
                  </button>
                ))}
              </div>
              <MetricChart data={o.monthly.map((d) => ({ month: d.month, value: d[metric] }))} unit={m.unit} label={`${m.label} per bulan`} />
            </section>

            <section className="content-grid">
              <div className="panel">
                <div className="panel-head"><div><h3>Halaman terpopuler</h3><p>Jumlah kunjungan tahun {o.year}</p></div></div>
                {o.top_pages.length ? (
                  <ol className="rank-list">
                    {o.top_pages.map((p) => <li key={p.page}><span>{p.label}</span><strong>{fmt(p.views)}</strong></li>)}
                  </ol>
                ) : <Empty title="Belum ada kunjungan" desc="Data muncul setelah ada yang membuka aplikasi." />}
              </div>
              <div className="panel">
                <div className="panel-head"><div><h3>Dokumen terpopuler</h3><p>Paling sering dibuka/diunduh</p></div></div>
                {o.top_documents.length ? (
                  <ol className="rank-list">
                    {o.top_documents.map((d) => (
                      <li key={`${d.entity_type}-${d.entity_id}`}>
                        <span>{d.name}<small className="rank-sub">{d.category}</small></span>
                        <strong>{fmt(d.downloads)}</strong>
                      </li>
                    ))}
                  </ol>
                ) : <Empty title="Belum ada unduhan" desc="Data muncul setelah dokumen dibuka atau diunduh." />}
              </div>
            </section>

            <section className="panel listing-panel">
              <div className="panel-head">
                <div>
                  <h3>Keaktifan per instansi</h3>
                  <p>Tahun {o.year}. Klik nama instansi untuk melihat detail.</p>
                </div>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>INSTANSI</th><th className="num">RENCANA</th><th className="num">REALISASI</th>
                      <th>KELENGKAPAN</th><th className="num">JADI SASARAN</th><th className="num">AKUN LOGIN</th><th className="num">DOKUMEN DIAKSES</th>
                    </tr>
                  </thead>
                  <tbody>
                    {o.institutions.map((i) => (
                      <tr key={i.id}>
                        <td><button className="text-link" onClick={() => onOpenInstitution(i.id)}>{i.name}</button></td>
                        <td className="num">{fmt(i.plans)}</td>
                        <td className="num">{fmt(i.realisations)}</td>
                        <td><Progress value={i.completeness_pct} /></td>
                        <td className="num">{fmt(i.targeted_realisations)}</td>
                        <td className="num">{i.active_users ? `${i.users_logged_in}/${i.active_users}` : "—"}</td>
                        <td className="num">{fmt(i.document_downloads)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </AsyncContent>
    </>
  );
}
