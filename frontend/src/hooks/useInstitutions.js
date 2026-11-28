import { institutionsApi } from "../api";
import { useAsync } from "./useAsync";

/** Daftar instansi aktif untuk pilihan di form dan filter. */
export function useInstitutions() {
  const { data, loading } = useAsync(() => institutionsApi.list(), []);
  return { institutions: data?.data || [], loading };
}
