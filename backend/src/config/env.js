const requiredEnvKeys = ['DATABASE_URL', 'JWT_SECRET', 'JWT_REFRESH_SECRET'];

const parseOrigins = (originsValue) => {
  if (!originsValue) {
    return ['http://localhost:5173', 'http://localhost:5174'];
  }

  return originsValue
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
};

const parseDatabaseUrl = (value) => {
  const url = value.trim();
  const problem = (hint) => new Error(`DATABASE_URL is not right. ${hint}`);
  if (/:\[[^\]]*\]@/.test(url)) {
    throw problem('Put your database password in place of [YOUR-PASSWORD], without the [ ]');
  }
  let parsed;
  try { parsed = new URL(url); } catch { /* reported below */ }
  if (!/^postgres(ql)?:$/.test(parsed?.protocol) || !parsed.hostname || parsed.hash) {
    throw problem(
      'It must look like postgresql://USER:PASSWORD@HOST:5432/postgres, with a password of letters and numbers only'
    );
  }
  return url;
};

// Optional: without it, uploaded photos are saved in backend/uploads
const parseCloudinaryUrl = (value) => {
  // Cloudinary's template has <> around the key and secret, and they are easy to leave in
  const url = (value || '').replace(/[<>\s]/g, '');
  if (!url) return null;
  const match = url.match(/^cloudinary:\/\/([^:@/]+):([^:@/]+)@([\w-]+)$/);
  if (!match) {
    throw new Error('CLOUDINARY_URL must look like cloudinary://API_KEY:API_SECRET@CLOUD_NAME');
  }
  const [, apiKey, apiSecret, cloudName] = match;
  return { cloudName, apiKey, apiSecret };
};

const loadEnv = () => {
  const missing = requiredEnvKeys.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  return {
    nodeEnv: process.env.NODE_ENV || 'development',
    port: Number(process.env.PORT || 5000),
    databaseUrl: parseDatabaseUrl(process.env.DATABASE_URL),
    jwtSecret: process.env.JWT_SECRET,
    jwtExpire: process.env.JWT_EXPIRE || '15m',
    jwtRefreshSecret: process.env.JWT_REFRESH_SECRET,
    jwtRefreshExpire: process.env.JWT_REFRESH_EXPIRE || '7d',
    corsOrigins: parseOrigins(process.env.CORS_ORIGINS),
    requestLimit: process.env.REQUEST_BODY_LIMIT || '100kb',
    rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000),
    rateLimitMax: Number(process.env.RATE_LIMIT_MAX || 1000),
    accessTokenCookieName: process.env.ACCESS_TOKEN_COOKIE_NAME || 'aamadmii_access',
    refreshTokenCookieName: process.env.REFRESH_TOKEN_COOKIE_NAME || 'aamadmii_refresh',
    cloudinary: parseCloudinaryUrl(process.env.CLOUDINARY_URL),
    adminSecret: process.env.ADMIN_REGISTRATION_SECRET,
    isProd: (process.env.NODE_ENV || 'development') === 'production',
  };
};

module.exports = loadEnv;
