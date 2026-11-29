# Kolase Data Majene: Dashboard Pembinaan Statistik

Aplikasi untuk mengelola dan menampilkan kegiatan pembinaan statistik: penjelasan umum, SK tim, dasar hukum, rencana, realisasi beserta dokumennya, dan dashboard ringkasan.

- `backend/`: REST API (Node.js + Express + MySQL/MariaDB)
- `frontend/`: tampilan web (React + Vite)
- `ARCHITECTURE.md`: rancangan role, hak akses, dan keamanan
- `backend/API.md`: dokumentasi seluruh endpoint API

## Struktur backend

```
backend/
├── schema.sql            # struktur database (aman dijalankan ulang)
├── reset-dev.sql         # hapus database, KHUSUS development
├── storage/private/      # file upload (tidak di-commit)
└── src/
    ├── server.js         # titik masuk, menyalakan server
    ├── app.js            # konfigurasi Express (keamanan, CORS, cookie)
    ├── routes.js         # daftar semua modul API
    ├── config/           # env dan koneksi database
    ├── middleware/       # auth, upload, error handler
    ├── services/         # penyimpanan file, audit log
    ├── utils/            # validasi, hak akses, password, error
    ├── scripts/          # createAdmin.js
    └── modules/          # satu folder per fitur
        └── plans/
            ├── plans.routes.js      # URL + middleware akses
            ├── plans.controller.js  # validasi input + aturan bisnis
            └── plans.service.js     # query database
```

## Struktur frontend

```
frontend/src/
├── main.jsx              # titik masuk React
├── App.jsx               # layout + routing (#/plans, #/team, dst.)
├── api/                  # semua pemanggilan API (index.js, client.js)
├── context/              # AuthContext (login/role), ToastContext (notifikasi)
├── hooks/                # useAsync, useSubmit, useListQuery, useHashRoute, ...
├── constants/            # menu navigasi, label status/visibilitas/jenis dokumen
├── utils/                # format tanggal, helper form, validasi file upload
├── components/
│   ├── layout/           # Sidebar, Topbar, Footer
│   ├── ui/               # Modal, FileInput, Pagination, Badge, FilterBar, ...
│   ├── forms/            # form rencana, realisasi, dokumen, SK, dasar hukum, user, instansi
│   ├── realisations/     # kartu realisasi + daftar dokumen
│   └── auth/             # modal login, modal password sementara
├── pages/                # satu file per halaman
└── styles/               # base.css (tampilan dasar), components.css (komponen baru)
```

## Menjalankan di lokal (XAMPP)

**1. Database**
Nyalakan MySQL di XAMPP, buka phpMyAdmin, tab **Import**, pilih `backend/schema.sql`.
Database `pembinaan_statistik` akan terbentuk.

**2. Backend**
Buat file `backend/.env`:
```env
PORT=4000
NODE_ENV=development
FRONTEND_ORIGIN=http://localhost:5173

DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=pembinaan_statistik

# Isi dengan string acak minimal 32 karakter. Buat dengan:
# node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
JWT_SECRET=

COOKIE_SECURE=false
MAX_UPLOAD_MB=5
```
Lalu:
```bash
cd backend
npm install
npm run create-admin   # buat akun super admin pertama
npm run dev            # http://localhost:4000/api/health
```

**3. Frontend**
Salin `frontend/.env.example` menjadi `frontend/.env`, lalu:
```bash
cd frontend
npm install
npm run dev            # http://localhost:5173
```

**4. (Opsional) Data dummy untuk uji coba**
Jalankan setelah `npm run create-admin`, cukup sekali:
```bash
cd backend
npm run seed:dummy
```
Script ini mengisi 7 OPD, 6 akun uji, 5 dasar hukum, 2 SK tim, 12 rencana, dan 10 realisasi beserta file contoh (PDF/PNG). Semua akun uji memakai password `UjiCoba#2026!`:

| Email | Peran | Catatan |
|---|---|---|
| bps.uji@contoh.test | internal (BPS Majene) | |
| kominfo.uji@contoh.test | internal (Diskominfo) | |
| dinkes.uji@contoh.test | internal (Dinkes) | |
| bappeda.uji@contoh.test | internal (Bappeda) | wajib ganti password saat login |
| nonaktif.uji@contoh.test | internal (Distan) | akun nonaktif, login harus ditolak |
| superadmin.uji@contoh.test | super admin | |

Untuk mengulang dari nol: jalankan `reset-dev.sql`, import `schema.sql`, `npm run create-admin`, lalu `npm run seed:dummy`. File lama di `backend/storage/private` boleh dihapus manual. **Jangan dijalankan di server produksi** (script menolak jalan jika `NODE_ENV=production`).

## Migrasi database
Kalau database sudah terisi dan ada perubahan struktur, jangan import ulang `schema.sql`. Jalankan file di folder `migrations/` (sekali saja, sebagai root), misalnya:
```bash
mariadb NAMA_DB < migrations/2026-11-29-statistik.sql
```
Database baru yang dibuat dari `schema.sql` sudah berisi semua tabel, jadi tidak perlu migrasi.

## Alur akun
1. Super admin login, tambahkan daftar instansi (BPS dan OPD).
2. Super admin membuat akun pegawai dan memberikan password sementara.
3. Pegawai login dan wajib mengganti password sebelum bisa memakai fitur lain.

## Produksi
Lihat bagian "Sebelum produksi" di `ARCHITECTURE.md` (HTTPS, `COOKIE_SECURE=true`, user database khusus, backup).
