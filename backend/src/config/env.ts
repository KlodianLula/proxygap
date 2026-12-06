import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

if (process.env.VITEST !== 'true') {
  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  const rootEnvPath = path.resolve(currentDir, '../../../.env');
  const cwdEnvPath = path.resolve(process.cwd(), '.env');

  for (const envPath of [rootEnvPath, cwdEnvPath]) {
    if (fs.existsSync(envPath)) {
      dotenv.config({ path: envPath, quiet: true } as Parameters<typeof dotenv.config>[0]);
    }
  }
}

const EnvSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_PATH: z.string().min(1).default('./data/proxygap.db'),
  GEMINI_API_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z.string().min(1).default('gemini-3.8-flash'),
});

export type AppEnv = z.infer<typeof EnvSchema>;

export function loadEnv(overrides: Partial<NodeJS.ProcessEnv> = {}): AppEnv {
  return EnvSchema.parse({
    ...process.env,
    ...overrides,
  });
}

/**
 * Redacts potential API keys or bearer tokens before logging or returning diagnostics.
 */
export function sanitizeErrorMessage(err: unknown, apiKey?: string): string {
  const raw = err instanceof Error ? err.message : String(err);
  let cleaned = raw.replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED_KEY]');
  if (apiKey && apiKey.length >= 8) {
    cleaned = cleaned.split(apiKey).join('[REDACTED_KEY]');
  }
  return cleaned.slice(0, 240);
}
