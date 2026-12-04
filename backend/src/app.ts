import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from '@fastify/cors';
import fastifyStatic from '@fastify/static';
import Fastify, { type FastifyInstance } from 'fastify';
import {
  serializerCompiler,
  validatorCompiler,
  ZodTypeProvider,
} from 'fastify-type-provider-zod';
import { ZodError } from 'zod';
import { GeminiLlmProvider, type LlmProvider } from './ai/gemini-client.js';
import { MentorService } from './ai/mentor-service.js';
import { loadEnv, sanitizeErrorMessage, type AppEnv } from './config/env.js';
import { createDatabase, type DatabaseContext } from './db/client.js';
import { seedDatabase } from './db/seed.js';
import { registerCoreRoutes } from './routes/core.js';
import { registerExtensionRoutes } from './routes/extensions.js';
import { registerMentorRoutes } from './routes/mentor.js';

export interface BuildAppOptions {
  env?: AppEnv;
  databasePath?: string;
  llmProvider?: LlmProvider;
  logger?: boolean;
}

export interface AppContext {
  app: FastifyInstance;
  dbCtx: DatabaseContext;
  env: AppEnv;
}

export async function buildApp(options: BuildAppOptions = {}): Promise<AppContext> {
  const env = options.env ?? loadEnv();
  const dbPath = options.databasePath ?? env.DATABASE_PATH;
  const dbCtx = createDatabase(dbPath);
  seedDatabase(dbCtx.db);

  const llmProvider =
    options.llmProvider ??
    new GeminiLlmProvider({
      apiKey: env.GEMINI_API_KEY,
      model: env.GEMINI_MODEL,
    });

  const mentorService = new MentorService(dbCtx.db, llmProvider);

  const app = Fastify({
    logger: options.logger ?? false,
  }).withTypeProvider<ZodTypeProvider>();

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  await app.register(cors, {
    origin: env.NODE_ENV === 'development' ? ['http://localhost:5173', 'http://127.0.0.1:5173'] : true,
  });

  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof ZodError) {
      return reply.code(400).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Request validation failed',
          details: error.flatten(),
        },
      });
    }
    const status = (error as { statusCode?: number }).statusCode ?? 500;
    return reply.code(status).send({
      error: {
        code: status >= 500 ? 'INTERNAL_ERROR' : 'BAD_REQUEST',
        message: sanitizeErrorMessage(error, env.GEMINI_API_KEY),
      },
    });
  });

  registerCoreRoutes(app, { db: dbCtx.db, env });
  registerMentorRoutes(app, { db: dbCtx.db, mentorService });
  registerExtensionRoutes(app, { db: dbCtx.db, mentorService });

  // Serve built frontend SPA when available (production local start)
  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  const frontendDist = path.resolve(currentDir, '../../frontend/dist');
  if (fs.existsSync(frontendDist)) {
    await app.register(fastifyStatic, {
      root: frontendDist,
      prefix: '/',
    });
    app.setNotFoundHandler((request, reply) => {
      if (request.url.startsWith('/api/')) {
        return reply.code(404).send({ error: { code: 'NOT_FOUND', message: 'Route not found' } });
      }
      return reply.sendFile('index.html');
    });
  }

  app.addHook('onClose', async () => {
    dbCtx.sqlite.close();
  });

  return { app, dbCtx, env };
}
