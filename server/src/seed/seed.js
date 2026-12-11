import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { seedIfEmpty } from './seedData.js';

async function runSeed() {
  try {
    const dbInfo = await connectDatabase();
    console.log(`Connected to MongoDB (${dbInfo.mode}).`);
    const result = await seedIfEmpty();
    console.log(result.seeded ? 'Sample data seeded successfully.' : result.reason);
  } catch (err) {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
}

runSeed();
