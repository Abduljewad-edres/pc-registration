import { RegistrationCounter } from '../models/RegistrationCounter.js';

/**
 * Generates a unique, sequential, permanent Registration ID on the backend.
 * Format: HU-PC-YYYY-000001
 */
export async function generateRegistrationId(date = new Date()) {
  const year = date.getUTCFullYear();
  const counterId = `HU-PC-${year}`;

  let counter;
  try {
    counter = await RegistrationCounter.findOneAndUpdate(
      { _id: counterId },
      { $inc: { sequence: 1 }, $set: { updatedAt: new Date() } },
      { returnDocument: 'after', upsert: true }
    );
  } catch (err) {
    // Handle first-upsert race condition cleanly by retrying once
    if (err.code === 11000) {
      counter = await RegistrationCounter.findOneAndUpdate(
        { _id: counterId },
        { $inc: { sequence: 1 }, $set: { updatedAt: new Date() } },
        { returnDocument: 'after', upsert: true }
      );
    } else {
      throw err;
    }
  }

  const paddedSeq = String(counter.sequence).padStart(6, '0');
  return `${counterId}-${paddedSeq}`;
}
