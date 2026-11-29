-- =====================================================================
-- Migrasi: tabel statistik penggunaan (29 November 2026)
-- Jalankan SEKALI di database yang sudah ada, sebagai root:
--   mariadb NAMA_DB < migrations/2026-11-29-statistik.sql
-- Aman diulang (IF NOT EXISTS). Tidak mengubah data yang sudah ada.
--
-- Privasi: tabel ini hanya menyimpan ANGKA REKAP per hari.
-- Tidak ada IP, nama, email, atau identitas pengunjung.
-- =====================================================================

-- Kunjungan per halaman per hari.
-- visitors = pengunjung yang baru pertama kali datang hari itu (perkiraan, dari penanda di browser).
CREATE TABLE IF NOT EXISTS stat_page_views (
  view_date DATE NOT NULL,
  page VARCHAR(40) NOT NULL,
  views INT UNSIGNED NOT NULL DEFAULT 0,
  visitors INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (view_date, page)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Berapa kali sebuah file dibuka/diunduh per hari.
-- Tanpa foreign key supaya rekap tetap ada walau dokumennya dihapus.
CREATE TABLE IF NOT EXISTS stat_downloads (
  download_date DATE NOT NULL,
  entity_type ENUM('document','legal_basis','team_sk') NOT NULL,
  entity_id BIGINT UNSIGNED NOT NULL,
  downloads INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (download_date, entity_type, entity_id),
  KEY idx_stat_downloads_entity (entity_type, entity_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
