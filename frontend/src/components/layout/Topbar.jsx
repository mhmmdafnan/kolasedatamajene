import { Globe2, KeyRound, LogIn, LogOut, Menu, ShieldCheck, Users } from "lucide-react";
import { ROLE_LABELS } from "../../constants/options";
import { useAuth } from "../../context/AuthContext";

const ROLE_ICONS = { public: Globe2, internal: Users, super_admin: ShieldCheck };

export default function Topbar({ title, onOpenMenu, onLogin, onLogout, onNavigate }) {
  const { user, isLoggedIn } = useAuth();
  const RoleIcon = ROLE_ICONS[user.role] || Globe2;

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button className="icon-button mobile-menu" onClick={onOpenMenu} aria-label="Buka menu">
          <Menu size={20} />
        </button>
        <div className="breadcrumb">
          Portal <span>/</span> <strong>{title}</strong>
        </div>
      </div>
      <div className="topbar-actions">
        <span className={`role-pill ${user.role}`} title={user.email || undefined}>
          <RoleIcon size={14} /> {isLoggedIn ? user.name : ROLE_LABELS.public}
        </span>
        {isLoggedIn ? (
          <>
            <button className="btn btn-outline btn-small" onClick={() => onNavigate("change-password")} title="Ganti password">
              <KeyRound size={15} />
            </button>
            <button className="btn btn-outline btn-small" onClick={onLogout}>
              <LogOut size={15} /> Keluar
            </button>
          </>
        ) : (
          <button className="btn btn-primary btn-small" onClick={onLogin}>
            <LogIn size={15} /> Login Internal
          </button>
        )}
      </div>
    </header>
  );
}
