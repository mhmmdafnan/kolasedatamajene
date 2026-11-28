export class HttpError extends Error {
  constructor(status, message, code = undefined) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const badRequest = (message, code = 'BAD_REQUEST') => new HttpError(400, message, code);
export const unauthorized = (message = 'Silakan login untuk mengakses fitur ini.', code = 'UNAUTHENTICATED') => new HttpError(401, message, code);
export const forbidden = (message = 'Anda tidak memiliki akses untuk tindakan ini.', code = 'FORBIDDEN') => new HttpError(403, message, code);
export const notFound = (message = 'Data tidak ditemukan.', code = 'NOT_FOUND') => new HttpError(404, message, code);
export const conflict = (message, code = 'CONFLICT') => new HttpError(409, message, code);
