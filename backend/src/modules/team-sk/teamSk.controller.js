import { asyncHandler } from '../../utils/asyncHandler.js';
import { recordDownload } from '../stats/stats.service.js';
import { badRequest, notFound } from '../../utils/httpError.js';
import { jsonField } from '../../utils/body.js';
import * as v from '../../utils/validate.js';
import { audit } from '../../services/audit.js';
import { removeStored, saveUpload, sendStoredFile } from '../../services/storage.js';
import * as service from './teamSk.service.js';

function validate(body) {
  const data = {
    document_number: v.text(body?.document_number, 'Nomor SK', { required: true, max: 150 }),
    title: v.text(body?.title, 'Judul SK', { required: true, max: 255 }),
    sk_date: v.date(body?.sk_date, 'Tanggal SK'),
    valid_from: v.date(body?.valid_from, 'Berlaku mulai'),
    valid_until: v.date(body?.valid_until, 'Berlaku sampai')
  };
  if (data.valid_from && data.valid_until && data.valid_from > data.valid_until) {
    throw badRequest('Tanggal "berlaku mulai" tidak boleh setelah "berlaku sampai".');
  }
  return data;
}

/** members: [{ name, nip, position, institution_id }] -> undefined jika tidak dikirim (tidak diubah). */
function validateMembers(raw) {
  const members = jsonField(raw, 'Anggota tim');
  if (members === undefined) return undefined;
  if (!Array.isArray(members) || members.length > 200) throw badRequest('Anggota tim harus berupa daftar (maksimal 200 orang).');
  return members.map((m, i) => ({
    name: v.text(m?.name, `Nama anggota ke-${i + 1}`, { required: true, max: 150 }),
    nip: v.text(m?.nip, `NIP anggota ke-${i + 1}`, { max: 30 }),
    position: v.text(m?.position, `Jabatan anggota ke-${i + 1}`, { required: true, max: 150 }),
    institution_id: v.optionalId(m?.institution_id, `Instansi anggota ke-${i + 1}`)
  }));
}

const toSk = ({ file_stored_name: _hidden, ...sk }) => ({ ...sk, is_valid: Boolean(sk.is_valid), has_file: Boolean(sk.file_original_name) });

async function getOr404(id) {
  const sk = await service.findById(id);
  if (!sk) throw notFound('SK tidak ditemukan.');
  return sk;
}

export const list = asyncHandler(async (_req, res) => {
  const rows = await service.list();
  res.json({ data: rows.map((r) => ({ ...toSk(r), member_count: Number(r.member_count) })) });
});

export const detail = asyncHandler(async (req, res) => {
  const sk = await getOr404(v.id(req.params.id));
  res.json({ data: { ...toSk(sk), members: await service.listMembers(sk.id) } });
});

export const create = asyncHandler(async (req, res) => {
  const data = validate(req.body);
  const members = validateMembers(req.body?.members);
  const file = await saveUpload(req.file, { required: false });
  let id;
  try {
    id = await service.create(data, file, members, req.user.id);
  } catch (err) {
    await removeStored(file?.storedName);
    throw err;
  }
  await audit(req, 'create', 'team_sk', id, { document_number: data.document_number });
  const sk = await service.findById(id);
  res.status(201).json({ data: { ...toSk(sk), members: await service.listMembers(id) } });
});

export const update = asyncHandler(async (req, res) => {
  const id = v.id(req.params.id);
  const old = await getOr404(id);
  const data = validate(req.body);
  const members = validateMembers(req.body?.members);
  const newFile = await saveUpload(req.file, { required: false });
  const fileChange = newFile || (v.bool(req.body?.remove_file) ? null : undefined);

  try {
    await service.update(id, data, fileChange, members, req.user.id);
  } catch (err) {
    await removeStored(newFile?.storedName);
    throw err;
  }
  if (fileChange !== undefined) await removeStored(old.file_stored_name);

  await audit(req, 'update', 'team_sk', id, { document_number: data.document_number, file_changed: fileChange !== undefined });
  const sk = await service.findById(id);
  res.json({ data: { ...toSk(sk), members: await service.listMembers(id) } });
});

export const remove = asyncHandler(async (req, res) => {
  const id = v.id(req.params.id);
  const sk = await getOr404(id);
  await service.remove(id);
  await removeStored(sk.file_stored_name);
  await audit(req, 'delete', 'team_sk', id, { document_number: sk.document_number });
  res.json({ data: { ok: true } });
});

export const downloadFile = asyncHandler(async (req, res) => {
  const sk = await getOr404(v.id(req.params.id));
  if (!sk.file_stored_name) throw notFound('SK ini belum memiliki file.');
  await audit(req, 'download', 'team_sk', sk.id);
  recordDownload('team_sk', sk.id);
  sendStoredFile(res, { storedName: sk.file_stored_name, originalName: sk.file_original_name, mime: sk.file_mime }, { inline: v.bool(req.query.inline) });
});
