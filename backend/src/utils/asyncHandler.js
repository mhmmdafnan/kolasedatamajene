/** Membungkus handler async supaya error otomatis diteruskan ke error handler Express. */
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
