import React, { useCallback, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  FileText,
  Globe2,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import "./styles.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:4000/api";
async function api(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    credentials: "include",
    headers: {
      ...(options.body && !(options.body instanceof FormData)
        ? { "Content-Type": "application/json" }
        : {}),
      ...options.headers,
    },
    ...options,
  });
  const data =
    response.status === 204 ? {} : await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Permintaan gagal.");
  return data;
}

function App() {
  const [page, setPage] = useState("dashboard");
  const [user, setUser] = useState({ role: "public" });
  const [metrics, setMetrics] = useState({
    plans: 0,
    realisations: 0,
    pending: 0,
  });
  const [general, setGeneral] = useState({
    title: "Pembinaan Statistik",
    body: "Pembinaan statistik merupakan upaya meningkatkan kualitas penyelenggaraan statistik sektoral dan pemanfaatan data.",
  });
  const [plans, setPlans] = useState([]);
  const [realisations, setRealisations] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [realForm, setRealForm] = useState({
    plan_id: "",
    title: "",
    target_institution: "",
    actual_date: "",
    location: "",
    description: "",
    results: "",
    is_incidental: false,
    status: "draft",
    visibility: "internal",
  });
  const [docForm, setDocForm] = useState({
    realisation_id: "",
    document_type: "invitation",
    visibility: "internal",
    file: null,
  });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loginOpen, setLoginOpen] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [loading, setLoading] = useState(true);
  const [login, setLogin] = useState({ email: "", password: "" });
  const [planForm, setPlanForm] = useState({
    year: new Date().getFullYear(),
    title: "",
    target_institution: "",
    objective: "",
    topic: "",
    planned_date: "",
    responsible_person: "",
    status: "planned",
    visibility: "internal",
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [dash, content, p, r, d, me] = await Promise.all([
        api("/dashboard"),
        api("/content/general"),
        api("/plans"),
        api("/realisations"),
        api("/documents"),
        api("/auth/me").catch(() => ({ user: { role: "public" } })),
      ]);
      setMetrics(dash.metrics);
      setGeneral(content.content || general);
      setPlans(p.plans || []);
      setRealisations(r.realisations || []);
      setDocuments(d.documents || []);
      setUser(me.user || { role: "public" });
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);
  const isAdmin = user.role === "admin";
  const isInternal = ["admin", "internal"].includes(user.role);

  async function doLogin(e) {
    e.preventDefault();
    setError("");
    try {
      const result = await api("/auth/login", {
        method: "POST",
        body: JSON.stringify(login),
      });
      setUser(result.user);
      setLoginOpen(false);
      setLogin({ email: "", password: "" });
      setNotice("Berhasil login.");
      await load();
    } catch (e2) {
      setError(e2.message);
    }
  }
  async function doLogout() {
    try {
      await api("/auth/logout", { method: "POST" });
      setUser({ role: "public" });
      setPage("dashboard");
      setNotice("Berhasil logout.");
      await load();
    } catch (e) {
      setError(e.message);
    }
  }
  async function createPlan(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      await api("/plans", {
        method: "POST",
        body: JSON.stringify({
          ...planForm,
          planned_date: planForm.planned_date || null,
          year: Number(planForm.year),
        }),
      });
      setPlanForm({
        year: new Date().getFullYear(),
        title: "",
        target_institution: "",
        objective: "",
        topic: "",
        planned_date: "",
        responsible_person: "",
        status: "planned",
        visibility: "internal",
      });
      setNotice("Rencana berhasil ditambahkan.");
      await load();
    } catch (e2) {
      setError(e2.message);
    }
  }
  async function deletePlan(id) {
    if (
      !window.confirm(
        "Hapus rencana ini? Realisasi terkait akan tetap tersimpan.",
      )
    )
      return;
    try {
      await api(`/plans/${id}`, { method: "DELETE" });
      setNotice("Rencana dihapus.");
      await load();
    } catch (e) {
      setError(e.message);
    }
  }
  async function createRealisation(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    try {
      await api("/realisations", {
        method: "POST",
        body: JSON.stringify({
          ...realForm,
          plan_id: realForm.plan_id || null,
          actual_date: realForm.actual_date || null,
        }),
      });
      setRealForm({
        plan_id: "",
        title: "",
        target_institution: "",
        actual_date: "",
        location: "",
        description: "",
        results: "",
        is_incidental: false,
        status: "draft",
        visibility: "internal",
      });
      setNotice("Realisasi berhasil ditambahkan.");
      await load();
    } catch (e2) {
      setError(e2.message);
    }
  }
  async function uploadDocument(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    if (!docForm.file || !docForm.realisation_id) {
      setError("Pilih realisasi dan file dokumen.");
      return;
    }
    const fd = new FormData();
    fd.append("file", docForm.file);
    fd.append("realisation_id", docForm.realisation_id);
    fd.append("document_type", docForm.document_type);
    fd.append("visibility", docForm.visibility);
    try {
      await api("/documents", { method: "POST", body: fd });
      setDocForm({ ...docForm, file: null });
      setNotice("Dokumen berhasil diunggah.");
      await load();
    } catch (e2) {
      setError(e2.message);
    }
  }
  async function deleteRealisation(id) {
    if (!window.confirm("Hapus realisasi dan dokumen terkait?")) return;
    try {
      await api(`/realisations/${id}`, { method: "DELETE" });
      setNotice("Realisasi dihapus.");
      await load();
    } catch (e) {
      setError(e.message);
    }
  }

  const nav = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "general", label: "Penjelasan Umum", icon: BookOpen },
    { id: "plans", label: "Rencana Pembinaan", icon: CalendarDays },
    { id: "realisations", label: "Realisasi Pembinaan", icon: ClipboardList },
    ...(isInternal
      ? [
          { id: "team", label: "Informasi Tim & SK", icon: Users },
          { id: "law", label: "Dasar Hukum", icon: FileText },
        ]
      : []),
  ];
  function go(id) {
    setPage(id);
    setMobileNav(false);
    setError("");
    setNotice("");
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? "open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">
            <img src="/assets/img/Kolase Data (2).png" alt="Logo Kolase Data" />
          </div>
          <div>
            <strong>KOLASE DATA</strong>
            <span>MAJENE</span>
          </div>
          <button
            className="icon-button mobile-close"
            onClick={() => setMobileNav(false)}
            aria-label="Tutup menu"
          >
            <X size={18} />
          </button>
        </div>
        <div className="nav-caption">MENU UTAMA</div>
        <nav>
          {nav.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${page === item.id ? "active" : ""}`}
              onClick={() => go(item.id)}
            >
              <item.icon size={18} />
              <span>{item.label}</span>
              {page === item.id && <span className="nav-active-dot" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="access-card">
            <div className="access-icon">
              <ShieldCheck size={17} />
            </div>
            <div>
              <strong>
                {isAdmin
                  ? "Administrator"
                  : isInternal
                    ? "Akses Internal"
                    : "Akses Publik"}
              </strong>
              <p>
                {isAdmin
                  ? "Kelola data aplikasi"
                  : isInternal
                    ? "Mode baca internal"
                    : "Informasi terbuka"}
              </p>
            </div>
          </div>
          <div className="sidebar-foot">
            Kolase Data Majene
            <br />© {new Date().getFullYear()} BPS Kabupaten Majene
          </div>
        </div>
      </aside>
      {mobileNav && (
        <button
          className="mobile-scrim"
          onClick={() => setMobileNav(false)}
          aria-label="Tutup navigasi"
        />
      )}
      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="icon-button mobile-menu"
              onClick={() => setMobileNav(true)}
              aria-label="Buka menu"
            >
              <Menu size={20} />
            </button>
            <div className="breadcrumb">
              Portal <span>/</span>{" "}
              <strong>
                {nav.find((n) => n.id === page)?.label ||
                  { team: "Informasi Tim & SK", law: "Dasar Hukum" }[page] ||
                  "Dashboard"}
              </strong>
            </div>
          </div>
          <div className="topbar-actions">
            <span className={`role-pill ${user.role}`}>
              {user.role === "public" ? (
                <Globe2 size={14} />
              ) : user.role === "admin" ? (
                <ShieldCheck size={14} />
              ) : (
                <Users size={14} />
              )}{" "}
              {user.role === "public"
                ? "Publik"
                : user.role === "admin"
                  ? "Admin"
                  : "Internal"}
            </span>
            {isInternal ? (
              <button className="btn btn-outline btn-small" onClick={doLogout}>
                <LogOut size={15} /> Keluar
              </button>
            ) : (
              <button
                className="btn btn-primary btn-small"
                onClick={() => setLoginOpen(true)}
              >
                <LogIn size={15} /> Login Internal
              </button>
            )}
          </div>
        </header>
        <div className="page-content">
          {error && (
            <div className="alert alert-error">
              {error}
              <button onClick={() => setError("")} aria-label="Tutup pesan">
                <X size={15} />
              </button>
            </div>
          )}
          {notice && (
            <div className="alert alert-success">
              {notice}
              <button onClick={() => setNotice("")} aria-label="Tutup pesan">
                <X size={15} />
              </button>
            </div>
          )}
          {page === "dashboard" && (
            <>
              <section className="hero">
                <div className="hero-content">
                  <div className="eyebrow">
                    <span className="eyebrow-dot" /> PORTAL INFORMASI &
                    PEMBINAAN
                  </div>
                  <h1>
                    Dashboard KOLASE DATA 
                    <br />
                    <em>Majene</em>
                  </h1>
                  <p>
                    Memantau perencanaan, pelaksanaan, dan dokumentasi kegiatan
                    pembinaan statistik secara terintegrasi.
                  </p>
                  <button className="btn btn-light" onClick={() => go("plans")}>
                    Jelajahi kegiatan <ArrowUpRight size={16} />
                  </button>
                </div>
                <div className="hero-art">
                  <div className="art-orbit orbit-one" />
                  <div className="art-orbit orbit-two" />
                  <div className="art-card">
                    <div className="art-card-head">
                      <span /> <span /> <span />
                    </div>
                    <div className="art-bars">
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                    </div>
                    <div className="art-line">
                      <span />
                      <span />
                      <span />
                      <span />
                      <span />
                    </div>
                  </div>
                  <div className="art-float">
                    <CheckCircle2 size={18} />
                    <span>Data terintegrasi</span>
                  </div>
                </div>
              </section>
              <div className="section-heading">
                <div>
                  <span className="section-kicker">RINGKASAN KEGIATAN</span>
                  <h2>Ikhtisar pembinaan</h2>
                  <p>
                    Ringkasan berdasarkan data yang dapat diakses oleh peran
                    Anda.
                  </p>
                </div>
                <div className="year-tag">
                  <CalendarDays size={15} /> {new Date().getFullYear()}
                </div>
              </div>
              <section className="stats-grid">
                <StatCard
                  icon={CalendarDays}
                  label="Rencana Pembinaan"
                  value={metrics.plans}
                  hint="Kegiatan tercatat"
                  tone="blue"
                />
                <StatCard
                  icon={CheckCircle2}
                  label="Realisasi Pembinaan"
                  value={metrics.realisations}
                  hint="Kegiatan terlaksana"
                  tone="green"
                />
                <StatCard
                  icon={ClipboardList}
                  label="Rencana Berjalan"
                  value={metrics.pending}
                  hint="Belum selesai"
                  tone="amber"
                />
              </section>
              <section className="content-grid">
                <div className="panel recent-panel">
                  <div className="panel-head">
                    <div>
                      <h3>Rencana terbaru</h3>
                      <p>Daftar rencana yang dapat Anda akses</p>
                    </div>
                    <button className="text-link" onClick={() => go("plans")}>
                      Lihat semua <ArrowUpRight size={15} />
                    </button>
                  </div>
                  {loading ? (
                    <Loading />
                  ) : plans.length ? (
                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>KEGIATAN</th>
                            <th>INSTANSI SASARAN</th>
                            <th>JADWAL</th>
                            <th>STATUS</th>
                          </tr>
                        </thead>
                        <tbody>
                          {plans.slice(0, 5).map((p) => (
                            <tr key={p.id}>
                              <td>
                                <strong>{p.title}</strong>
                                <small>{p.year}</small>
                              </td>
                              <td>{p.target_institution || "—"}</td>
                              <td>{formatDate(p.planned_date)}</td>
                              <td>
                                <Status status={p.status} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <Empty
                      title="Belum ada rencana"
                      desc="Rencana pembinaan akan tampil di sini setelah tersedia."
                    />
                  )}
                </div>
                <div className="panel quick-panel">
                  <div className="panel-head">
                    <div>
                      <h3>Akses cepat</h3>
                      <p>Jelajahi informasi portal</p>
                    </div>
                  </div>
                  <QuickLink
                    icon={BookOpen}
                    title="Penjelasan umum"
                    desc="Tujuan dan ruang lingkup"
                    onClick={() => go("general")}
                  />
                  <QuickLink
                    icon={CalendarDays}
                    title="Rencana pembinaan"
                    desc="Jadwal dan sasaran kegiatan"
                    onClick={() => go("plans")}
                  />
                  <QuickLink
                    icon={ClipboardList}
                    title="Realisasi pembinaan"
                    desc="Kegiatan dan dokumentasi"
                    onClick={() => go("realisations")}
                  />
                  {isInternal && (
                    <QuickLink
                      icon={Users}
                      title="Informasi tim & SK"
                      desc="Data tim pembinaan"
                      onClick={() => go("team")}
                    />
                  )}
                </div>
              </section>
              {isAdmin && (
                <section className="panel admin-shortcut">
                  <div>
                    <div className="section-kicker">AREA ADMINISTRATOR</div>
                    <h3>Kelola data pembinaan</h3>
                    <p>
                      Anda login sebagai admin. Tambahkan rencana atau kelola
                      data yang tersedia.
                    </p>
                  </div>
                  <button
                    className="btn btn-primary"
                    onClick={() => go("plans")}
                  >
                    Kelola rencana <ArrowUpRight size={16} />
                  </button>
                </section>
              )}
            </>
          )}
          {page === "general" && (
            <>
              <PageTitle
                kicker="TENTANG PORTAL"
                title={general.title || "Penjelasan Umum"}
                desc="Informasi mengenai tujuan dan ruang lingkup pembinaan statistik."
              />
              {isAdmin ? (
                <GeneralEditor
                  content={general}
                  onSaved={async (c) => {
                    await api("/content/general", {
                      method: "PUT",
                      body: JSON.stringify(c),
                    });
                    setGeneral(c);
                    setNotice("Informasi umum diperbarui.");
                  }}
                />
              ) : (
                <article className="panel prose-panel">
                  <p>{general.body}</p>
                </article>
              )}
            </>
          )}
          {page === "plans" && (
            <>
              <PageTitle
                kicker="PERENCANAAN"
                title="Rencana Pembinaan"
                desc="Daftar rencana kegiatan pembinaan statistik."
              />
              {isAdmin && (
                <PlanEditor
                  form={planForm}
                  setForm={setPlanForm}
                  onSubmit={createPlan}
                />
              )}
              <section className="panel listing-panel">
                <div className="panel-head">
                  <div>
                    <h3>Daftar rencana</h3>
                    <p>{plans.length} kegiatan tersedia sesuai hak akses</p>
                  </div>
                </div>
                {loading ? (
                  <Loading />
                ) : plans.length ? (
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>KEGIATAN</th>
                          <th>INSTANSI SASARAN</th>
                          <th>JADWAL</th>
                          <th>STATUS</th>
                          {isAdmin && <th>AKSI</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {plans.map((p) => (
                          <tr key={p.id}>
                            <td>
                              <strong>{p.title}</strong>
                              <small>
                                {p.year} ·{" "}
                                {p.objective || "Tanpa uraian tujuan"}
                              </small>
                            </td>
                            <td>{p.target_institution || "—"}</td>
                            <td>{formatDate(p.planned_date)}</td>
                            <td>
                              <Status status={p.status} />
                            </td>
                            {isAdmin && (
                              <td>
                                <button
                                  className="btn btn-danger btn-small"
                                  onClick={() => deletePlan(p.id)}
                                >
                                  Hapus
                                </button>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <Empty
                    title="Belum ada rencana"
                    desc={
                      isAdmin
                        ? "Gunakan formulir di atas untuk menambahkan rencana pertama."
                        : "Belum ada rencana yang dipublikasikan atau dapat Anda akses."
                    }
                  />
                )}
              </section>
            </>
          )}
          {page === "realisations" && (
            <>
              <PageTitle
                kicker="PELAKSANAAN"
                title="Realisasi Pembinaan"
                desc="Informasi pelaksanaan kegiatan dan dokumen pendukung sesuai hak akses."
              />
              {isAdmin && (
                <RealisationEditor
                  form={realForm}
                  setForm={setRealForm}
                  plans={plans}
                  onSubmit={createRealisation}
                />
              )}
              {isAdmin && (
                <DocumentEditor
                  form={docForm}
                  setForm={setDocForm}
                  realisations={realisations}
                  onSubmit={uploadDocument}
                />
              )}
              <section className="realisation-grid">
                {loading ? (
                  <Loading />
                ) : realisations.length ? (
                  realisations.map((r) => (
                    <article className="panel real-card" key={r.id}>
                      <div className="real-card-top">
                        <div className="real-icon">
                          <ClipboardList size={20} />
                        </div>
                        <Status status={r.status} />
                      </div>
                      <span className="real-date">
                        {formatDate(r.actual_date)}
                      </span>
                      <h3>{r.title}</h3>
                      <p>{r.description || "Belum ada uraian pelaksanaan."}</p>
                      <div className="real-meta">
                        <span>
                          <Users size={14} />
                          {r.target_institution || "Instansi tidak dicantumkan"}
                        </span>
                        <span>
                          <FileText size={14} />
                          {r.plan_title || "Kegiatan insidental"}
                        </span>
                      </div>
                      <div className="document-chips">
                        {documents
                          .filter((d) => d.realisation_id === r.id)
                          .map((d) => (
                            <a
                              key={d.id}
                              href={`${API}/documents/${d.id}/download`}
                              onClick={async (e) => {
                                e.preventDefault();
                                try {
                                  const response = await fetch(
                                    `${API}/documents/${d.id}/download`,
                                    { credentials: "include" },
                                  );
                                  if (!response.ok)
                                    throw new Error(
                                      "Tidak dapat mengunduh dokumen.",
                                    );
                                  const blob = await response.blob();
                                  const url = URL.createObjectURL(blob);
                                  const a = document.createElement("a");
                                  a.href = url;
                                  a.download = d.original_name;
                                  a.click();
                                  URL.revokeObjectURL(url);
                                } catch (err) {
                                  setError(err.message);
                                }
                              }}
                            >
                              <FileText size={13} />
                              {documentLabel(d.document_type)}
                            </a>
                          ))}
                      </div>
                      <div className="real-card-footer">
                        {isAdmin ? (
                          <button
                            className="btn btn-danger btn-small"
                            onClick={() => deleteRealisation(r.id)}
                          >
                            Hapus realisasi
                          </button>
                        ) : (
                          <span className="muted-small">
                            Informasi kegiatan
                          </span>
                        )}
                      </div>
                    </article>
                  ))
                ) : (
                  <div className="panel empty-full">
                    <Empty
                      title="Belum ada realisasi"
                      desc="Realisasi kegiatan yang dapat diakses akan ditampilkan di sini."
                    />
                  </div>
                )}
              </section>
            </>
          )}
          {page === "team" && (
            <>
              <PageTitle
                kicker="INFORMASI INTERNAL"
                title="Informasi Tim & SK"
                desc="Informasi tim pembinaan statistik dan dokumen penetapannya."
              />
              <div className="notice-panel">
                <ShieldCheck size={21} />
                <div>
                  <strong>Menu internal</strong>
                  <p>
                    Struktur database SK tim dan anggota sudah disiapkan.
                    Antarmuka CRUD SK dan anggota akan dikerjakan pada tahap
                    berikutnya.
                  </p>
                </div>
              </div>
            </>
          )}
          {page === "law" && (
            <>
              <PageTitle
                kicker="INFORMASI INTERNAL"
                title="Dasar Hukum"
                desc="Daftar peraturan yang menjadi landasan pembinaan statistik."
              />
              <div className="notice-panel">
                <FileText size={21} />
                <div>
                  <strong>Menu dasar hukum</strong>
                  <p>
                    Struktur database regulasi sudah disiapkan. Pengelolaan
                    daftar dan lampiran regulasi akan dikerjakan pada tahap
                    berikutnya.
                  </p>
                </div>
              </div>
            </>
          )}
        </div>
        <footer className="footer">
          <span>BPS Kabupaten Majene</span>
          <span>
            Dashboard Kolase Data <i /> {new Date().getFullYear()}
          </span>
        </footer>
      </main>
      {loginOpen && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setLoginOpen(false);
          }}
        >
          <div className="modal">
            <button
              className="modal-close icon-button"
              onClick={() => setLoginOpen(false)}
              aria-label="Tutup"
            >
              <X size={18} />
            </button>
            <div className="modal-icon">
              <ShieldCheck size={24} />
            </div>
            <h2>Login internal</h2>
            <p>Masuk menggunakan akun yang dibuat oleh administrator.</p>
            <form onSubmit={doLogin} className="form-stack">
              <label>
                Email
                <input
                  type="email"
                  autoComplete="username"
                  value={login.email}
                  onChange={(e) =>
                    setLogin({ ...login, email: e.target.value })
                  }
                  required
                  placeholder="nama@instansi.go.id"
                />
              </label>
              <label>
                Password
                <input
                  type="password"
                  autoComplete="current-password"
                  value={login.password}
                  onChange={(e) =>
                    setLogin({ ...login, password: e.target.value })
                  }
                  required
                  placeholder="Masukkan password"
                />
              </label>
              <button className="btn btn-primary btn-full" type="submit">
                <LogIn size={16} /> Login
              </button>
            </form>
            <div className="modal-note">
              Tidak memiliki akun? Hubungi admin pengelola aplikasi.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, hint, tone }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${tone}`}>
        <Icon size={20} />
      </div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-hint">{hint}</div>
    </div>
  );
}
function PageTitle({ kicker, title, desc }) {
  return (
    <div className="page-title">
      <div className="section-kicker">{kicker}</div>
      <h1>{title}</h1>
      <p>{desc}</p>
    </div>
  );
}
function Status({ status }) {
  const map = {
    draft: ["Draf", "gray"],
    planned: ["Direncanakan", "blue"],
    completed: ["Selesai", "green"],
    cancelled: ["Dibatalkan", "red"],
    published: ["Dipublikasikan", "green"],
  };
  const [label, tone] = map[status] || [status || "—", "gray"];
  return (
    <span className={`status status-${tone}`}>
      <i />
      {label}
    </span>
  );
}
function QuickLink({ icon: Icon, title, desc, onClick }) {
  return (
    <button className="quick-link" onClick={onClick}>
      <span className="quick-icon">
        <Icon size={18} />
      </span>
      <span className="quick-text">
        <strong>{title}</strong>
        <small>{desc}</small>
      </span>
      <ArrowUpRight size={16} className="quick-arrow" />
    </button>
  );
}
function Loading() {
  return (
    <div className="loading">
      <span className="spinner" /> Memuat data…
    </div>
  );
}
function Empty({ title, desc }) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <ClipboardList size={23} />
      </div>
      <strong>{title}</strong>
      <p>{desc}</p>
    </div>
  );
}
function formatDate(value) {
  if (!value) return "Belum ditentukan";
  const d = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}
function documentLabel(type) {
  return (
    {
      invitation: "Undangan",
      material: "Materi",
      documentation: "Dokumentasi",
      minutes: "Notula",
      report: "Laporan",
      other: "Dokumen",
    }[type] || "Dokumen"
  );
}
function GeneralEditor({ content, onSaved }) {
  const [form, setForm] = useState(content);
  const [saving, setSaving] = useState(false);
  useEffect(() => setForm(content), [content]);
  return (
    <form
      className="panel editor-panel form-stack"
      onSubmit={async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
          await onSaved(form);
        } catch (err) {
          alert(err.message);
        } finally {
          setSaving(false);
        }
      }}
    >
      <label>
        Judul
        <input
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          required
        />
      </label>
      <label>
        Isi penjelasan
        <textarea
          rows="7"
          value={form.body}
          onChange={(e) => setForm({ ...form, body: e.target.value })}
          required
        />
      </label>
      <button className="btn btn-primary" disabled={saving}>
        {saving ? "Menyimpan…" : "Simpan informasi"}
      </button>
    </form>
  );
}

function RealisationEditor({ form, setForm, plans, onSubmit }) {
  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  return (
    <form className="panel editor-panel" onSubmit={onSubmit}>
      <div className="editor-heading">
        <div>
          <h3>Tambah realisasi</h3>
          <p>Catat kegiatan yang telah atau sedang dilaksanakan.</p>
        </div>
        <span className="admin-only">
          <ShieldCheck size={14} /> Admin
        </span>
      </div>
      <div className="form-grid">
        <label className="span-2">
          Nama kegiatan
          <input
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            required
            placeholder="Nama kegiatan aktual"
          />
        </label>
        <label className="span-2">
          Terkait rencana
          <select
            value={form.plan_id}
            onChange={(e) => set("plan_id", e.target.value)}
          >
            <option value="">Kegiatan insidental / tanpa rencana</option>
            {plans.map((p) => (
              <option key={p.id} value={p.id}>
                {p.year} — {p.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Instansi sasaran
          <input
            value={form.target_institution}
            onChange={(e) => set("target_institution", e.target.value)}
            placeholder="Nama OPD/instansi"
          />
        </label>
        <label>
          Tanggal pelaksanaan
          <input
            type="date"
            value={form.actual_date}
            onChange={(e) => set("actual_date", e.target.value)}
          />
        </label>
        <label className="span-2">
          Lokasi
          <input
            value={form.location}
            onChange={(e) => set("location", e.target.value)}
            placeholder="Lokasi kegiatan"
          />
        </label>
        <label className="span-2">
          Uraian pelaksanaan
          <textarea
            rows="2"
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            placeholder="Ringkasan kegiatan"
          />
        </label>
        <label className="span-2">
          Hasil pembinaan
          <textarea
            rows="2"
            value={form.results}
            onChange={(e) => set("results", e.target.value)}
            placeholder="Hasil atau tindak lanjut"
          />
        </label>
        <label>
          Status
          <select
            value={form.status}
            onChange={(e) => set("status", e.target.value)}
          >
            <option value="draft">Draf</option>
            <option value="published">Dipublikasikan</option>
          </select>
        </label>
        <label>
          Visibilitas
          <select
            value={form.visibility}
            onChange={(e) => set("visibility", e.target.value)}
          >
            <option value="public">Publik</option>
            <option value="internal">Internal</option>
            <option value="admin">Khusus admin</option>
          </select>
        </label>
      </div>
      <div className="editor-actions">
        <span className="muted-small">
          Dokumen dapat diunggah setelah realisasi disimpan.
        </span>
        <button className="btn btn-primary" type="submit">
          Simpan realisasi
        </button>
      </div>
    </form>
  );
}
function DocumentEditor({ form, setForm, realisations, onSubmit }) {
  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  return (
    <form className="panel editor-panel" onSubmit={onSubmit}>
      <div className="editor-heading">
        <div>
          <h3>Unggah dokumen realisasi</h3>
          <p>
            File disimpan privat dan hanya dilayani setelah pemeriksaan hak
            akses.
          </p>
        </div>
      </div>
      <div className="form-grid">
        <label className="span-2">
          Kegiatan
          <select
            value={form.realisation_id}
            onChange={(e) => set("realisation_id", e.target.value)}
            required
          >
            <option value="">Pilih realisasi</option>
            {realisations.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Kategori dokumen
          <select
            value={form.document_type}
            onChange={(e) => set("document_type", e.target.value)}
          >
            <option value="invitation">Undangan</option>
            <option value="material">Materi</option>
            <option value="documentation">Dokumentasi</option>
            <option value="minutes">Notula</option>
            <option value="report">Laporan</option>
            <option value="other">Lainnya</option>
          </select>
        </label>
        <label>
          Visibilitas
          <select
            value={form.visibility}
            onChange={(e) => set("visibility", e.target.value)}
          >
            <option value="public">Publik</option>
            <option value="internal">Internal</option>
            <option value="admin">Khusus admin</option>
          </select>
        </label>
        <label className="span-2">
          Pilih file
          <input
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,.webp,.docx,.pptx,.xlsx"
            onChange={(e) => set("file", e.target.files?.[0] || null)}
            required
          />
          <small className="file-help">
            PDF, JPG, PNG, WEBP, DOCX, PPTX, XLSX · Maksimal 15 MB
          </small>
        </label>
      </div>
      <div className="editor-actions">
        <span className="muted-small">
          Periksa visibilitas sebelum mengunggah.
        </span>
        <button className="btn btn-primary" type="submit">
          Unggah dokumen
        </button>
      </div>
    </form>
  );
}
function PlanEditor({ form, setForm, onSubmit }) {
  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  return (
    <form className="panel editor-panel" onSubmit={onSubmit}>
      <div className="editor-heading">
        <div>
          <h3>Tambah rencana</h3>
          <p>Isi data dasar kegiatan pembinaan.</p>
        </div>
        <span className="admin-only">
          <ShieldCheck size={14} /> Admin
        </span>
      </div>
      <div className="form-grid">
        <label className="span-2">
          Nama kegiatan
          <input
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            required
            placeholder="Contoh: Pembinaan Statistik Sektoral"
          />
        </label>
        <label>
          Instansi sasaran
          <input
            value={form.target_institution}
            onChange={(e) => set("target_institution", e.target.value)}
            placeholder="Nama OPD/instansi"
          />
        </label>
        <label>
          Penanggung jawab
          <input
            value={form.responsible_person}
            onChange={(e) => set("responsible_person", e.target.value)}
            placeholder="Nama penanggung jawab"
          />
        </label>
        <label>
          Tahun
          <input
            type="number"
            min="2000"
            max="2200"
            value={form.year}
            onChange={(e) => set("year", e.target.value)}
            required
          />
        </label>
        <label>
          Tanggal rencana
          <input
            type="date"
            value={form.planned_date}
            onChange={(e) => set("planned_date", e.target.value)}
          />
        </label>
        <label>
          Status
          <select
            value={form.status}
            onChange={(e) => set("status", e.target.value)}
          >
            <option value="draft">Draf</option>
            <option value="planned">Direncanakan</option>
            <option value="completed">Selesai</option>
            <option value="cancelled">Dibatalkan</option>
          </select>
        </label>
        <label>
          Visibilitas
          <select
            value={form.visibility}
            onChange={(e) => set("visibility", e.target.value)}
          >
            <option value="public">Publik</option>
            <option value="internal">Internal</option>
            <option value="admin">Khusus admin</option>
          </select>
        </label>
        <label className="span-2">
          Tujuan
          <textarea
            rows="2"
            value={form.objective}
            onChange={(e) => set("objective", e.target.value)}
            placeholder="Tujuan pembinaan"
          />
        </label>
        <label className="span-2">
          Topik/materi
          <textarea
            rows="2"
            value={form.topic}
            onChange={(e) => set("topic", e.target.value)}
            placeholder="Topik utama pembinaan"
          />
        </label>
      </div>
      <div className="editor-actions">
        <span className="muted-small">Data akan disimpan ke database.</span>
        <button className="btn btn-primary" type="submit">
          Simpan rencana <ArrowUpRight size={15} />
        </button>
      </div>
    </form>
  );
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
