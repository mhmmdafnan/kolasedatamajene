import { useState } from "react";
import { ArrowUpRight, BookOpen, CalendarDays, CheckCircle2, ClipboardList, Download, Eye, FileText, Users } from "lucide-react";
import { dashboardApi, plansApi, statsApi } from "../api";
import { useAuth } from "../context/AuthContext";
import { useAsync } from "../hooks/useAsync";
import { formatDate, MONTHS_SHORT } from "../utils/format";
import { QuickLink, StatCard } from "../components/ui/Cards";
import { StatusBadge } from "../components/ui/Badges";
import { AsyncContent, Empty } from "../components/ui/Feedback";

function Hero({ onExplore }) {
  return (
    <section className="hero">
      <div className="hero-content">
        <div className="eyebrow">
          <span className="eyebrow-dot" /> PORTAL INFORMASI & SOSIALISASI
        </div>
        <h1>
          Dashboard KOLASE DATA
          <br />
          <em>Majene</em>
        </h1>
        <p>Memantau perencanaan, pelaksanaan, dan dokumentasi kegiatan sosialisasi statistik secara terintegrasi.</p>
        <button className="btn btn-light" onClick={onExplore}>
          Jelajahi kegiatan <ArrowUpRight size={16} />
        </button>
      </div>
      <div className="hero-art" aria-hidden="true">
        <div className="art-orbit orbit-one" />
        <div className="art-orbit orbit-two" />
        <div className="art-card">
          <div className="art-card-head"><span /> <span /> <span /></div>
          <div className="art-bars"><i /><i /><i /><i /><i /><i /><i /></div>
          <div className="art-line"><span /><span /><span /><span /><span /></div>
        </div>
        <div className="art-float">
          <CheckCircle2 size={18} />
          <span>Data terintegrasi</span>
        </div>
      </div>
    </section>
  );
}

/** Angka pemanfaatan portal untuk publik (tanpa data pribadi). */
function UsageStrip() {
  const { data } = useAsync(() => statsApi.publicSummary(), []);
  const u = data?.data;
  if (!u || !u.total_views) return null;
  const f = (n) => Number(n || 0).toLocaleString("id-ID");
  return (
    <section className="usage-strip" aria-label="Pemanfaatan portal">
      <div><Eye size={16} /><strong>{f(u.month_views)}</strong><span>kunjungan bulan ini</span></div>
      <div><Users size={16} /><strong>{f(u.total_views)}</strong><span>total kunjungan</span></div>
      <div><Download size={16} /><strong>{f(u.total_downloads)}</strong><span>dokumen diakses</span></div>
    </section>
  );
}

function MonthlyChart({ data }) {
  const max = Math.max(1, ...data.map((d) => d.total));
  return (
    <div className="bar-chart" role="img" aria-label="Jumlah realisasi per bulan">
      {data.map((d) => (
        <div className="bar-col" key={d.month} title={`${MONTHS_SHORT[d.month - 1]}: ${d.total} kegiatan`}>
          <span className="bar-value">{d.total || ""}</span>
          <div className="bar" style={{ height: `${(d.total / max) * 100}%` }} />
          <span className="bar-label">{MONTHS_SHORT[d.month - 1]}</span>
        </div>
      ))}
    </div>
  );
}

export default function DashboardPage({ onNavigate }) {
  const { isLoggedIn } = useAuth();
  const [year, setYear] = useState(new Date().getFullYear());
  const summary = useAsync(() => dashboardApi.get(year), [year, isLoggedIn]);
  const plans = useAsync(() => plansApi.list({ limit: 5 }), [isLoggedIn]);
  const s = summary.data?.data;
  const years = s?.available_years?.length ? Array.from(new Set([year, ...s.available_years])).sort((a, b) => b - a) : [year];

  return (
    <>
      <Hero onExplore={() => onNavigate("plans")} />
      <UsageStrip />

      <div className="section-heading">
        <div>
          <span className="section-kicker">RINGKASAN KEGIATAN</span>
          <h2>Ikhtisar sosialisasi</h2>
          <p>{isLoggedIn ? "Ringkasan seluruh data sosialisasi." : "Ringkasan berdasarkan data yang dipublikasikan."}</p>
        </div>
        <label className="year-tag">
          <CalendarDays size={15} />
          <select value={year} onChange={(e) => setYear(Number(e.target.value))} aria-label="Pilih tahun">
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </label>
      </div>

      <AsyncContent loading={summary.loading} error={summary.error} onRetry={summary.reload}>
        {s && (
          <>
            <section className="stats-grid stats-grid-4">
              <StatCard icon={CalendarDays} label="Rencana Sosialisasi" value={s.plans.total} hint={`${s.plans.completed} selesai`} tone="blue" />
              <StatCard icon={CheckCircle2} label="Realisasi Sosialisasi" value={s.realisations.total} hint={`${s.realisations.incidental} insidental`} tone="green" />
              <StatCard icon={ClipboardList} label="Rencana Berjalan" value={s.plans.planned} hint="Belum terlaksana" tone="amber" />
              <StatCard icon={FileText} label="Dokumen" value={s.documents.total} hint="Undangan, materi, notula, dll." tone="blue" />
            </section>

            <section className="content-grid">
              <div className="panel recent-panel">
                <div className="panel-head">
                  <div>
                    <h3>Realisasi per bulan</h3>
                    <p>Jumlah kegiatan terlaksana tahun {s.year}</p>
                  </div>
                </div>
                <MonthlyChart data={s.realisations_per_month} />
              </div>
              <div className="panel quick-panel">
                <div className="panel-head">
                  <div>
                    <h3>Instansi sasaran terbanyak</h3>
                    <p>Tahun {s.year}</p>
                  </div>
                </div>
                {s.top_institutions.length ? (
                  <ol className="rank-list">
                    {s.top_institutions.map((i) => (
                      <li key={i.id}><span>{i.name}</span><strong>{i.total}</strong></li>
                    ))}
                  </ol>
                ) : (
                  <Empty title="Belum ada data" desc="Belum ada realisasi pada tahun ini." />
                )}
              </div>
            </section>
          </>
        )}
      </AsyncContent>

      <section className="content-grid">
        <div className="panel recent-panel">
          <div className="panel-head">
            <div>
              <h3>Rencana terbaru</h3>
              <p>Daftar rencana yang dapat Anda akses</p>
            </div>
            <button className="text-link" onClick={() => onNavigate("plans")}>
              Lihat semua <ArrowUpRight size={15} />
            </button>
          </div>
          <AsyncContent loading={plans.loading} error={plans.error} onRetry={plans.reload}>
            {plans.data?.data?.length ? (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>KEGIATAN</th><th>INSTANSI SASARAN</th><th>JADWAL</th><th>STATUS</th></tr>
                  </thead>
                  <tbody>
                    {plans.data.data.map((p) => (
                      <tr key={p.id}>
                        <td><strong>{p.title}</strong><small>{p.year}</small></td>
                        <td>{p.target_institution_name || "—"}</td>
                        <td>{formatDate(p.planned_date)}</td>
                        <td><StatusBadge status={p.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty title="Belum ada rencana" desc="Rencana sosialisasi akan tampil di sini setelah tersedia." />
            )}
          </AsyncContent>
        </div>
        <div className="panel quick-panel">
          <div className="panel-head">
            <div>
              <h3>Akses cepat</h3>
              <p>Jelajahi informasi portal</p>
            </div>
          </div>
          <QuickLink icon={BookOpen} title="Penjelasan umum" desc="Tujuan dan ruang lingkup" onClick={() => onNavigate("general")} />
          <QuickLink icon={CalendarDays} title="Rencana sosialisasi" desc="Jadwal dan sasaran kegiatan" onClick={() => onNavigate("plans")} />
          <QuickLink icon={ClipboardList} title="Realisasi sosialisasi" desc="Kegiatan dan dokumentasi" onClick={() => onNavigate("realisations")} />
          <QuickLink icon={FileText} title="Dasar hukum" desc="Peraturan terkait" onClick={() => onNavigate("legal-bases")} />
          {isLoggedIn && <QuickLink icon={Users} title="Informasi tim & SK" desc="Data tim sosialisasi" onClick={() => onNavigate("team")} />}
        </div>
      </section>
    </>
  );
}
