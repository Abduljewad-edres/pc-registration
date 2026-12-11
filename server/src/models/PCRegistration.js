import mongoose from 'mongoose';

const historyEntrySchema = new mongoose.Schema(
  {
    action: { type: String, required: true },
    status: { type: String, required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    changedByName: { type: String, default: 'System' },
    summary: { type: String, required: true },
    changes: { type: mongoose.Schema.Types.Mixed, default: null },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const correctionRequestSchema = new mongoose.Schema(
  {
    requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    requestedByName: { type: String, required: true },
    message: { type: String, required: true, trim: true, maxlength: 500 },
    requestedFields: { type: mongoose.Schema.Types.Mixed, default: null },
    status: {
      type: String,
      enum: ['open', 'resolved', 'dismissed'],
      default: 'open',
    },
    adminNote: { type: String, default: null },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const pcRegistrationSchema = new mongoose.Schema(
  {
    registrationId: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
      trim: true,
      uppercase: true,
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    universityId: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      unique: true,
      maxlength: 50,
    },
    phoneNumber: {
      type: String,
      required: true,
      trim: true,
      maxlength: 30,
    },
    department: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
      index: true,
    },
    ownerPhoto: {
      type: String,
      default: null,
    },
    computerType: {
      type: String,
      enum: ['Laptop', 'Desktop'],
      required: true,
    },
    brand: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    model: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    serialNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 100,
    },
    registrationStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected', 'suspended', 'deactivated'],
      default: 'pending',
      index: true,
    },
    registeredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    registeredAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    approvedAt: {
      type: Date,
      default: null,
    },
    rejectionReason: {
      type: String,
      default: null,
      trim: true,
      maxlength: 500,
    },
    statusReason: {
      type: String,
      default: null,
      trim: true,
      maxlength: 500,
    },
    history: {
      type: [historyEntrySchema],
      default: [],
    },
    correctionRequests: {
      type: [correctionRequestSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

// Guarantee serial number uniqueness across active/in-flight registrations (BR-04 & Section 4.8)
pcRegistrationSchema.index(
  { serialNumber: 1 },
  {
    unique: true,
    partialFilterExpression: {
      registrationStatus: { $in: ['pending', 'approved', 'suspended'] },
    },
  }
);

export const PCRegistration = mongoose.model('PCRegistration', pcRegistrationSchema);
