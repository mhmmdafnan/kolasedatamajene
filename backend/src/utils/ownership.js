import { isSuperAdmin } from './permissions.js';
import { optionalId } from './validate.js';

/**
 * Menentukan instansi pemilik data (rencana/realisasi).
 * - Internal: selalu instansinya sendiri, tidak bisa diubah lewat request.
 * - Super admin: boleh memilih lewat body.owner_institution_id.
 * Untuk update, mengembalikan undefined artinya "jangan diubah".
 */
export function resolveOwner(user, body, { forUpdate = false } = {}) {
  if (isSuperAdmin(user)) {
    if (forUpdate && body?.owner_institution_id === undefined) return undefined;
    return optionalId(body?.owner_institution_id, 'Instansi pemilik');
  }
  return forUpdate ? undefined : user.institution_id;
}
