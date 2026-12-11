import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import mongoose from 'mongoose';
import { env } from './env.js';

let memoryServer = null;

/**
 * Connect to MongoDB using MONGODB_URI, or fall back to an in-memory MongoDB instance
 * when configured for local development or automated tests.
 */
export async function connectDatabase({ uri = env.mongodbUri, allowMemoryFallback = env.useInMemoryFallback, onMemoryConnected } = {}) {
  if (mongoose.connection.readyState === 1) {
    return { mode: memoryServer ? 'memory' : 'external', uri: mongoose.connection.host };
  }

  if (uri && uri !== 'memory') {
    if (!uri.startsWith('mongodb://') && !uri.startsWith('mongodb+srv://')) {
      throw new Error(
        `Invalid MONGODB_URI (starts with "${uri.slice(0, 12)}..."). Set MONGODB_URI in your host Environment Variables to a valid MongoDB Atlas URI starting with "mongodb+srv://" or "mongodb://".`
      );
    }
    try {
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: env.isProd ? 10000 : 2500,
      });
      return { mode: 'external', uri };
    } catch (error) {
      if (!allowMemoryFallback) {
        throw error;
      }
      console.warn(`Primary MongoDB unavailable (${error.message}). Starting in-memory MongoDB fallback...`);
    }
  } else if (!allowMemoryFallback) {
    throw new Error(
      'MONGODB_URI is not set. Add MONGODB_URI in Render Dashboard -> Environment (e.g. mongodb+srv://user:pass@cluster.mongodb.net/hu_pcreg).'
    );
  }

  const { MongoMemoryServer } = await import('mongodb-memory-server');
  const cachedBinary = path.join(os.homedir(), '.cache', 'mongodb-binaries', 'mongod-x64-win32-7.0.24.exe');
  const systemBinary = process.env.MONGOMS_SYSTEM_BINARY || (fs.existsSync(cachedBinary) ? cachedBinary : undefined);

  memoryServer = await MongoMemoryServer.create({
    binary: systemBinary
      ? { systemBinary }
      : { version: process.env.MONGOMS_VERSION || '7.0.24' },
    instance: {
      dbName: 'hu_pcreg',
    },
  });
  const memoryUri = memoryServer.getUri();
  await mongoose.connect(memoryUri);

  if (typeof onMemoryConnected === 'function') {
    await onMemoryConnected();
  }

  return { mode: 'memory', uri: memoryUri };
}

/**
 * Gracefully disconnect Mongoose and stop any in-memory MongoDB server.
 */
export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
