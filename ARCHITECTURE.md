# Arsitektur dan keputusan keamanan

## Role
- Publik: tidak memiliki akun. Hanya data berstatus publik dan dokumen visibilitas `public` yang dapat diakses.
- Internal: akun dibuat oleh admin. Dapat membaca data visibilitas `public` dan `internal`.
- Admin: dapat membaca seluruh visibilitas dan melakukan pengelolaan data.

Role anonim bukan nilai yang disimpan di tabel `users`; middleware memberi role `public` jika cookie tidak ada/tidak valid.

## Otorisasi
- Cookie `ps_session` bersifat HttpOnly, SameSite=Lax, dan Secure saat `COOKIE_SECURE=true`.
- JWT hanya membawa identitas awal; role dan status aktif diperiksa kembali dari database pada setiap request.
- Operasi CRUD memakai pemeriksaan admin di backend.
- Dokumen disimpan di `backend/storage/private` dan tidak disajikan sebagai static assets. Unduhan melalui endpoint yang memeriksa visibilitas.
- File unggahan dibatasi ke PDF, gambar umum, DOCX, PPTX, XLSX dan batas ukuran dari konfigurasi.

## Keputusan data
- Satu rencana dapat memiliki banyak realisasi.
- Realisasi tanpa rencana dapat menggunakan `plan_id = NULL` dan ditandai `is_incidental = true`.
- Visibilitas data dan status publikasi dipisahkan.
- Dokumen memiliki visibilitas per file, terpisah dari visibilitas realisasi.
- Audit log mencatat aksi penting.

## Sebelum produksi
- Wajib HTTPS dan `COOKIE_SECURE=true`.
- Gunakan secret acak yang kuat, jangan commit `.env`.
- Gunakan akun database khusus aplikasi dengan hak minimum, bukan root.
- Tambahkan backup database dan file, pemantauan log, antivirus/malware scanning unggahan, validasi magic bytes, dan uji penetrasi.
- Terapkan kebijakan retensi dan persetujuan publikasi dokumen sesuai aturan instansi.
