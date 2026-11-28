import { Search } from "lucide-react";

/** Baris filter: pencarian + pilihan dropdown. */
export default function FilterBar({ search, onSearch, filters = [], children }) {
  return (
    <div className="filter-bar">
      {onSearch && (
        <label className="search-box">
          <Search size={15} />
          <input type="search" placeholder="Cari…" value={search} onChange={(e) => onSearch(e.target.value)} maxLength={100} aria-label="Cari" />
        </label>
      )}
      {filters.map((f) => (
        <select key={f.key} value={f.value} onChange={(e) => f.onChange(e.target.value)} aria-label={f.label}>
          <option value="">{f.label}: semua</option>
          {f.options.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      ))}
      {children}
    </div>
  );
}
