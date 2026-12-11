import mongoose from 'mongoose';

const registrationCounterSchema = new mongoose.Schema({
  _id: {
    type: String,
    required: true,
  },
  sequence: {
    type: Number,
    default: 0,
    min: 0,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

export const RegistrationCounter = mongoose.model('RegistrationCounter', registrationCounterSchema);
