import { pool } from '../config/db.js';

/**
 * Catat aktivitas penting ke activity_logs.
 * userId bisa dioper manual (misal saat login, ketika req.user belum terisi).
 */
export async function audit(req, action, entityType, entityId = null, details = null, { userId } = {}) {
  try {
    await pool.query(
      'INSERT INTO activity_logs (user_id, action, entity_type, entity_id, details, ip_address) VALUES (?, ?, ?, ?, ?, ?)',
      [userId ?? req.user?.id ?? null, action, entityType, entityId, details ? JSON.stringify(details) : null, req.ip || null]
    );
  } catch (err) {
    // Gagal mencatat log tidak boleh menggagalkan proses utama.
    console.error('Gagal menulis audit log:', err.message);
  }
}
