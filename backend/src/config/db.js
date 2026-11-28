import mysql from 'mysql2/promise';
import { env } from './env.js';

export const pool = mysql.createPool({
  ...env.db,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4',
  // Kolom DATE/TIMESTAMP dikembalikan sebagai string apa adanya,
  // supaya tanggal tidak bergeser karena konversi zona waktu.
  dateStrings: true
});

/** Jalankan beberapa query dalam satu transaksi. Rollback otomatis jika ada error. */
export async function withTransaction(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
