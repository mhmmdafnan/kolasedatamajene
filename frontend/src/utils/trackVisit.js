import { statsApi } from "../api";

// Mencatat kunjungan halaman ke server sebagai angka rekap.
// Tidak ada data pribadi yang dikirim: hanya nama halaman dan apakah ini
// kunjungan pertama dari browser ini pada hari tersebut.
const KEY = "kolase_last_visit_day";

function isFirstVisitToday() {
  const today = new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD waktu lokal
  try {
    if (localStorage.getItem(KEY) === today) return false;
    localStorage.setItem(KEY, today);
    return true;
  } catch {
    return false; // penyimpanan browser tidak tersedia: hitung kunjungan saja
  }
}

export function trackVisit(page) {
  statsApi.visit(page, isFirstVisitToday()).catch(() => {});
}
