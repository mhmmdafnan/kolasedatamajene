import { pool } from '../db.js';

export async function audit(req, action, entityType, entityId = null, details = null) {
  try {
    await pool.execute(
      'INSERT INTO activity_logs (user_id, action, entity_type, entity_id, details, ip_address) VALUES (?, ?, ?, ?, ?, ?)',
      [req.user?.id || null, action, entityType, entityId, details ? JSON.stringify(details) : null, req.ip]
    );
  } catch (err) {
    // Log failure should not leak sensitive details or break the main operation.
    console.error('Audit log write failed:', err.message);
  }
}
