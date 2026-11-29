import {
  BarChart3,
  BookOpen,
  Building2,
  CalendarDays,
  ClipboardList,
  FileText,
  History,
  KeyRound,
  LayoutDashboard,
  UserCog,
  Users,
} from "lucide-react";

/**
 * access:
 *  - "public" : semua orang
 *  - "login"  : internal & super admin
 *  - "super"  : super admin saja
 */
export const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, access: "public" },
  { id: "general", label: "Penjelasan Umum", icon: BookOpen, access: "public" },
  { id: "plans", label: "Rencana Sosialisasi", icon: CalendarDays, access: "public" },
  { id: "realisations", label: "Realisasi Sosialisasi", icon: ClipboardList, access: "public" },
  { id: "legal-bases", label: "Dasar Hukum", icon: FileText, access: "public" },
  { id: "team", label: "Informasi Tim & SK", icon: Users, access: "login" },
  { id: "stats", label: "Statistik Penggunaan", icon: BarChart3, access: "login" },
  { id: "users", label: "Pengguna", icon: UserCog, access: "super", group: "admin" },
  { id: "institutions", label: "Instansi", icon: Building2, access: "super", group: "admin" },
  { id: "activity-logs", label: "Log Aktivitas", icon: History, access: "super", group: "admin" },
  { id: "change-password", label: "Ganti Password", icon: KeyRound, access: "login", hidden: true },
];

export function canAccess(item, { isLoggedIn, isSuperAdmin }) {
  if (!item) return false;
  if (item.access === "super") return isSuperAdmin;
  if (item.access === "login") return isLoggedIn;
  return true;
}
