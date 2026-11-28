// Membuat akun super admin pertama lewat terminal: npm run create-admin
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { pool } from '../config/db.js';
import { hashPassword, validateNewPassword } from '../utils/password.js';
import { email as validEmail, text } from '../utils/validate.js';

const rl = readline.createInterface({ input, output });
try {
  const name = text(await rl.question('Nama super admin: '), 'Nama', { required: true, max: 150 });
  const email = validEmail(await rl.question('Email super admin: '));
  const password = validateNewPassword(await rl.question('Password (minimal 12 karakter): '), { email });

  const [result] = await pool.query(
    `INSERT INTO users (name, email, password_hash, role, must_change_password, password_changed_at)
     VALUES (?, ?, ?, 'super_admin', FALSE, NOW())`,
    [name, email, await hashPassword(password)]
  );
  console.log(`Super admin berhasil dibuat dengan ID ${result.insertId}. Simpan password di tempat aman.`);
} catch (err) {
  const msg = err.code === 'ER_DUP_ENTRY' ? 'Email sudah terdaftar.' : err.message;
  console.error(`Gagal membuat super admin: ${msg}`);
  process.exitCode = 1;
} finally {
  rl.close();
  await pool.end();
}
