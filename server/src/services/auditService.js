import { AuditLog } from '../models/AuditLog.js';

export async function recordAudit({
  user,
  action,
  targetType = 'PCRegistration',
  targetRecordId,
  targetIdentifier = null,
  details,
  metadata = null,
}) {
  if (!user || !targetRecordId) return null;

  return AuditLog.create({
    userId: user._id,
    actorName: user.fullName,
    actorUniversityId: user.universityId,
    action,
    targetType,
    targetRecordId,
    targetIdentifier,
    details,
    metadata,
  });
}
