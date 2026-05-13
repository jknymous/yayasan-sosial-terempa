# Yayasan Sosial Terempa — Sistem Manajemen

Website manajemen yayasan sosial dengan fitur data anggota, iuran bulanan, sumbangan kematian, dan laporan keuangan.


## Tech Stack

- **Frontend**: React + Vite + Tailwind CSS
- **Backend**: Express JS
- **Database**: MySQL


## Cara Setup & Jalankan

### 1. Persiapan Database
1. Buka **XAMPP** → Start **Apache** dan **MySQL**
2. Buka browser → `http://localhost/phpmyadmin`
3. Klik **Import** → pilih file `backend/database.sql` → klik **Go**
4. Database `yayasan_db` akan otomatis terbuat beserta data awal

### 2. Setup Backend
```bash
cd backend
npm install
npm run dev
```
Backend berjalan di: `http://localhost:5000`

### 3. Setup Frontend
Buka terminal baru:
```bash
cd frontend
npm install
npm run dev
```
Frontend berjalan di: `http://localhost:5173`


## Akun Default

| Role    | Username | Password   |
|---------|----------|------------|
| Admin   | admin    | password   |
| Ketua   | ketua    | password   |
| Anggota | budi     | password   |
| Anggota | siti     | password   |
| Pengurus| ahmad    | password   |


## Fitur

### Admin
- **Dashboard** — Statistik pembayaran bulan ini
- **Anggota** — Tambah, edit, nonaktifkan anggota (role: Anggota, Pengurus, Orang Tua/Wanita, Ketua, Admin)
- **Sumbangan Kematian** — Input nama meninggal & nominal (maks 3 orang), otomatis hitung tagihan
- **Iuran Bulanan** — Generate tagihan, catat pembayaran (support cicilan + kredit lebih bayar)
- **Pemberian Sumbangan** — Catat uang keluar untuk ahli waris
- **Nama Meninggal** — Lihat status pemberian sumbangan per orang
- **Laporan Keuangan** — Per bulan, per tahun, keseluruhan

### Ketua
- Dashboard, Tagihan Pribadi, Profil, Laporan Keuangan

### Anggota / Pengurus / Orang Tua
- Dashboard, Tagihan Pribadi, Profil


## Iuran Logic

- **Iuran pokok**: Rp 6.000 / bulan (semua role)
- **Sumbangan kematian**: Hanya role **Anggota**, jumlah sesuai yang diinput admin
- **Cicilan**: Boleh bayar sebagian, sisa jadi hutang
- **Lebih bayar**: Otomatis jadi kredit, dipotong di tagihan bulan berikutnya

### Alur Generate Tagihan:
1. Admin input Sumbangan Kematian bulan ini (jika ada)
2. Admin klik **Generate Tagihan** di halaman Iuran Bulanan
3. Sistem otomatis buat tagihan untuk semua anggota aktif
4. Admin catat pembayaran satu per satu


## Konfigurasi

### Database (backend/config/db.js)
```js
host: 'localhost',
user: 'root',
password: '',      // Ganti jika MySQL XAMPP punya password
database: 'yayasan_db'
```

### CORS (backend/server.js)
```js
origin: 'http://localhost:5173'  // Sesuaikan jika port kamu berbeda
```

## ADA BAIKNYA JIKA INGIN MELAKUKAN CLONE, CHAT SAYA TERLEBIH DAHULU DAN JANGAN LUPA NINGGALIN STAR YAAA


