import dotenv from 'dotenv';

dotenv.config();

const nodeEnv = process.env.NODE_ENV || 'development';
const isProd = nodeEnv === 'production';

function sanitizeMongoUri(raw) {
  if (!raw) return '';
  let value = String(raw).trim();
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    value = value.slice(1, -1).trim();
  }
  if (value.startsWith('MONGODB_URI=')) {
    value = value.slice('MONGODB_URI='.length).trim();
  }
  return value;
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv,
  isProd,
  mongodbUri: sanitizeMongoUri(process.env.MONGODB_URI) || (isProd ? '' : 'mongodb://127.0.0.1:27017/hu_pcreg'),
  useInMemoryFallback:
    process.env.USE_IN_MEMORY_FALLBACK !== undefined
      ? process.env.USE_IN_MEMORY_FALLBACK !== 'false'
      : !isProd,
  autoSeed: process.env.AUTO_SEED !== 'false',
  jwtSecret: process.env.JWT_SECRET || 'hu-pcreg-dev-secret-change-in-production-2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  allowVercelPreviews: process.env.ALLOW_VERCEL_PREVIEWS === 'true',
  cookieSecure:
    process.env.COOKIE_SECURE !== undefined
      ? process.env.COOKIE_SECURE === 'true'
      : isProd,
};
