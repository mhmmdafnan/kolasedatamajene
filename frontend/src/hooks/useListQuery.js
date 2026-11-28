import { useEffect, useState } from "react";

/**
 * State filter + halaman untuk daftar. Pencarian diberi jeda (debounce)
 * supaya tidak memanggil API di setiap ketikan.
 */
export function useListQuery(initialFilters = {}) {
  const [filters, setFilters] = useState(initialFilters);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => setPage(1), [debounced, filters]);

  const setFilter = (key) => (value) => setFilters((f) => ({ ...f, [key]: value }));

  return {
    filters,
    setFilter,
    search,
    setSearch,
    page,
    setPage,
    query: { ...filters, q: debounced, page },
  };
}
