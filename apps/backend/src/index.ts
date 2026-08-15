import 'dotenv/config';
import { validateEnv } from './lib/env.js';

// Validate before anything imports a client built from these vars, so a
// misconfiguration fails loudly at boot instead of at the first request.
try {
  validateEnv();
} catch (err) {
  console.error((err as Error).message);
  process.exit(1);
}

const { default: app } = await import('./app.js');
const { prisma } = await import('./lib/prisma.js');

const PORT = Number.parseInt(process.env.PORT ?? '4000', 10);

const server = app.listen(PORT, () => {
  console.log(`API listening on port ${PORT}`);
});

// Close the listener and drain the pool so in-flight requests finish and the
// process does not linger holding database connections.
let shuttingDown = false;
async function shutdown(signal: string): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`${signal} received, shutting down`);

  const forceExit = setTimeout(() => {
    console.error('Graceful shutdown timed out, forcing exit');
    process.exit(1);
  }, 10_000);
  forceExit.unref();

  server.close(async (err) => {
    if (err) console.error('Error closing server:', err);
    try {
      await prisma.$disconnect();
    } catch (disconnectErr) {
      console.error('Error disconnecting Prisma:', disconnectErr);
    }
    process.exit(err ? 1 : 0);
  });
}

process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled promise rejection:', reason);
});
