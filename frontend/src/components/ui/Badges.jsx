import { Globe2, Lock } from "lucide-react";
import { STATUS_BADGES } from "../../constants/options";

export function StatusBadge({ status }) {
  const [label, tone] = STATUS_BADGES[status] || [status || "—", "gray"];
  return (
    <span className={`status status-${tone}`}>
      <i />
      {label}
    </span>
  );
}

export function VisibilityBadge({ visibility }) {
  const isPublic = visibility === "public";
  return (
    <span className={`visibility-badge ${isPublic ? "public" : "internal"}`} title={isPublic ? "Dapat dilihat publik" : "Hanya pengguna login"}>
      {isPublic ? <Globe2 size={11} /> : <Lock size={11} />}
      {isPublic ? "Publik" : "Internal"}
    </span>
  );
}

export function ActiveBadge({ active }) {
  return <span className={`status status-${active ? "green" : "gray"}`}><i />{active ? "Aktif" : "Nonaktif"}</span>;
}
