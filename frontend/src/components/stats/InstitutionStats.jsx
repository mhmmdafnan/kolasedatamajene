import { useState } from "react";
import { ArrowLeft, CalendarDays, CheckCircle2, ClipboardList, Download } from "lucide-react";
import { statsApi } from "../../api";
import { useAsync } from "../../hooks/useAsync";
import { formatDate } from "../../utils/format";
import { StatCard } from "../ui/Cards";
import { AsyncContent, Empty } from "../ui/Feedback";
import PageTitle from "../ui/PageTitle";
import MetricChart, { fmt, Progress, YearSelect } from "./MetricChart";

/** Statistik satu instansi. Pengguna internal hanya melihat instansinya sendiri. */
export default function InstitutionStats({ institutionId, onBack }) {
  const [year, setYear] = useState(new Date().getFullYear());
  const { data, loading, error, reload } = useAsync(
    () => statsApi.institution({ year, institution_id: institutionId }),
    [year, institutionId]
  );
  const s = data?.data;
  const i = s?.institution;

  return (
    <>
      <PageTitle
        kicker={onBack ? "STATISTIK INSTANSI" : "STATISTIK INSTANSI ANDA"}
        title={i?.name || "Statistik Penggunaan"}
        desc="Kontribusi instansi dalam mengisi data sosialisasi dan pemanfaatan dokumennya."
        actions={(
          <>
            {onBack && (
              <button className="btn btn-outline btn-small" onClick={onBack}>
                <ArrowLeft size={15} /> Semua instansi
              </button>
            )}
            <YearSelect year={year} onChange={setYear} />
          </>
        )}
      />

      <AsyncContent loading={loading} error={error} onRetry={reload}>
        {s && (
          <>
            <section className="stats-grid stats-grid-4">
              <StatCard icon={CalendarDays} label="Rencana diinput" value={fmt(i.plans)} hint={`${fmt(i.plans_completed)} selesai`} tone="blue" />
              <StatCard icon={ClipboardList} label="Realisasi diinput" value={fmt(i.realisations)} hint={`Jadi sasaran ${fmt(i.targeted_realisations)} kegiatan`} tone="green" />
              <StatCard icon={CheckCircle2} label="Kelengkapan dokumen" value={i.completeness_pct === null ? "—" : `${i.completeness_pct}%`} hint={`${fmt(i.complete_realisations)} dari ${fmt(i.realisations)} realisasi`} tone="amber" />
              <StatCard icon={Download} label="Dokumen diakses" value={fmt(i.document_downloads)} hint="Dokumen instansi ini dibuka/diunduh" tone="blue" />
            </section>

            <section className="content-grid">
              <div className="panel">
                <div className="panel-head"><div><h3>Realisasi per bulan</h3><p>Diinput instansi ini, tahun {s.year}</p></div></div>
                <MetricChart data={s.realisations_per_month.map((d) => ({ month: d.month, value: d.total }))} unit="realisasi" label="Realisasi per bulan" />
              </div>
              <div className="panel">
                <div className="panel-head">
                  <div>
                    <h3>Dokumen belum lengkap</h3>
                    <p>Lengkapi supaya kelengkapan mencapai 100%</p>
                  </div>
                  <Progress value={i.completeness_pct} />
                </div>
                {s.incomplete_realisations.length ? (
                  <ul className="todo-list">
                    {s.incomplete_realisations.map((r) => (
                      <li key={r.id}>
                        <strong>{r.title}</strong>
                        <span className="muted-small">{formatDate(r.actual_date)} · belum ada: {r.missing.join(", ")}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <Empty icon={CheckCircle2} title="Semua lengkap" desc="Tidak ada realisasi yang kekurangan dokumen pada tahun ini." />
                )}
              </div>
            </section>
          </>
        )}
      </AsyncContent>
    </>
  );
}
