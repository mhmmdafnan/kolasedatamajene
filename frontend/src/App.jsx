import { useEffect, useRef, useState } from "react";
import { NAV_ITEMS, canAccess } from "./constants/navigation";
import { useAuth } from "./context/AuthContext";
import { useToast } from "./context/ToastContext";
import { useHashRoute } from "./hooks/useHashRoute";
import LoginModal from "./components/auth/LoginModal";
import Footer from "./components/layout/Footer";
import Sidebar from "./components/layout/Sidebar";
import Topbar from "./components/layout/Topbar";
import { Loading, NoAccess } from "./components/ui/Feedback";
import ActivityLogsPage from "./pages/ActivityLogsPage";
import ChangePasswordPage from "./pages/ChangePasswordPage";
import DashboardPage from "./pages/DashboardPage";
import GeneralPage from "./pages/GeneralPage";
import InstitutionsPage from "./pages/InstitutionsPage";
import LegalBasesPage from "./pages/LegalBasesPage";
import PlansPage from "./pages/PlansPage";
import RealisationsPage from "./pages/RealisationsPage";
import TeamSkPage from "./pages/TeamSkPage";
import StatsPage from "./pages/StatsPage";
import UsersPage from "./pages/UsersPage";
import { trackVisit } from "./utils/trackVisit";

const PAGES = {
  dashboard: DashboardPage,
  general: GeneralPage,
  plans: PlansPage,
  realisations: RealisationsPage,
  "legal-bases": LegalBasesPage,
  team: TeamSkPage,
  users: UsersPage,
  institutions: InstitutionsPage,
  "activity-logs": ActivityLogsPage,
  stats: StatsPage,
  "change-password": ChangePasswordPage,
};

export default function App() {
  const auth = useAuth();
  const toast = useToast();
  const [route, navigate] = useHashRoute("dashboard");
  const [menuOpen, setMenuOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);

  const navItem = NAV_ITEMS.find((n) => n.id === route) || NAV_ITEMS[0];
  const Page = PAGES[navItem.id];
  const mustChangePassword = auth.isLoggedIn && auth.user.must_change_password;
  const canView = auth.ready && !mustChangePassword && canAccess(navItem, auth);

  // Catat kunjungan halaman (angka rekap saja) setiap pindah menu.
  const lastTracked = useRef(null);
  useEffect(() => {
    if (!canView || lastTracked.current === navItem.id) return;
    lastTracked.current = navItem.id;
    trackVisit(navItem.id);
  }, [canView, navItem.id]);

  function go(id) {
    navigate(id);
    setMenuOpen(false);
  }

  async function handleLogout() {
    await auth.logout();
    toast.success("Berhasil keluar.");
    go("dashboard");
  }

  function handleLoginSuccess(user) {
    setLoginOpen(false);
    toast.success(`Selamat datang, ${user.name}.`);
  }

  let content;
  if (!auth.ready) content = <Loading text="Menyiapkan aplikasi…" />;
  else if (mustChangePassword) content = <ChangePasswordPage forced onDone={() => go("dashboard")} />;
  else if (!canAccess(navItem, auth)) content = <NoAccess />;
  else content = <Page key={`${navItem.id}-${auth.user.id ?? "public"}`} onNavigate={go} />;

  return (
    <div className="app-shell">
      <Sidebar route={navItem.id} onNavigate={go} open={menuOpen} onClose={() => setMenuOpen(false)} />
      {menuOpen && <button className="mobile-scrim" onClick={() => setMenuOpen(false)} aria-label="Tutup navigasi" />}
      <main className="main-area">
        <Topbar
          title={mustChangePassword ? "Ganti password" : navItem.label}
          onOpenMenu={() => setMenuOpen(true)}
          onLogin={() => setLoginOpen(true)}
          onLogout={handleLogout}
          onNavigate={go}
        />
        <div className="page-content">{content}</div>
        <Footer />
      </main>
      {loginOpen && <LoginModal onClose={() => setLoginOpen(false)} onSuccess={handleLoginSuccess} />}
    </div>
  );
}
