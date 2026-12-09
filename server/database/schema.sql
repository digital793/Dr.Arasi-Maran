-- MySQL Database Schema for Dr. Arasi Maran Website & Admin CMS
-- Compatible with MySQL 8.0+ and MariaDB on Hostinger hPanel

CREATE TABLE IF NOT EXISTS admin_users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(80) NOT NULL UNIQUE,
  display_name VARCHAR(120) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('super_admin', 'editor') NOT NULL DEFAULT 'super_admin',
  last_login_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS site_settings (
  setting_key VARCHAR(100) NOT NULL PRIMARY KEY,
  setting_value LONGTEXT NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS page_seo (
  page_slug VARCHAR(64) NOT NULL PRIMARY KEY,
  meta_title VARCHAR(255) NOT NULL,
  meta_description TEXT NULL,
  meta_keywords VARCHAR(500) NULL,
  canonical_url VARCHAR(255) NULL,
  og_title VARCHAR(255) NULL,
  og_description TEXT NULL,
  og_image VARCHAR(500) NULL,
  robots VARCHAR(64) NOT NULL DEFAULT 'index, follow',
  structured_data LONGTEXT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS page_content_overrides (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  page_slug VARCHAR(64) NOT NULL,
  element_key VARCHAR(160) NOT NULL,
  tag_name VARCHAR(32) NULL,
  text_content LONGTEXT NULL,
  html_content LONGTEXT NULL,
  href_url VARCHAR(500) NULL,
  src_url VARCHAR(500) NULL,
  alt_text VARCHAR(255) NULL,
  style_json TEXT NULL,
  is_hidden TINYINT(1) NOT NULL DEFAULT 0,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_page_element (page_slug, element_key),
  INDEX idx_page_slug (page_slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS media_assets (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  filename VARCHAR(180) NOT NULL,
  url VARCHAR(500) NOT NULL,
  mime_type VARCHAR(80) NOT NULL,
  size_bytes INT UNSIGNED NOT NULL DEFAULT 0,
  alt_text VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS hospitals (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(32) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  address VARCHAR(255) NOT NULL,
  opd_hours VARCHAR(160) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  whatsapp_url VARCHAR(500) NULL,
  opd_days_json VARCHAR(64) NULL,
  opd_ranges_json VARCHAR(120) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO hospitals (slug, name, address, opd_hours, phone, opd_days_json, opd_ranges_json)
VALUES
  ('apollo', 'Apollo Hospitals', 'Greams Road, Thousand Lights, Chennai', 'Monday - Friday, 9:00 AM - 1:00 PM', '+91 44 2829 0200', '[1,2,3,4,5,6]', '[[540,780],[840,1020],[1020,1140]]'),
  ('kaveri', 'Kauvery Hospital', '81, TTK Road, Alwarpet, Chennai', 'Monday - Saturday, 3:00 PM - 7:00 PM', '+91 44 4000 6000', '[1,3,5]', '[[540,780],[840,1020]]'),
  ('general', 'Second Opinion & Reports Review', 'Digital & In-Person Clinical Review, Chennai', 'Review feedback within 24-48 hours', '+91 44 2829 0200', '[]', '[]')
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  address = VALUES(address),
  opd_hours = VALUES(opd_hours),
  phone = VALUES(phone);

CREATE TABLE IF NOT EXISTS appointments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  reference_code VARCHAR(20) NOT NULL UNIQUE,
  hospital_slug VARCHAR(32) NOT NULL,
  patient_name VARCHAR(120) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  email VARCHAR(160) NULL,
  patient_type ENUM('new', 'returning') NOT NULL DEFAULT 'new',
  reason VARCHAR(120) NOT NULL DEFAULT 'First consultation',
  preferred_date DATE NULL,
  preferred_time VARCHAR(16) NULL,
  preferred_call_window VARCHAR(64) NULL,
  is_flexible TINYINT(1) NOT NULL DEFAULT 0,
  message TEXT NULL,
  admin_notes TEXT NULL,
  consent_given TINYINT(1) NOT NULL DEFAULT 1,
  status ENUM('pending', 'confirmed', 'completed', 'cancelled') NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_appointments_hospital_date (hospital_slug, preferred_date, status),
  INDEX idx_appointments_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(190) NOT NULL UNIQUE,
  status ENUM('subscribed', 'unsubscribed') NOT NULL DEFAULT 'subscribed',
  source VARCHAR(64) NOT NULL DEFAULT 'website',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS podcast_episodes (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(120) NOT NULL UNIQUE,
  title VARCHAR(200) NOT NULL,
  guest_name VARCHAR(160) NULL,
  youtube_id VARCHAR(32) NULL,
  duration_label VARCHAR(32) NULL,
  published_at DATE NULL,
  is_featured TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS blog_posts (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(140) NOT NULL UNIQUE,
  title VARCHAR(220) NOT NULL,
  category VARCHAR(80) NOT NULL,
  excerpt TEXT NULL,
  content LONGTEXT NULL,
  is_published TINYINT(1) NOT NULL DEFAULT 0,
  published_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
