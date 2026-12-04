'use strict';

const dotenv = require('dotenv');
const { z } = require('zod');

dotenv.config({ quiet: true });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  CORS_ORIGIN: z.string().trim().min(1).default('http://localhost:5173'),
  LOG_LEVEL: z.enum(['dev', 'combined', 'common', 'short', 'tiny', 'silent']).default('dev'),
});

/**
 * Validates process environment variables against the server schema.
 * @param {NodeJS.ProcessEnv} rawEnv
 * @returns {Readonly<z.infer<typeof envSchema>>}
 */
function loadEnv(rawEnv = process.env) {
  const parsed = envSchema.safeParse(rawEnv);

  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${issues}`);
  }

  return Object.freeze(parsed.data);
}

const env = loadEnv();

module.exports = {
  env,
  loadEnv,
};
