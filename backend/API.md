# Dokumentasi API: Dashboard Pembinaan Statistik

Base URL (development): `http://localhost:4000/api`

## Aturan umum

**Login** memakai cookie `ps_session` (HttpOnly). Dari frontend, setiap request wajib memakai `credentials: 'include'`:
```js
fetch(`${API}/plans`, { credentials: 'include' })
```

**Format respons sukses**
```json
{ "data": { ... } }
```
List yang memakai halaman:
```json
{ "data": [ ... ], "meta": { "page": 1, "limit": 20, "total": 57, "total_pages": 3 } }
```
Parameter halaman: `?page=1&limit=20` (maksimal 100).

**Format respons error**
```json
{ "error": "Pesan untuk ditampilkan ke pengguna.", "code": "KODE_ERROR" }
```

| Status | Arti |
|---|---|
| 400 | Input tidak valid |
| 401 | Belum login (`UNAUTHENTICATED`) |
| 403 | Tidak punya akses (`FORBIDDEN`), atau wajib ganti password dulu (`PASSWORD_CHANGE_REQUIRED`) |
| 404 | Data tidak ada **atau** tidak boleh dilihat |
| 409 | Bentrok, misal email sudah dipakai (`DUPLICATE`) atau data masih dipakai (`IN_USE`, `HAS_REALISATIONS`) |
| 429 | Terlalu banyak percobaan (`RATE_LIMITED`) |
| 503 | Database belum siap |

**Kolom akses:** 🌐 publik · 🔑 login (internal & super admin) · 👑 super admin saja.
Ubah/hapus rencana, realisasi, dan dokumen oleh pengguna internal hanya untuk data milik instansinya. Setiap item di respons punya `can_edit: true/false` untuk menampilkan/menyembunyikan tombol di frontend.

**Upload file:** pakai `multipart/form-data` dengan field `file`. Format: PDF, JPG, PNG, WEBP, DOCX, PPTX, XLSX. Ukuran maksimal sesuai `MAX_UPLOAD_MB` (default 5 MB). Jenis file dicek dari isinya, bukan dari nama file.

**Tanggal** selalu `YYYY-MM-DD`.

---

## Auth

| Method | Endpoint | Akses | Keterangan |
|---|---|---|---|
| POST | `/auth/login` | 🌐 | Body: `{ email, password }`. Maks 10 percobaan / 15 menit |
| POST | `/auth/logout` | 🌐 | Hapus cookie sesi |
| GET | `/auth/me` | 🔑 | Data user yang sedang login |
| POST | `/auth/change-password` | 🔑 | Body: `{ current_password, new_password }` |

Respons login / me:
```json
{ "data": { "id": 3, "name": "Budi", "email": "budi@majenekab.go.id", "role": "internal",
  "institution_id": 4, "institution_name": "Dinas Kominfo", "must_change_password": true } }
```
Jika `must_change_password` bernilai `true`, frontend wajib mengarahkan ke halaman ganti password. Endpoint lain akan membalas 403 `PASSWORD_CHANGE_REQUIRED` sampai password diganti.

Password baru: minimal 12 karakter, berbeda dari password lama, tidak mengandung nama email. Setelah ganti password, sesi di perangkat lain otomatis keluar.

## Dashboard

| Method | Endpoint | Akses | Keterangan |
|---|---|---|---|
| GET | `/dashboard?year=2026` | 🌐 | Publik hanya menghitung data publik |

```json
{ "data": {
  "year": 2026, "available_years": [2026, 2025],
  "plans": { "total": 12, "planned": 5, "completed": 6, "cancelled": 1 },
  "realisations": { "total": 9, "incidental": 2 },
  "documents": { "total": 31 },
  "realisations_per_month": [ { "month": 1, "total": 0 }, "... 12 bulan" ],
  "top_institutions": [ { "id": 4, "name": "Dinas Kominfo", "total": 3 } ],
  "recent_realisations": [ { "id": 9, "title": "...", "actual_date": "2026-11-20", "location": "...", "target_institution_name": "..." } ]
} }
```

## Penjelasan umum

| Method | Endpoint | Akses | Keterangan |
|---|---|---|---|
| GET | `/content/general` | 🌐 | |
| PUT | `/content/general` | 👑 | Body: `{ title, body }` |

## Instansi (BPS & OPD)

| Method | Endpoint | Akses | Keterangan |
|---|---|---|---|
| GET | `/institutions` | 🌐 | Instansi aktif. Super admin: `?all=1` untuk termasuk nonaktif |
| POST | `/institutions` | 👑 | Body: `{ name, short_name?, type: "bps" \| "opd" \| "lainnya" }` |
| PUT | `/institutions/:id` | 👑 | Body sama dengan POST |
| PATCH | `/institutions/:id/status` | 👑 | Body: `{ is_active: true \| false }` |

## Pengguna

Semua endpoint 👑 super admin.

| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/users?q=&role=&institution_id=&active=&page=` | Daftar pengguna |
| GET | `/users/:id` | Detail |
| POST | `/users` | Body: `{ name, email, role: "internal" \| "super_admin", institution_id }` |
| PUT | `/users/:id` | Body sama dengan POST |
| PATCH | `/users/:id/status` | Body: `{ is_active: true \| false }` |
| POST | `/users/:id/reset-password` | Buat password sementara baru |

`POST /users` dan `reset-password` mengembalikan password sementara **satu kali saja**:
```json
{ "data": { "id": 7, "...": "..." }, "temporary_password": "Kp7wXr2mQa9hTd" }
```
Tampilkan ke super admin untuk diberikan ke pegawai. Pengguna internal wajib punya `institution_id`. Super admin tidak bisa menonaktifkan/menurunkan role akun sendiri, dan super admin aktif terakhir tidak bisa dinonaktifkan.

## SK Tim

| Method | Endpoint | Akses | Keterangan |
|---|---|---|---|
| GET | `/team-sk` | 🔑 | Daftar SK + `member_count`, `is_valid`, `has_file` |
| GET | `/team-sk/:id` | 🔑 | Detail + `members` |
| GET | `/team-sk/:id/file` | 🔑 | Unduh file SK. `?inline=1` untuk pratinjau PDF |
| POST | `/team-sk` | 👑 | multipart / JSON, lihat di bawah |
| PUT | `/team-sk/:id` | 👑 | Sama dengan POST, plus `remove_file=true` untuk hapus file |
| DELETE | `/team-sk/:id` | 👑 | Hapus SK, anggota, dan file |

Field: `document_number`*, `title`*, `sk_date`, `valid_from`, `valid_until`, `file` (opsional),
`members` = JSON array, contoh:
```json
[ { "name": "Andi", "nip": "1987...", "position": "Ketua", "institution_id": 1 },
  { "name": "Sari", "nip": null, "position": "Anggota", "institution_id": 4 } ]
```
Saat multipart, kirim `members` sebagai string JSON. Jika `members` tidak dikirim saat PUT, anggota tidak diubah. Jika dikirim, daftar anggota diganti seluruhnya (urutan = urutan di array).

## Dasar hukum

| Method | Endpoint | Akses | Keterangan |
|---|---|---|---|
| GET | `/legal-bases?q=&year=` | 🌐 | Publik: hanya yang `visibility=public` dan aktif |
| GET | `/legal-bases/:id` | 🌐 | |
| GET | `/legal-bases/:id/file` | 🌐 | `?inline=1` untuk pratinjau |
| POST | `/legal-bases` | 👑 | multipart / JSON |
| PUT | `/legal-bases/:id` | 👑 | plus `remove_file=true` |
| DELETE | `/legal-bases/:id` | 👑 | |

Field: `title`*, `regulation_number`, `regulation_year`, `description`, `external_url` (http/https), `visibility` (`public`/`internal`, default `internal`), `is_active` (default `true`), `file`.

## Rencana pembinaan

| Method | Endpoint | Akses | Keterangan |
|---|---|---|---|
| GET | `/plans?year=&status=&target_institution_id=&q=&mine=1&page=` | 🌐 | Publik: hanya publik & bukan draft. `mine=1` = milik instansi saya |
| GET | `/plans/:id` | 🌐 | Detail + daftar `realisations` |
| POST | `/plans` | 🔑 | Pemilik otomatis = instansi pembuat |
| PUT | `/plans/:id` | 🔑 | Hanya instansi pemilik / super admin |
| DELETE | `/plans/:id` | 🔑 | Ditolak 409 jika sudah punya realisasi |

Body:
```json
{ "year": 2026, "title": "Pembinaan metadata statistik sektoral", "target_institution_id": 4,
  "objective": "...", "topic": "...", "planned_date": "2026-03-10", "responsible_person": "Andi",
  "status": "planned", "visibility": "public" }
```
`status`: `draft` | `planned` | `completed` | `cancelled` (default `draft`). `visibility`: `public` | `internal` (default `public`).
Super admin boleh menambahkan `owner_institution_id`.

## Realisasi pembinaan

| Method | Endpoint | Akses | Keterangan |
|---|---|---|---|
| GET | `/realisations?year=&plan_id=&target_institution_id=&status=&q=&mine=1&page=` | 🌐 | Publik: hanya publik & `published` |
| GET | `/realisations/:id` | 🌐 | Detail + `documents` yang boleh dilihat |
| POST | `/realisations` | 🔑 | |
| PUT | `/realisations/:id` | 🔑 | Hanya instansi pemilik / super admin |
| DELETE | `/realisations/:id` | 🔑 | Ikut menghapus semua dokumennya |

Body:
```json
{ "plan_id": 5, "title": "Pembinaan metadata Dinas Kominfo", "target_institution_id": 4,
  "actual_date": "2026-03-12", "location": "Aula Kominfo", "description": "...", "results": "...",
  "status": "published", "visibility": "public" }
```
Tanpa `plan_id` = kegiatan insidental (`is_incidental` otomatis `true`). Jika `target_institution_id` kosong, diambil dari rencana. `status: "published"` wajib punya `actual_date`.

## Dokumen realisasi

| Method | Endpoint | Akses | Keterangan |
|---|---|---|---|
| GET | `/documents?realisation_id=&document_type=&page=` | 🌐 | Publik: dokumen publik dari realisasi publik & published |
| GET | `/documents/:id/download` | 🌐 | `?inline=1` untuk pratinjau PDF/gambar |
| POST | `/documents` | 🔑 | multipart: `file`*, `realisation_id`*, `document_type`, `visibility` |
| PATCH | `/documents/:id` | 🔑 | Body: `{ document_type?, visibility? }` tanpa upload ulang |
| DELETE | `/documents/:id` | 🔑 | |

`document_type`: `invitation` (undangan) | `material` (materi) | `documentation` (dokumentasi) | `minutes` (notula) | `report` (laporan) | `other`.
`visibility` default `internal`, jadi file tidak terbuka ke publik tanpa sengaja.

Contoh upload dari frontend:
```js
const form = new FormData();
form.append('file', fileInput.files[0]);
form.append('realisation_id', 9);
form.append('document_type', 'minutes');
form.append('visibility', 'public');
await fetch(`${API}/documents`, { method: 'POST', body: form, credentials: 'include' });
```

## Audit log

| Method | Endpoint | Akses | Keterangan |
|---|---|---|---|
| GET | `/activity-logs?user_id=&entity_type=&action=&page=&limit=` | 👑 | Maks 200 per halaman |

## Health check

`GET /health` → `{ "ok": true }` jika server dan database jalan.

## Statistik penggunaan

Hanya angka rekap per hari yang disimpan (tabel `stat_page_views` dan `stat_downloads`): tanpa IP, nama, atau identitas pengunjung. Setiap kali dokumen, dasar hukum, atau file SK dibuka/diunduh, hitungannya bertambah otomatis.

| Method | Endpoint | Akses | Keterangan |
|---|---|---|---|
| POST | `/stats/visit` | publik | Body `{ page, new_visitor }`. `page` harus id menu yang dikenal; permintaan dari bot diabaikan. Dibatasi 300 per 15 menit per IP. Balasan 204. |
| GET | `/stats/public` | publik | `total_views`, `month_views`, `month_visitors`, `total_downloads`, `tracking_since`. |
| GET | `/stats/institution?year=&institution_id=` | login | Internal: hanya instansinya sendiri (instansi lain → 403). Super admin boleh memilih `institution_id`. |
| GET | `/stats/overview?year=` | super admin | Tren bulanan, halaman & dokumen terpopuler, keaktifan per instansi. |
| GET | `/stats/export?year=` | super admin | File Excel (.xlsx) berisi 5 sheet laporan. |

Kelengkapan dokumen = realisasi terpublikasi yang punya undangan, materi, dokumentasi, notula, dan laporan.
