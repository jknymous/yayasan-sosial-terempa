-- =============================================
-- YAYASAN SOSIAL - DATABASE SCHEMA
-- Jalankan file ini di phpMyAdmin atau MySQL
-- =============================================

CREATE DATABASE IF NOT EXISTS yayasan_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE yayasan_db;

-- Tabel Users (Admin, Ketua, Anggota)
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  username VARCHAR(50) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role ENUM('admin', 'ketua', 'anggota', 'pengurus', 'orang_tua') NOT NULL,
  nomor_hp VARCHAR(20),
  alamat TEXT,
  tanggal_lahir DATE,
  jenis_kelamin ENUM('L', 'P'),
  tanggal_bergabung DATE DEFAULT (CURDATE()),
  status ENUM('aktif', 'nonaktif') DEFAULT 'aktif',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Tabel Sumbangan Kematian (Pengaturan iuran kematian per bulan)
CREATE TABLE IF NOT EXISTS sumbangan_kematian (
  id INT AUTO_INCREMENT PRIMARY KEY,
  bulan INT NOT NULL COMMENT '1-12',
  tahun INT NOT NULL,
  nama_meninggal_1 VARCHAR(100),
  nominal_1 DECIMAL(12,2) DEFAULT 0,
  nama_meninggal_2 VARCHAR(100),
  nominal_2 DECIMAL(12,2) DEFAULT 0,
  nama_meninggal_3 VARCHAR(100),
  nominal_3 DECIMAL(12,2) DEFAULT 0,
  total_nominal DECIMAL(12,2) DEFAULT 0 COMMENT 'Total sumbangan kematian bulan ini',
  created_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY unique_bulan_tahun (bulan, tahun),
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

-- Tabel Iuran Bulanan (tagihan per anggota per bulan)
CREATE TABLE IF NOT EXISTS iuran_bulanan (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  bulan INT NOT NULL,
  tahun INT NOT NULL,
  iuran_pokok DECIMAL(12,2) DEFAULT 6000,
  sumbangan_kematian_id INT,
  total_sumbangan_kematian DECIMAL(12,2) DEFAULT 0,
  total_tagihan DECIMAL(12,2) DEFAULT 0,
  total_bayar DECIMAL(12,2) DEFAULT 0,
  sisa_hutang DECIMAL(12,2) DEFAULT 0,
  kredit DECIMAL(12,2) DEFAULT 0 COMMENT 'Lebih bayar masuk kredit',
  status ENUM('belum_bayar', 'bayar_sebagian', 'lunas') DEFAULT 'belum_bayar',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY unique_user_bulan (user_id, bulan, tahun),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (sumbangan_kematian_id) REFERENCES sumbangan_kematian(id) ON DELETE SET NULL
);

-- Tabel Transaksi Pembayaran (detail bayar per transaksi)
CREATE TABLE IF NOT EXISTS transaksi_pembayaran (
  id INT AUTO_INCREMENT PRIMARY KEY,
  iuran_id INT NOT NULL,
  user_id INT NOT NULL,
  jumlah_bayar DECIMAL(12,2) NOT NULL,
  catatan TEXT,
  diterima_oleh INT COMMENT 'admin yang menerima',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (iuran_id) REFERENCES iuran_bulanan(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (diterima_oleh) REFERENCES users(id) ON DELETE SET NULL
);

-- Tabel Pemberian Sumbangan (uang keluar)
CREATE TABLE IF NOT EXISTS pemberian_sumbangan (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sumbangan_kematian_id INT NOT NULL,
  nama_penerima VARCHAR(100) NOT NULL COMMENT 'Nama orang meninggal',
  nominal_diberikan DECIMAL(12,2) NOT NULL,
  tanggal_pemberian DATE NOT NULL,
  keterangan TEXT,
  created_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (sumbangan_kematian_id) REFERENCES sumbangan_kematian(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

-- =============================================
-- SEED DATA - Admin default
-- Password: admin123 (bcrypt hash)
-- =============================================
INSERT INTO users (nama, username, password, role, nomor_hp, tanggal_bergabung, status) VALUES
('Super Admin', 'admin', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin', '08123456789', CURDATE(), 'aktif'),
('Ketua Yayasan', 'ketua', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'ketua', '08234567890', CURDATE(), 'aktif'),
('Budi Santoso', 'budi', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'anggota', '08345678901', CURDATE(), 'aktif'),
('Siti Rahayu', 'siti', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'anggota', '08456789012', CURDATE(), 'aktif'),
('Ahmad Fauzi', 'ahmad', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'pengurus', '08567890123', CURDATE(), 'aktif');

-- Note: Semua password default adalah "password"
-- Hash di atas adalah hash bcrypt dari string "password"
