import 'dotenv/config';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import bcrypt from 'bcryptjs';
import { pool } from './db.js';

const rl = readline.createInterface({ input, output });
try {
  const name = (await rl.question('Nama admin: ')).trim();
  const email = (await rl.question('Email admin: ')).trim().toLowerCase();
  const password = await rl.question('Password awal (minimal 12 karakter): ');
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 12) {
    throw new Error('Input tidak valid. Nama, email valid, dan password minimal 12 karakter diperlukan.');
  }
  const hash = await bcrypt.hash(password, 12);
  const [result] = await pool.execute('INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,\'admin\')', [name,email,hash]);
  console.log(`Admin berhasil dibuat dengan ID ${result.insertId}. Simpan password di tempat aman.`);
} catch (err) {
  console.error(`Gagal membuat admin: ${err.message}`);
  process.exitCode = 1;
} finally {
  rl.close();
  await pool.end();
}
