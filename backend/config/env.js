const isProduction = process.env.NODE_ENV === 'production';
const devJwtSecret = 'pot-dev-jwt-secret-change-me';

const jwtSecret = process.env.JWT_SECRET || (isProduction ? '' : devJwtSecret);

if (!jwtSecret) {
  throw new Error('JWT_SECRET is required when NODE_ENV=production');
}

if (!process.env.JWT_SECRET && !isProduction) {
  console.warn('[config] JWT_SECRET is not set — using the development fallback');
}

export const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction,
  port: Number(process.env.PORT || 5000),
  databaseUrl: process.env.DATABASE_URL || '',
  jwtSecret,
  bcryptRounds: 10,
  seedDemoUsers: process.env.SEED_DEMO_USERS === 'true',
};
