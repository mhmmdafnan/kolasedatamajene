SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin','internal') NOT NULL DEFAULT 'internal',
  institution VARCHAR(190) NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS team_sk (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  document_number VARCHAR(150) NOT NULL,
  title VARCHAR(255) NOT NULL,
  sk_date DATE NULL,
  valid_from DATE NULL,
  valid_until DATE NULL,
  file_path VARCHAR(500) NULL,
  visibility ENUM('public','internal','admin') NOT NULL DEFAULT 'internal',
  created_by BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_team_sk_user FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS team_members (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  team_sk_id BIGINT UNSIGNED NOT NULL,
  name VARCHAR(150) NOT NULL,
  nip VARCHAR(30) NULL,
  position VARCHAR(150) NOT NULL,
  sequence_no INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_team_members_sk FOREIGN KEY (team_sk_id) REFERENCES team_sk(id) ON DELETE CASCADE,
  INDEX idx_team_members_sk (team_sk_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS legal_bases (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  regulation_number VARCHAR(150) NULL,
  regulation_year SMALLINT UNSIGNED NULL,
  description TEXT NULL,
  file_path VARCHAR(500) NULL,
  external_url VARCHAR(1000) NULL,
  visibility ENUM('public','internal','admin') NOT NULL DEFAULT 'internal',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_legal_bases_user FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS plans (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  year SMALLINT UNSIGNED NOT NULL,
  title VARCHAR(255) NOT NULL,
  target_institution VARCHAR(190) NULL,
  objective TEXT NULL,
  topic TEXT NULL,
  planned_date DATE NULL,
  responsible_person VARCHAR(150) NULL,
  status ENUM('draft','planned','completed','cancelled') NOT NULL DEFAULT 'draft',
  visibility ENUM('public','internal','admin') NOT NULL DEFAULT 'internal',
  created_by BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_plans_user FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_plans_year_status (year, status),
  INDEX idx_plans_visibility (visibility)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS realisations (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  plan_id BIGINT UNSIGNED NULL,
  title VARCHAR(255) NOT NULL,
  target_institution VARCHAR(190) NULL,
  actual_date DATE NULL,
  location VARCHAR(255) NULL,
  description TEXT NULL,
  results TEXT NULL,
  is_incidental BOOLEAN NOT NULL DEFAULT FALSE,
  status ENUM('draft','published') NOT NULL DEFAULT 'draft',
  visibility ENUM('public','internal','admin') NOT NULL DEFAULT 'internal',
  created_by BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_realisations_plan FOREIGN KEY (plan_id) REFERENCES plans(id) ON DELETE SET NULL,
  CONSTRAINT fk_realisations_user FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_realisations_date (actual_date),
  INDEX idx_realisations_visibility (visibility),
  INDEX idx_realisations_plan (plan_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS realisation_documents (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  realisation_id BIGINT UNSIGNED NOT NULL,
  document_type ENUM('invitation','material','documentation','minutes','report','other') NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  stored_name VARCHAR(255) NOT NULL UNIQUE,
  file_path VARCHAR(500) NOT NULL,
  mime_type VARCHAR(150) NOT NULL,
  file_size BIGINT UNSIGNED NOT NULL,
  visibility ENUM('public','internal','admin') NOT NULL DEFAULT 'internal',
  uploaded_by BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_documents_realisation FOREIGN KEY (realisation_id) REFERENCES realisations(id) ON DELETE CASCADE,
  CONSTRAINT fk_documents_user FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_documents_realisation (realisation_id),
  INDEX idx_documents_visibility (visibility)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS general_content (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  body LONGTEXT NOT NULL,
  updated_by BIGINT UNSIGNED NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_general_content_user FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

INSERT INTO general_content (id, title, body) VALUES
(1, 'Pembinaan Statistik', 'Halaman informasi umum pembinaan statistik. Admin dapat memperbarui penjelasan ini melalui aplikasi.')
ON DUPLICATE KEY UPDATE id = VALUES(id);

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
  INDEX idx_activity_logs_created (created_at)
) ENGINE=InnoDB;

SET FOREIGN_KEY_CHECKS = 1;
