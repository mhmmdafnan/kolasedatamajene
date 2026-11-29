-- =====================================================================
-- Dashboard Pembinaan Statistik - Struktur database
-- MySQL 8.0.16+ / MariaDB 10.4+ (butuh dukungan CHECK constraint)
--
-- File ini AMAN dijalankan berulang: tidak menghapus database/tabel.
-- Untuk mengosongkan database saat development, jalankan reset-dev.sql dulu.
-- =====================================================================

CREATE DATABASE IF NOT EXISTS dashboard_pembinaan
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE dashboard_pembinaan;

SET NAMES utf8mb4;

-- ---------------------------------------------------------------------
-- Instansi: BPS dan seluruh OPD. Dipakai untuk akun pengguna,
-- sasaran pembinaan, dan penentuan siapa yang boleh mengubah data.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS institutions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(190) NOT NULL UNIQUE,
  short_name VARCHAR(50) NULL,
  type ENUM('bps','opd','lainnya') NOT NULL DEFAULT 'opd',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Pengguna yang bisa login. Pengunjung publik TIDAK punya baris di sini.
--   super_admin : kelola semua data + akun pengguna + SK + dasar hukum
--   internal    : pegawai BPS dan OPD (hak akses sama)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('super_admin','internal') NOT NULL DEFAULT 'internal',
  institution_id BIGINT UNSIGNED NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  must_change_password BOOLEAN NOT NULL DEFAULT TRUE,
  password_changed_at TIMESTAMP NULL,
  last_login_at TIMESTAMP NULL,
  created_by BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_institution FOREIGN KEY (institution_id) REFERENCES institutions(id) ON DELETE RESTRICT,
  CONSTRAINT fk_users_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  -- Pengguna internal wajib terikat ke satu instansi.
  CONSTRAINT chk_users_internal_institution CHECK (role = 'super_admin' OR institution_id IS NOT NULL)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- SK Tim (sensitif: hanya pengguna login yang bisa melihat).
-- Dikelola oleh super_admin.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS team_sk (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  document_number VARCHAR(150) NOT NULL,
  title VARCHAR(255) NOT NULL,
  sk_date DATE NULL,
  valid_from DATE NULL,
  valid_until DATE NULL,
  file_original_name VARCHAR(255) NULL,
  file_stored_name VARCHAR(255) NULL UNIQUE,
  file_mime VARCHAR(150) NULL,
  file_size BIGINT UNSIGNED NULL,
  created_by BIGINT UNSIGNED NULL,
  updated_by BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_team_sk_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_team_sk_updated_by FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT chk_team_sk_dates CHECK (valid_from IS NULL OR valid_until IS NULL OR valid_from <= valid_until)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS team_members (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  team_sk_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(150) NOT NULL,
  nip VARCHAR(30) NULL,
  position VARCHAR(150) NOT NULL,
  institution_id BIGINT UNSIGNED NULL,
  sequence_no INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_team_members_sk FOREIGN KEY (team_sk_id) REFERENCES team_sk(id) ON DELETE CASCADE,
  CONSTRAINT fk_team_members_institution FOREIGN KEY (institution_id) REFERENCES institutions(id) ON DELETE SET NULL,
  INDEX idx_team_members_sk (team_sk_id, sequence_no)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Dasar hukum. Dikelola super_admin. Bisa dibuat publik per item.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS legal_bases (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  regulation_number VARCHAR(150) NULL,
  regulation_year SMALLINT UNSIGNED NULL,
  description TEXT NULL,
  external_url VARCHAR(1000) NULL,
  file_original_name VARCHAR(255) NULL,
  file_stored_name VARCHAR(255) NULL UNIQUE,
  file_mime VARCHAR(150) NULL,
  file_size BIGINT UNSIGNED NULL,
  visibility ENUM('public','internal') NOT NULL DEFAULT 'internal',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by BIGINT UNSIGNED NULL,
  updated_by BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_legal_bases_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_legal_bases_updated_by FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_legal_bases_visibility (visibility, is_active)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Rencana pembinaan.
--   target_institution_id : instansi yang dibina
--   owner_institution_id  : instansi pembuat data -> menentukan siapa yang boleh ubah/hapus
-- Publik hanya melihat rencana dengan visibility='public' dan status bukan 'draft'.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS plans (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  year SMALLINT UNSIGNED NOT NULL,
  title VARCHAR(255) NOT NULL,
  target_institution_id BIGINT UNSIGNED NULL,
  objective TEXT NULL,
  topic TEXT NULL,
  planned_date DATE NULL,
  responsible_person VARCHAR(150) NULL,
  status ENUM('draft','planned','completed','cancelled') NOT NULL DEFAULT 'draft',
  visibility ENUM('public','internal') NOT NULL DEFAULT 'public',
  owner_institution_id BIGINT UNSIGNED NULL,
  created_by BIGINT UNSIGNED NULL,
  updated_by BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_plans_target_institution FOREIGN KEY (target_institution_id) REFERENCES institutions(id) ON DELETE SET NULL,
  CONSTRAINT fk_plans_owner_institution FOREIGN KEY (owner_institution_id) REFERENCES institutions(id) ON DELETE SET NULL,
  CONSTRAINT fk_plans_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_plans_updated_by FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_plans_year_status (year, status),
  INDEX idx_plans_visibility (visibility),
  INDEX idx_plans_owner (owner_institution_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Realisasi pembinaan. plan_id NULL = kegiatan insidental (tanpa rencana).
-- Publik hanya melihat realisasi visibility='public' dan status='published'.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS realisations (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  plan_id BIGINT UNSIGNED NULL,
  title VARCHAR(255) NOT NULL,
  target_institution_id BIGINT UNSIGNED NULL,
  actual_date DATE NULL,
  location VARCHAR(255) NULL,
  description TEXT NULL,
  results TEXT NULL,
  is_incidental BOOLEAN NOT NULL DEFAULT FALSE,
  status ENUM('draft','published') NOT NULL DEFAULT 'draft',
  visibility ENUM('public','internal') NOT NULL DEFAULT 'public',
  owner_institution_id BIGINT UNSIGNED NULL,
  created_by BIGINT UNSIGNED NULL,
  updated_by BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_realisations_plan FOREIGN KEY (plan_id) REFERENCES plans(id) ON DELETE SET NULL,
  CONSTRAINT fk_realisations_target_institution FOREIGN KEY (target_institution_id) REFERENCES institutions(id) ON DELETE SET NULL,
  CONSTRAINT fk_realisations_owner_institution FOREIGN KEY (owner_institution_id) REFERENCES institutions(id) ON DELETE SET NULL,
  CONSTRAINT fk_realisations_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_realisations_updated_by FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_realisations_date (actual_date),
  INDEX idx_realisations_public (visibility, status),
  INDEX idx_realisations_plan (plan_id),
  INDEX idx_realisations_owner (owner_institution_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Dokumen realisasi: undangan, materi, dokumentasi, notula, laporan.
-- File disimpan di storage/private/<stored_name>; path lengkap TIDAK disimpan
-- di database supaya tidak bisa dimanipulasi dan folder storage bisa dipindah.
-- Semua jenis dokumen boleh publik; diatur per file lewat kolom visibility.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS realisation_documents (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  realisation_id BIGINT UNSIGNED NOT NULL,
  document_type ENUM('invitation','material','documentation','minutes','report','other') NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  stored_name VARCHAR(255) NOT NULL UNIQUE,
  mime_type VARCHAR(150) NOT NULL,
  file_size BIGINT UNSIGNED NOT NULL,
  sha256 CHAR(64) NULL,
  visibility ENUM('public','internal') NOT NULL DEFAULT 'internal',
  uploaded_by BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_documents_realisation FOREIGN KEY (realisation_id) REFERENCES realisations(id) ON DELETE CASCADE,
  CONSTRAINT fk_documents_user FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_documents_realisation (realisation_id, document_type)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Penjelasan umum (satu baris, id=1). Dikelola super_admin.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS general_content (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  body LONGTEXT NOT NULL,
  updated_by BIGINT UNSIGNED NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_general_content_user FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

INSERT IGNORE INTO general_content (id, title, body) VALUES
(1, 'Sosialisasi Statistik', 'Halaman informasi umum sosialisasi statistik. Super admin dapat memperbarui penjelasan ini melalui aplikasi.');

-- ---------------------------------------------------------------------
-- Audit log: siapa melakukan apa, kapan, dari IP mana.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS activity_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NULL,
  action VARCHAR(80) NOT NULL,
  entity_type VARCHAR(80) NOT NULL,
  entity_id BIGINT UNSIGNED NULL,
  details JSON NULL,
  ip_address VARCHAR(45) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_activity_logs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_activity_logs_entity (entity_type, entity_id),
  INDEX idx_activity_logs_user (user_id, created_at),
  INDEX idx_activity_logs_created (created_at)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Statistik penggunaan: hanya angka rekap per hari, tanpa IP/identitas.
-- ---------------------------------------------------------------------
-- Kunjungan per halaman per hari.
-- visitors = pengunjung yang baru pertama kali datang hari itu (perkiraan, dari penanda di browser).
CREATE TABLE IF NOT EXISTS stat_page_views (
  view_date DATE NOT NULL,
  page VARCHAR(40) NOT NULL,
  views INT UNSIGNED NOT NULL DEFAULT 0,
  visitors INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (view_date, page)
) ENGINE=InnoDB;

-- Berapa kali sebuah file dibuka/diunduh per hari.
-- Tanpa foreign key supaya rekap tetap ada walau dokumennya dihapus.
CREATE TABLE IF NOT EXISTS stat_downloads (
  download_date DATE NOT NULL,
  entity_type ENUM('document','legal_basis','team_sk') NOT NULL,
  entity_id BIGINT UNSIGNED NOT NULL,
  downloads INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (download_date, entity_type, entity_id),
  KEY idx_stat_downloads_entity (entity_type, entity_id)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Data awal instansi. Silakan tambah/ubah daftar OPD sesuai kondisi Majene.
-- ---------------------------------------------------------------------
INSERT IGNORE INTO institutions (name, short_name, type) VALUES
('BPS Kabupaten Majene', 'BPS Majene', 'bps');
