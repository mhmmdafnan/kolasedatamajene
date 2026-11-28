import { AlertTriangle, ClipboardList, Lock } from "lucide-react";

export function Loading({ text = "Memuat data…" }) {
  return (
    <div className="loading">
      <span className="spinner" /> {text}
    </div>
  );
}

export function Empty({ title, desc, icon: Icon = ClipboardList, children }) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Icon size={23} />
      </div>
      <strong>{title}</strong>
      {desc && <p>{desc}</p>}
      {children}
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <Empty icon={AlertTriangle} title="Data gagal dimuat" desc={error?.message || "Terjadi kesalahan."}>
      {onRetry && (
        <button className="btn btn-outline btn-small" onClick={onRetry}>
          Coba lagi
        </button>
      )}
    </Empty>
  );
}

export function NoAccess() {
  return (
    <div className="panel empty-full">
      <Empty icon={Lock} title="Halaman tidak tersedia" desc="Halaman ini hanya untuk pengguna dengan hak akses tertentu. Silakan login dengan akun yang sesuai." />
    </div>
  );
}

/** Menampilkan loading / error / isi secara konsisten. */
export function AsyncContent({ loading, error, onRetry, children }) {
  if (loading) return <Loading />;
  if (error) return <ErrorState error={error} onRetry={onRetry} />;
  return children;
}
