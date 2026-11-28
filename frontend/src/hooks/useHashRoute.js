import { useCallback, useEffect, useState } from "react";

const readRoute = (fallback) => window.location.hash.replace(/^#\/?/, "").split("?")[0] || fallback;

/** Routing sederhana berbasis hash (#/plans), tanpa library tambahan. */
export function useHashRoute(fallback = "dashboard") {
  const [route, setRoute] = useState(() => readRoute(fallback));

  useEffect(() => {
    const onChange = () => {
      setRoute(readRoute(fallback));
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, [fallback]);

  const navigate = useCallback((to) => {
    window.location.hash = `/${to}`;
  }, []);

  return [route, navigate];
}
