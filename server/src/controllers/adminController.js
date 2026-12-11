import { AuditLog } from '../models/AuditLog.js';
import { PCRegistration } from '../models/PCRegistration.js';
import { User } from '../models/User.js';
import { recordAudit } from '../services/auditService.js';
import { generateRegistrationId } from '../services/registrationIdService.js';
import { generateCsvBuffer, generateExcelBuffer, generateReportData } from '../services/reportService.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { normalizeUniversityId } from '../utils/constants.js';
import { ensureSerialAvailable, findRegistrationByParam } from './registrationController.js';

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildAdminRegistrationFilter(query = {}) {
  const filter = {};
  const { status, department, brand, computerType, dateFrom, dateTo, search } = query;

  if (status && status !== 'all') {
    filter.registrationStatus = status;
  }
  if (department && department !== 'all') {
    filter.department = department;
  }
  if (brand && brand !== 'all') {
    filter.brand = new RegExp(`^${escapeRegex(brand)}$`, 'i');
  }
  if (computerType && computerType !== 'all') {
    filter.computerType = computerType;
  }
  if (dateFrom || dateTo) {
    filter.registeredAt = {};
    if (dateFrom) {
      filter.registeredAt.$gte = new Date(dateFrom);
    }
    if (dateTo) {
      const end = new Date(dateTo);
      end.setHours(23, 59, 59, 999);
      filter.registeredAt.$lte = end;
    }
  }
  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [
      { registrationId: regex },
      { universityId: regex },
      { fullName: regex },
      { serialNumber: regex },
      { department: regex },
      { model: regex },
      { brand: regex },
    ];
  }

  return filter;
}

export const getDashboardStats = asyncHandler(async (req, res) => {
  const [statusCountsRaw, totalOwners, recentRegistrations, departmentStats, openCorrectionsAgg] =
    await Promise.all([
      PCRegistration.aggregate([
        { $group: { _id: '$registrationStatus', count: { $sum: 1 } } },
      ]),
      User.countDocuments({ role: 'owner' }),
      PCRegistration.find()
        .sort({ registeredAt: -1 })
        .limit(8)
        .populate('registeredBy', 'fullName role')
        .lean(),
      PCRegistration.aggregate([
        {
          $group: {
            _id: '$department',
            total: { $sum: 1 },
            approved: {
              $sum: { $cond: [{ $eq: ['$registrationStatus', 'approved'] }, 1, 0] },
            },
            pending: {
              $sum: { $cond: [{ $eq: ['$registrationStatus', 'pending'] }, 1, 0] },
            },
          },
        },
        { $sort: { total: -1, _id: 1 } },
      ]),
      PCRegistration.aggregate([
        { $unwind: '$correctionRequests' },
        { $match: { 'correctionRequests.status': 'open' } },
        { $count: 'count' },
      ]),
    ]);

  const counts = {
    pending: 0,
    approved: 0,
    rejected: 0,
    suspended: 0,
    deactivated: 0,
  };
  let totalComputers = 0;
  for (const row of statusCountsRaw) {
    totalComputers += row.count;
    if (row._id in counts) {
      counts[row._id] = row.count;
    }
  }

  res.json({
    success: true,
    stats: {
      totalComputers,
      approvedCount: counts.approved,
      pendingCount: counts.pending,
      rejectedCount: counts.rejected,
      suspendedCount: counts.suspended,
      deactivatedCount: counts.deactivated,
      suspendedOrDeactivatedCount: counts.suspended + counts.deactivated,
      totalOwners,
      openCorrectionRequestsCount: openCorrectionsAgg[0]?.count || 0,
    },
    departmentStats: departmentStats.map((d) => ({
      department: d._id,
      total: d.total,
      approved: d.approved,
      pending: d.pending,
    })),
    recentRegistrations,
  });
});

export const getAllRegistrations = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
  const skip = (page - 1) * limit;

  const filter = buildAdminRegistrationFilter(req.query);

  const [registrations, total] = await Promise.all([
    PCRegistration.find(filter)
      .sort({ registeredAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('ownerId', 'fullName universityId email')
      .populate('registeredBy', 'fullName universityId role')
      .populate('approvedBy', 'fullName universityId'),
    PCRegistration.countDocuments(filter),
  ]);

  res.json({
    success: true,
    registrations,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

export const getPendingRegistrations = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 15));
  const skip = (page - 1) * limit;

  const filter = buildAdminRegistrationFilter({ ...req.query, status: 'pending' });

  const [registrations, total] = await Promise.all([
    PCRegistration.find(filter)
      .sort({ registeredAt: 1 })
      .skip(skip)
      .limit(limit)
      .populate('ownerId', 'fullName universityId email'),
    PCRegistration.countDocuments(filter),
  ]);

  res.json({
    success: true,
    registrations,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

export const adminCreateRegistration = asyncHandler(async (req, res) => {
  const payload = req.validatedBody;
  const normalizedUnivId = normalizeUniversityId(payload.universityId);

  const existingByUnivId = await PCRegistration.findOne({ universityId: normalizedUnivId });
  if (existingByUnivId) {
    throw new AppError(
      `A personal computer (${existingByUnivId.registrationId}) is already registered under University ID "${normalizedUnivId}". Only one PC registration is allowed per University ID.`,
      409
    );
  }

  const normalizedSerial = await ensureSerialAvailable(payload.serialNumber, {
    allowHistorical: true,
  });

  const existingOwner = await User.findOne({ universityId: normalizedUnivId });
  const approveNow = payload.approveImmediately !== false;
  const now = new Date();
  const registrationId = await generateRegistrationId(now);

  const registration = await PCRegistration.create({
    registrationId,
    ownerId: existingOwner ? existingOwner._id : null,
    fullName: payload.fullName,
    universityId: normalizedUnivId,
    phoneNumber: payload.phoneNumber,
    department: payload.department,
    ownerPhoto: payload.ownerPhoto || null,
    computerType: payload.computerType,
    brand: payload.brand,
    model: payload.model,
    serialNumber: normalizedSerial,
    registrationStatus: approveNow ? 'approved' : 'pending',
    registeredBy: req.user._id,
    approvedBy: approveNow ? req.user._id : null,
    registeredAt: now,
    approvedAt: approveNow ? now : null,
    history: [
      {
        action: 'ADMIN_REGISTERED',
        status: approveNow ? 'approved' : 'pending',
        changedBy: req.user._id,
        changedByName: req.user.fullName,
        summary: approveNow
          ? 'Registered on behalf of owner and immediately approved by administrator.'
          : 'Registered on behalf of owner as pending verification.',
        changedAt: now,
      },
    ],
  });

  await recordAudit({
    user: req.user,
    action: 'ADMIN_CREATE_REGISTRATION',
    targetType: 'PCRegistration',
    targetRecordId: registration._id,
    targetIdentifier: registration.registrationId,
    details: `Administrator ${req.user.fullName} registered PC ${registration.registrationId} (${registration.brand} ${registration.model}, S/N: ${registration.serialNumber}) for ${registration.fullName} (${registration.universityId}).`,
    metadata: { approveImmediately: approveNow },
  });

  res.status(201).json({
    success: true,
    message: approveNow
      ? 'PC registered and approved successfully.'
      : 'PC registered and placed in pending verification.',
    registration,
  });
});

export const approveRegistration = asyncHandler(async (req, res) => {
  const registration = await findRegistrationByParam(req.params.id);
  if (!registration) {
    throw new AppError('Registration record not found.', 404);
  }

  if (registration.registrationStatus === 'approved') {
    throw new AppError('This registration is already approved.', 400);
  }

  if (registration.registrationStatus === 'deactivated') {
    throw new AppError('Deactivated registrations cannot be approved directly. Reactivate the record first.', 400);
  }

  const now = new Date();
  registration.registrationStatus = 'approved';
  registration.approvedBy = req.user._id;
  registration.approvedAt = now;
  registration.rejectionReason = null;
  registration.statusReason = null;
  registration.history.push({
    action: 'APPROVED',
    status: 'approved',
    changedBy: req.user._id,
    changedByName: req.user.fullName,
    summary: 'Registration verified and approved by administrator.',
    changedAt: now,
  });

  await registration.save();

  await recordAudit({
    user: req.user,
    action: 'APPROVE_REGISTRATION',
    targetType: 'PCRegistration',
    targetRecordId: registration._id,
    targetIdentifier: registration.registrationId,
    details: `Approved registration ${registration.registrationId} for ${registration.fullName} (${registration.universityId}).`,
  });

  res.json({
    success: true,
    message: `Registration ${registration.registrationId} approved.`,
    registration,
  });
});

export const rejectRegistration = asyncHandler(async (req, res) => {
  const registration = await findRegistrationByParam(req.params.id);
  if (!registration) {
    throw new AppError('Registration record not found.', 404);
  }

  if (registration.registrationStatus === 'deactivated') {
    throw new AppError('Deactivated records cannot be rejected.', 400);
  }

  const { reason } = req.validatedBody;
  const now = new Date();

  registration.registrationStatus = 'rejected';
  registration.rejectionReason = reason;
  registration.statusReason = reason;
  registration.approvedBy = null;
  registration.approvedAt = null;
  registration.history.push({
    action: 'REJECTED',
    status: 'rejected',
    changedBy: req.user._id,
    changedByName: req.user.fullName,
    summary: `Registration rejected: ${reason}`,
    changedAt: now,
  });

  await registration.save();

  await recordAudit({
    user: req.user,
    action: 'REJECT_REGISTRATION',
    targetType: 'PCRegistration',
    targetRecordId: registration._id,
    targetIdentifier: registration.registrationId,
    details: `Rejected registration ${registration.registrationId}. Reason: ${reason}`,
    metadata: { reason },
  });

  res.json({
    success: true,
    message: `Registration ${registration.registrationId} rejected.`,
    registration,
  });
});

export const updateRegistrationStatus = asyncHandler(async (req, res) => {
  const registration = await findRegistrationByParam(req.params.id);
  if (!registration) {
    throw new AppError('Registration record not found.', 404);
  }

  const { status, reason } = req.validatedBody;
  const previousStatus = registration.registrationStatus;

  if (previousStatus === status) {
    throw new AppError(`Registration is already "${status}".`, 400);
  }

  // If reactivating from deactivated to active status, ensure serial number isn't claimed by another active record
  if (previousStatus === 'deactivated' && ['pending', 'approved', 'suspended'].includes(status)) {
    await ensureSerialAvailable(registration.serialNumber, {
      excludeId: registration._id,
      allowHistorical: true,
    });
  }

  const now = new Date();
  registration.registrationStatus = status;
  registration.statusReason = reason || null;

  if (status === 'approved') {
    registration.approvedBy = req.user._id;
    registration.approvedAt = registration.approvedAt || now;
    registration.rejectionReason = null;
  }

  registration.history.push({
    action: 'STATUS_CHANGED',
    status,
    changedBy: req.user._id,
    changedByName: req.user.fullName,
    summary: `Status changed from ${previousStatus} to ${status}${reason ? ` (${reason})` : ''}.`,
    changedAt: now,
  });

  await registration.save();

  const auditAction =
    status === 'deactivated' ? 'DEACTIVATE_REGISTRATION' : 'CHANGE_REGISTRATION_STATUS';

  await recordAudit({
    user: req.user,
    action: auditAction,
    targetType: 'PCRegistration',
    targetRecordId: registration._id,
    targetIdentifier: registration.registrationId,
    details: `Changed ${registration.registrationId} status from ${previousStatus} to ${status}.${reason ? ` Reason: ${reason}` : ''}`,
    metadata: { from: previousStatus, to: status, reason: reason || null },
  });

  res.json({
    success: true,
    message: `Registration ${registration.registrationId} status updated to ${status}.`,
    registration,
  });
});

export const resolveCorrectionRequest = asyncHandler(async (req, res) => {
  const registration = await findRegistrationByParam(req.params.id);
  if (!registration) {
    throw new AppError('Registration record not found.', 404);
  }

  const correction = registration.correctionRequests.id(req.params.correctionId);
  if (!correction) {
    throw new AppError('Correction request not found.', 404);
  }

  const { status, adminNote } = req.validatedBody;
  correction.status = status;
  correction.adminNote = adminNote || null;
  correction.resolvedBy = req.user._id;
  correction.resolvedAt = new Date();

  registration.history.push({
    action: 'CORRECTION_' + status.toUpperCase(),
    status: registration.registrationStatus,
    changedBy: req.user._id,
    changedByName: req.user.fullName,
    summary: `Correction request marked ${status}${adminNote ? `: ${adminNote}` : ''}.`,
  });

  await registration.save();

  await recordAudit({
    user: req.user,
    action: 'RESOLVE_CORRECTION_REQUEST',
    targetType: 'PCRegistration',
    targetRecordId: registration._id,
    targetIdentifier: registration.registrationId,
    details: `Marked correction request on ${registration.registrationId} as ${status}.`,
  });

  res.json({
    success: true,
    message: `Correction request marked as ${status}.`,
    registration,
  });
});

export const getUsers = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 15));
  const skip = (page - 1) * limit;
  const { search, role, accountStatus } = req.query;

  const filter = {};
  if (role && role !== 'all') filter.role = role;
  if (accountStatus && accountStatus !== 'all') filter.accountStatus = accountStatus;
  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [
      { fullName: regex },
      { universityId: regex },
      { email: regex },
      { department: regex },
    ];
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);

  const userIds = users.map((u) => u._id);
  const pcCounts = await PCRegistration.aggregate([
    { $match: { ownerId: { $in: userIds } } },
    { $group: { _id: '$ownerId', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(pcCounts.map((c) => [c._id.toString(), c.count]));

  const enrichedUsers = users.map((u) => ({
    ...u,
    pcCount: countMap.get(u._id.toString()) || 0,
  }));

  res.json({
    success: true,
    users: enrichedUsers,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});

export const lookupUserByUniversityId = asyncHandler(async (req, res) => {
  const univId = normalizeUniversityId(req.params.universityId);
  const [user, existingRegistration] = await Promise.all([
    User.findOne({ universityId: univId }).lean(),
    PCRegistration.findOne({ universityId: univId })
      .select('_id registrationId fullName brand model computerType registrationStatus serialNumber')
      .lean(),
  ]);

  return res.json({
    success: true,
    found: Boolean(user),
    user: user || null,
    hasExistingPc: Boolean(existingRegistration),
    existingRegistration: existingRegistration || null,
  });
});

export const updateUserStatus = asyncHandler(async (req, res) => {
  const { accountStatus } = req.validatedBody;
  const targetUser = await User.findById(req.params.id);

  if (!targetUser) {
    throw new AppError('User account not found.', 404);
  }

  if (targetUser._id.toString() === req.user._id.toString()) {
    throw new AppError('You cannot suspend or deactivate your own administrator account.', 400);
  }

  const previousStatus = targetUser.accountStatus;
  targetUser.accountStatus = accountStatus;
  await targetUser.save();

  await recordAudit({
    user: req.user,
    action: 'UPDATE_USER_STATUS',
    targetType: 'User',
    targetRecordId: targetUser._id,
    targetIdentifier: targetUser.universityId,
    details: `Changed account status for ${targetUser.fullName} (${targetUser.universityId}) from ${previousStatus} to ${accountStatus}.`,
    metadata: { from: previousStatus, to: accountStatus },
  });

  res.json({
    success: true,
    message: `User account ${accountStatus === 'active' ? 'activated' : 'suspended'}.`,
    user: targetUser.toSafeObject(),
  });
});

export const getReports = asyncHandler(async (req, res) => {
  const reportData = await generateReportData(req.query);
  res.json({
    success: true,
    ...reportData,
  });
});

export const exportReports = asyncHandler(async (req, res) => {
  const format = String(req.query.format || 'csv').toLowerCase();
  const reportData = await generateReportData(req.query);
  const dateStamp = new Date().toISOString().slice(0, 10);

  if (format === 'xlsx' || format === 'excel') {
    const buffer = await generateExcelBuffer(reportData);
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="hu-pcreg-report-${dateStamp}.xlsx"`
    );
    return res.send(buffer);
  }

  const csvBuffer = generateCsvBuffer(reportData.records);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="hu-pcreg-report-${dateStamp}.csv"`
  );
  return res.send(csvBuffer);
});

export const getAuditLogs = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
  const skip = (page - 1) * limit;
  const { action, search } = req.query;

  const filter = {};
  if (action && action !== 'all') {
    filter.action = action;
  }
  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [
      { actorName: regex },
      { actorUniversityId: regex },
      { targetIdentifier: regex },
      { details: regex },
      { action: regex },
    ];
  }

  const [logs, total] = await Promise.all([
    AuditLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    AuditLog.countDocuments(filter),
  ]);

  res.json({
    success: true,
    logs,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  });
});
