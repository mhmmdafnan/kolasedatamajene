export const ROLES = Object.freeze({
  SUPER_ADMIN: 'super_admin',
  INTERNAL: 'internal',
  PUBLIC: 'public'
});

export const USER_ROLES = [ROLES.SUPER_ADMIN, ROLES.INTERNAL];
export const VISIBILITIES = ['public', 'internal'];

export const isLoggedIn = (user) => user?.role === ROLES.SUPER_ADMIN || user?.role === ROLES.INTERNAL;
export const isSuperAdmin = (user) => user?.role === ROLES.SUPER_ADMIN;

/**
 * Data rencana/realisasi hanya boleh diubah/dihapus oleh:
 * - super admin, atau
 * - pengguna internal dari instansi pemilik data (owner_institution_id).
 */
export function canModifyOwned(user, row) {
  if (isSuperAdmin(user)) return true;
  if (user?.role !== ROLES.INTERNAL || !row) return false;
  return row.owner_institution_id != null && Number(row.owner_institution_id) === Number(user.institution_id);
}

/**
 * Filter SQL untuk data yang boleh dilihat pengunjung publik.
 * Pengguna yang login (internal & super admin) melihat semua data.
 */
const PUBLIC_FILTERS = {
  plans: (a) => `${a}.visibility = 'public' AND ${a}.status <> 'draft'`,
  realisations: (a) => `${a}.visibility = 'public' AND ${a}.status = 'published'`,
  // Dokumen publik hanya jika realisasinya juga publik dan sudah published.
  documents: (a, r = 'r') => `${a}.visibility = 'public' AND ${r}.visibility = 'public' AND ${r}.status = 'published'`,
  legalBases: (a) => `${a}.visibility = 'public' AND ${a}.is_active = 1`
};

export function visibilityWhere(user, kind, alias, parentAlias) {
  if (isLoggedIn(user)) return '1=1';
  return PUBLIC_FILTERS[kind](alias, parentAlias);
}
