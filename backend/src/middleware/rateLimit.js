import rateLimit from 'express-rate-limit';

export const createLimiter = (limit, message, windowMinutes = 15) => rateLimit({
  windowMs: windowMinutes * 60 * 1000,
  limit,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: message, code: 'RATE_LIMITED' }
});

/** Batasi jumlah upload per IP supaya server tidak dibanjiri file. */
export const uploadLimiter = createLimiter(60, 'Terlalu banyak unggahan. Coba lagi beberapa menit lagi.');
