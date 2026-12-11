import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  actorName: {
    type: String,
    required: true,
  },
  actorUniversityId: {
    type: String,
    default: null,
  },
  action: {
    type: String,
    required: true,
    trim: true,
    index: true,
  },
  targetType: {
    type: String,
    enum: ['PCRegistration', 'User', 'System'],
    default: 'PCRegistration',
  },
  targetRecordId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
  },
  targetIdentifier: {
    type: String,
    default: null,
  },
  details: {
    type: String,
    required: true,
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: null,
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
});

export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
