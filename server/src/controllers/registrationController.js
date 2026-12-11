import mongoose from 'mongoose';
import { PCRegistration } from '../models/PCRegistration.js';
import { recordAudit } from '../services/auditService.js';
import { generateRegistrationId } from '../services/registrationIdService.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { normalizeSerialNumber, normalizeUniversityId } from '../utils/constants.js';

export async function ensureSerialAvailable(serialNumber, { excludeId = null, allowHistorical = false } = {}) {
  const normalized = normalizeSerialNumber(serialNumber);

  const activeQuery = {
    serialNumber: normalized,
    registrationStatus: { $in: ['pending', 'approved', 'suspended'] },
  };
  if (excludeId) {
    activeQuery._id = { $ne: excludeId };
  }

  const activeMatch = await PCRegistration.findOne(activeQuery);
  if (activeMatch) {
    throw new AppError(
      `A computer with serial number "${normalized}" is already registered (${activeMatch.registrationId}).`,
      409
    );
  }

  if (!allowHistorical) {
    const historicalQuery = {
      serialNumber: normalized,
      registrationStatus: { $in: ['deactivated', 'rejected'] },
    };
    if (excludeId) {
      historicalQuery._id = { $ne: excludeId };
    }
    const historicalMatch = await PCRegistration.findOne(historicalQuery);
    if (historicalMatch && historicalMatch.registrationStatus === 'deactivated') {
      throw new AppError(
        `Serial number "${normalized}" belongs to a previously deactivated record (${historicalMatch.registrationId}). Please contact an administrator for review.`,
        409
      );
    }
  }

  return normalized;
}

export async function findRegistrationByParam(idOrRegId) {
  if (mongoose.Types.ObjectId.isValid(idOrRegId)) {
    const byId = await PCRegistration.findById(idOrRegId)
      .populate('ownerId', 'fullName universityId email phoneNumber department')
      .populate('registeredBy', 'fullName universityId role')
      .populate('approvedBy', 'fullName universityId role');
    if (byId) return byId;
  }

  return PCRegistration.findOne({ registrationId: String(idOrRegId).trim().toUpperCase() })
    .populate('ownerId', 'fullName universityId email phoneNumber department')
    .populate('registeredBy', 'fullName universityId role')
    .populate('approvedBy', 'fullName universityId role');
}

function isOwnerOfRecord(registration, user) {
  const ownerRef = registration.ownerId?._id || registration.ownerId;
  if (ownerRef && ownerRef.toString() === user._id.toString()) {
    return true;
  }
  return registration.universityId === user.universityId;
}

export const createSelfRegistration = asyncHandler(async (req, res) => {
  const payload = req.validatedBody;

  // Enforce one PC registration per owner account
  const existingUserPc = await PCRegistration.findOne({
    $or: [{ ownerId: req.user._id }, { universityId: req.user.universityId }],
  });
  if (existingUserPc) {
    throw new AppError(
      `One account can only register one personal computer. You already have a registration (${existingUserPc.registrationId}).`,
      409
    );
  }

  const normalizedSerial = await ensureSerialAvailable(payload.serialNumber);

  const registrationId = await generateRegistrationId();
  const registration = await PCRegistration.create({
    registrationId,
    ownerId: req.user._id,
    fullName: payload.fullName || req.user.fullName,
    universityId: req.user.universityId,
    phoneNumber: payload.phoneNumber || req.user.phoneNumber,
    department: payload.department || req.user.department,
    ownerPhoto: payload.ownerPhoto || null,
    computerType: payload.computerType,
    brand: payload.brand,
    model: payload.model,
    serialNumber: normalizedSerial,
    registrationStatus: 'pending',
    registeredBy: req.user._id,
    registeredAt: new Date(),
    history: [
      {
        action: 'SUBMITTED',
        status: 'pending',
        changedBy: req.user._id,
        changedByName: req.user.fullName,
        summary: 'Self-submitted registration pending administrator verification.',
      },
    ],
  });

  await recordAudit({
    user: req.user,
    action: 'CREATE_REGISTRATION',
    targetType: 'PCRegistration',
    targetRecordId: registration._id,
    targetIdentifier: registration.registrationId,
    details: `PC owner ${req.user.fullName} (${req.user.universityId}) submitted registration ${registration.registrationId} for ${registration.brand} ${registration.model} (${registration.serialNumber}).`,
  });

  res.status(201).json({
    success: true,
    message: 'Personal computer registration submitted and is pending verification.',
    registration,
  });
});

export const getMyRegistrations = asyncHandler(async (req, res) => {
  const { status, search } = req.query;

  const filter = {
    $or: [{ ownerId: req.user._id }, { universityId: req.user.universityId }],
  };

  if (status && status !== 'all') {
    filter.registrationStatus = status;
  }

  if (search && search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$and = [
      {
        $or: [
          { registrationId: regex },
          { serialNumber: regex },
          { brand: regex },
          { model: regex },
        ],
      },
    ];
  }

  const registrations = await PCRegistration.find(filter)
    .sort({ registeredAt: -1 })
    .populate('approvedBy', 'fullName universityId');

  res.json({
    success: true,
    registrations,
  });
});

export const getRegistrationById = asyncHandler(async (req, res) => {
  const registration = await findRegistrationByParam(req.params.id);
  if (!registration) {
    throw new AppError('No registered computer was found with this registration ID.', 404);
  }

  if (req.user.role !== 'admin' && !isOwnerOfRecord(registration, req.user)) {
    throw new AppError('Access denied. You can only view your own computer registration records.', 403);
  }

  res.json({
    success: true,
    registration,
  });
});

export const searchByRegistrationId = asyncHandler(async (req, res) => {
  const regId = String(req.params.registrationId || '').trim().toUpperCase();
  if (!regId) {
    throw new AppError('Please enter a registration ID to search.', 400);
  }

  const registration = await PCRegistration.findOne({ registrationId: regId })
    .populate('ownerId', 'fullName universityId email phoneNumber department')
    .populate('registeredBy', 'fullName universityId role')
    .populate('approvedBy', 'fullName universityId role');

  if (!registration) {
    throw new AppError('No registered computer was found with this registration ID.', 404);
  }

  if (req.user.role !== 'admin' && !isOwnerOfRecord(registration, req.user)) {
    throw new AppError('Access denied. You do not have permission to view another user’s registration record.', 403);
  }

  res.json({
    success: true,
    registration,
  });
});

export const updateRegistration = asyncHandler(async (req, res) => {
  const registration = await findRegistrationByParam(req.params.id);
  if (!registration) {
    throw new AppError('Registration record not found.', 404);
  }

  const isAdmin = req.user.role === 'admin';
  if (!isAdmin && !isOwnerOfRecord(registration, req.user)) {
    throw new AppError('Access denied. You cannot modify another user’s registration.', 403);
  }

  const updates = req.validatedBody;
  const changes = {};

  if (!isAdmin) {
    if (['rejected', 'suspended', 'deactivated'].includes(registration.registrationStatus)) {
      throw new AppError(
        `Records with status "${registration.registrationStatus}" cannot be edited by the owner. Submit a correction request or contact an administrator.`,
        403
      );
    }

    if (registration.registrationStatus === 'approved') {
      // Approved records: owner may only update permitted contact info (phoneNumber)
      const disallowedKeys = Object.keys(updates).filter((k) => k !== 'phoneNumber');
      if (disallowedKeys.length > 0) {
        throw new AppError(
          'Approved records only allow updating contact phone number. Please submit a correction request to modify official computer or identity details.',
          403
        );
      }
      if (updates.phoneNumber && updates.phoneNumber !== registration.phoneNumber) {
        changes.phoneNumber = { from: registration.phoneNumber, to: updates.phoneNumber };
        registration.phoneNumber = updates.phoneNumber;
      }
    } else {
      // Pending verification: owner can revise submitted fields except universityId / registrationId
      const allowedPending = ['phoneNumber', 'department', 'ownerPhoto', 'computerType', 'brand', 'model', 'serialNumber'];
      for (const field of allowedPending) {
        if (updates[field] !== undefined) {
          if (field === 'serialNumber') {
            const normalized = await ensureSerialAvailable(updates.serialNumber, { excludeId: registration._id });
            if (normalized !== registration.serialNumber) {
              changes.serialNumber = { from: registration.serialNumber, to: normalized };
              registration.serialNumber = normalized;
            }
          } else if (updates[field] !== registration[field]) {
            changes[field] = { from: registration[field], to: updates[field] };
            registration[field] = updates[field];
          }
        }
      }
    }
  } else {
    // Administrator full record update (never mutates registrationId)
    const adminEditable = [
      'fullName',
      'universityId',
      'phoneNumber',
      'department',
      'ownerPhoto',
      'computerType',
      'brand',
      'model',
      'serialNumber',
    ];
    for (const field of adminEditable) {
      if (updates[field] !== undefined) {
        let nextVal = updates[field];
        if (field === 'universityId') {
          nextVal = normalizeUniversityId(nextVal);
          const univConflict = await PCRegistration.findOne({
            universityId: nextVal,
            _id: { $ne: registration._id },
          });
          if (univConflict) {
            throw new AppError(
              `University ID "${nextVal}" is already assigned to another registered computer (${univConflict.registrationId}).`,
              409
            );
          }
        }
        if (field === 'serialNumber') {
          nextVal = await ensureSerialAvailable(nextVal, {
            excludeId: registration._id,
            allowHistorical: true,
          });
        }
        if (nextVal !== registration[field]) {
          changes[field] = { from: registration[field], to: nextVal };
          registration[field] = nextVal;
        }
      }
    }
  }

  if (Object.keys(changes).length === 0) {
    return res.json({
      success: true,
      message: 'No changes detected.',
      registration,
    });
  }

  registration.history.push({
    action: 'UPDATED',
    status: registration.registrationStatus,
    changedBy: req.user._id,
    changedByName: req.user.fullName,
    summary: `Updated fields: ${Object.keys(changes).join(', ')}`,
    changes,
  });

  await registration.save();

  await recordAudit({
    user: req.user,
    action: 'UPDATE_REGISTRATION',
    targetType: 'PCRegistration',
    targetRecordId: registration._id,
    targetIdentifier: registration.registrationId,
    details: `${req.user.fullName} updated registration ${registration.registrationId} (${Object.keys(changes).join(', ')}).`,
    metadata: changes,
  });

  res.json({
    success: true,
    message: 'Registration record updated successfully.',
    registration,
  });
});

export const submitCorrectionRequest = asyncHandler(async (req, res) => {
  const registration = await findRegistrationByParam(req.params.id);
  if (!registration) {
    throw new AppError('Registration record not found.', 404);
  }

  if (req.user.role !== 'admin' && !isOwnerOfRecord(registration, req.user)) {
    throw new AppError('Access denied. You can only submit correction requests for your own computers.', 403);
  }

  const { message, requestedFields } = req.validatedBody;
  registration.correctionRequests.push({
    requestedBy: req.user._id,
    requestedByName: req.user.fullName,
    message,
    requestedFields: requestedFields || null,
    status: 'open',
  });

  registration.history.push({
    action: 'CORRECTION_REQUESTED',
    status: registration.registrationStatus,
    changedBy: req.user._id,
    changedByName: req.user.fullName,
    summary: `Correction requested: ${message}`,
  });

  await registration.save();

  res.status(201).json({
    success: true,
    message: 'Correction request submitted to administrators.',
    registration,
  });
});
