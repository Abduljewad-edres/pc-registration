import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { ensureDefaultAdmin, seedIfEmpty } from './seed/seedData.js';

async function startServer() {
  const dbInfo = await connectDatabase({
    onMemoryConnected: async () => {
      if (env.nodeEnv !== 'test') {
        await seedIfEmpty();
      }
    },
  });

  if (dbInfo.mode === 'external' && env.nodeEnv === 'development') {
    await seedIfEmpty();
  } else if (env.nodeEnv !== 'test') {
    await ensureDefaultAdmin();
  }

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`HU-PCReg API listening on http://localhost:${env.port} (MongoDB: ${dbInfo.mode})`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start HU-PCReg server:', err);
  process.exit(1);
});
