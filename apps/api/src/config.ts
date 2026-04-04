import 'dotenv/config';
import { cleanEnv, str, num } from 'envalid';

const env = cleanEnv(process.env, {
  DATABASE_URL: str(),
  AUTH_SECRET: str(),
  AUTH_URL: str(),
  FRONTEND_URL: str(),
  NODE_ENV: str({ default: 'development' }),
  LOG_LEVEL: str({ default: 'info' }),
  RATE_LIMIT_WINDOW_MS: num({ default: 900000 }),
  RATE_LIMIT_MAX_REQUESTS: num({ default: 100 }),
  AUTH_RATE_LIMIT_WINDOW_MS: num({ default: 900000 }),
  AUTH_RATE_LIMIT_MAX_REQUESTS: num({ default: 10 }),
  SESSION_MAX_AGE_SECONDS: num({ default: 30 * 24 * 60 * 60 }),
  JINA_API_KEY: str({ default: '' }),
  ANTHROPIC_API_KEY: str({ default: '' }),
  AI_PROVIDER: str({ default: 'anthropic' }),
  AI_MODEL: str({ default: 'claude-sonnet-4-20250514' }),
  GITHUB_TOKEN: str({ default: '' }),
  PORT: num({ default: 5000 }),
  REDIS_URL: str({ default: 'redis://localhost:6379' }),
  GREEN_API_INSTANCE_ID: str({ default: '' }),
  GREEN_API_TOKEN: str({ default: '' }),
  GREEN_API_ADMIN_CHAT_ID: str({ default: '' }),
  ADMIN_EMAIL: str({ default: '' }),
  BETA_ALLOWED_EMAILS: str({ default: '' }),
});

export const config = {
  db: {
    url: env.DATABASE_URL,
  },
  auth: {
    secret: env.AUTH_SECRET,
    url: env.AUTH_URL,
    sessionMaxAgeSeconds: env.SESSION_MAX_AGE_SECONDS,
  },
  server: {
    port: env.PORT,
    frontendUrl: env.FRONTEND_URL,
    internalUrl: env.AUTH_URL,
    isProduction: env.NODE_ENV === 'production',
  },
  logger: {
    level: env.LOG_LEVEL,
  },
  rateLimit: {
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    maxRequests: env.RATE_LIMIT_MAX_REQUESTS,
  },
  authRateLimit: {
    windowMs: env.AUTH_RATE_LIMIT_WINDOW_MS,
    maxRequests: env.AUTH_RATE_LIMIT_MAX_REQUESTS,
  },
  jina: {
    apiKey: env.JINA_API_KEY,
  },
  anthropic: {
    apiKey: env.ANTHROPIC_API_KEY,
  },
  ai: {
    provider: env.AI_PROVIDER,
    model: env.AI_MODEL,
  },
  github: {
    token: env.GITHUB_TOKEN,
  },
  redis: {
    url: env.REDIS_URL,
  },
  greenApi: {
    instanceId: env.GREEN_API_INSTANCE_ID,
    token: env.GREEN_API_TOKEN,
    adminChatId: env.GREEN_API_ADMIN_CHAT_ID,
  },
  admin: {
    email: env.ADMIN_EMAIL,
  },
  beta: {
    allowedEmails: env.BETA_ALLOWED_EMAILS
      ? env.BETA_ALLOWED_EMAILS.split(',').map((e) => e.trim().toLowerCase()).filter(Boolean)
      : [],
  },
};
