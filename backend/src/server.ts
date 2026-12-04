import { buildApp } from './app.js';

async function main(): Promise<void> {
  const { app, env } = await buildApp({ logger: true });

  const closeGracefully = async () => {
    await app.close();
    process.exit(0);
  };
  process.on('SIGINT', closeGracefully);
  process.on('SIGTERM', closeGracefully);

  await app.listen({ port: env.PORT, host: '127.0.0.1' });
  app.log.info(
    `ProxyGap API listening on http://127.0.0.1:${env.PORT} (Gemini configured: ${Boolean(env.GEMINI_API_KEY)})`,
  );
}

main().catch((err) => {
  console.error('Failed to start ProxyGap API:', err instanceof Error ? err.message : String(err));
  process.exit(1);
});
