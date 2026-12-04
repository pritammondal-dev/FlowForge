'use strict';

const dotenv = require('dotenv');
const { z } = require('zod');

dotenv.config({ quiet: true });

const mongoUriSchema = z
  .string()
  .trim()
  .refine(
    (val) => val.startsWith('mongodb://') || val.startsWith('mongodb+srv://'),
    'MONGODB_URI must start with mongodb:// or mongodb+srv://'
  );

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(5000),
    CORS_ORIGIN: z.string().trim().min(1).default('http://localhost:5173'),
    LOG_LEVEL: z.enum(['dev', 'combined', 'common', 'short', 'tiny', 'silent']).default('dev'),
    MONGODB_URI: mongoUriSchema.optional(),
    MONGODB_MAX_POOL_SIZE: z.coerce.number().int().min(1).max(100).default(10),
    MONGODB_SERVER_SELECTION_TIMEOUT_MS: z.coerce.number().int().min(500).max(60000).default(5000),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === 'production' && !data.MONGODB_URI) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['MONGODB_URI'],
        message: 'MONGODB_URI is required in production',
      });
    }
  });

/**
 * Validates process environment variables against the server schema.
 * @param {NodeJS.ProcessEnv} rawEnv
 * @returns {Readonly<z.infer<typeof envSchema> & { MONGODB_URI: string }>}
 */
function loadEnv(rawEnv = process.env) {
  const parsed = envSchema.safeParse(rawEnv);

  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${issues}`);
  }

  const data = {
    ...parsed.data,
    MONGODB_URI: parsed.data.MONGODB_URI || 'mongodb://127.0.0.1:27017/flowforge',
  };

  return Object.freeze(data);
}

const env = loadEnv();

module.exports = {
  env,
  loadEnv,
};
