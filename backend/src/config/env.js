import 'dotenv/config';

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 4000),
  frontendOrigin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
  jwtSecret: process.env.JWT_SECRET || '',
  cookieSecure: process.env.COOKIE_SECURE === 'true',
  maxUploadMb: Math.max(1, Number(process.env.MAX_UPLOAD_MB || 15)),
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'pembinaan_statistik'
  }
};

export const isProduction = env.nodeEnv === 'production';

export function assertEnv() {
  if (env.jwtSecret.length < 32) {
    throw new Error('JWT_SECRET wajib diisi di backend/.env dengan secret acak minimal 32 karakter.');
  }
}
