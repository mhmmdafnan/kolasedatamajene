import { useState } from "react";
import { useToast } from "../context/ToastContext";

/**
 * Membungkus aksi simpan/hapus: status loading + notifikasi sukses/gagal.
 * const [run, busy] = useSubmit();
 * await run(() => plansApi.remove(id), "Rencana dihapus.");
 */
export function useSubmit() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function run(action, successMessage) {
    setBusy(true);
    try {
      const result = await action();
      if (successMessage) toast.success(successMessage);
      return { ok: true, result };
    } catch (err) {
      toast.error(err);
      return { ok: false, error: err };
    } finally {
      setBusy(false);
    }
  }

  return [run, busy];
}
