import { ShieldCheck, X } from "lucide-react";
import { NAV_ITEMS, canAccess } from "../../constants/navigation";
import { useAuth } from "../../context/AuthContext";

const ACCESS_TEXT = {
  super_admin: ["Super Admin", "Kelola seluruh data & akun"],
  internal: ["Akses Internal", "Kelola data instansi Anda"],
  public: ["Akses Publik", "Informasi terbuka"],
};

export default function Sidebar({ route, onNavigate, open, onClose }) {
  const auth = useAuth();
  const visible = NAV_ITEMS.filter((item) => !item.hidden && canAccess(item, auth));
  const main = visible.filter((i) => i.group !== "admin");
  const admin = visible.filter((i) => i.group === "admin");
  const [accessTitle, accessDesc] = ACCESS_TEXT[auth.user.role] || ACCESS_TEXT.public;

  const renderItem = (item) => (
    <button
      key={item.id}
      className={`nav-item ${route === item.id ? "active" : ""}`}
      onClick={() => onNavigate(item.id)}
    >
      <item.icon size={18} />
      <span>{item.label}</span>
      {route === item.id && <span className="nav-active-dot" />}
    </button>
  );

  return (
    <aside className={`sidebar ${open ? "open" : ""}`}>
      <div className="brand">
        <div className="brand-mark">
          <img src="/assets/img/Kolase Data (2).png" alt="Logo Kolase Data" />
        </div>
        <div>
          <strong>KOLASE DATA</strong>
          <span>MAJENE</span>
        </div>
        <button className="icon-button mobile-close" onClick={onClose} aria-label="Tutup menu">
          <X size={18} />
        </button>
      </div>
      <div className="nav-caption">MENU UTAMA</div>
      <nav>{main.map(renderItem)}</nav>
      {admin.length > 0 && (
        <>
          <div className="nav-caption">ADMINISTRASI</div>
          <nav>{admin.map(renderItem)}</nav>
        </>
      )}
      <div className="sidebar-bottom">
        <div className="access-card">
          <div className="access-icon">
            <ShieldCheck size={17} />
          </div>
          <div>
            <strong>{accessTitle}</strong>
            <p>{auth.user.institution_name || accessDesc}</p>
          </div>
        </div>
        <div className="sidebar-foot">
          Kolase Data Majene
          <br />© {new Date().getFullYear()} BPS Kabupaten Majene
        </div>
      </div>
    </aside>
  );
}
