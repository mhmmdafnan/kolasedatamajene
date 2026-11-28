import { ArrowUpRight } from "lucide-react";

export function StatCard({ icon: Icon, label, value, hint, tone }) {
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

export function QuickLink({ icon: Icon, title, desc, onClick }) {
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
