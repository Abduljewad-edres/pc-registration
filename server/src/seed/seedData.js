import { AuditLog } from '../models/AuditLog.js';
import { PCRegistration } from '../models/PCRegistration.js';
import { RegistrationCounter } from '../models/RegistrationCounter.js';
import { User } from '../models/User.js';

/**
 * Ensures the primary administrator account (`admin@pc.com` / `1234`) exists,
 * updating legacy seeded admin credentials if present.
 */
export async function ensureDefaultAdmin() {
  const existingTarget = await User.findOne({ email: 'admin@pc.com' });
  if (existingTarget) {
    return existingTarget;
  }

  const legacyAdmin = await User.findOne({ email: 'admin@haramaya.edu.et', role: 'admin' });
  if (legacyAdmin) {
    legacyAdmin.email = 'admin@pc.com';
    legacyAdmin.password = '1234';
    await legacyAdmin.save();
    return legacyAdmin;
  }

  return User.create({
    fullName: 'Dawit Bekele',
    universityId: 'HU/STAFF/0012/15',
    email: 'admin@pc.com',
    phoneNumber: '+251911223344',
    department: 'Administration & Support Staff',
    password: '1234',
    role: 'admin',
    accountStatus: 'active',
  });
}

/**
 * Populates realistic initial Haramaya University sample data if the database is empty.
 * Safe to call repeatedly (idempotent).
 */
export async function seedIfEmpty() {
  const userCount = await User.countDocuments();
  if (userCount > 0) {
    await ensureDefaultAdmin();
    return { seeded: false, reason: 'Database already contains data.' };
  }

  const admin = await User.create({
    fullName: 'Dawit Bekele',
    universityId: 'HU/STAFF/0012/15',
    email: 'admin@pc.com',
    phoneNumber: '+251911223344',
    department: 'Administration & Support Staff',
    password: '1234',
    role: 'admin',
    accountStatus: 'active',
  });

  const owners = await User.create([
    {
      fullName: 'Abduljewad Edres',
      universityId: 'HU/SE/0001/18',
      email: 'abduljewad.edres@haramaya.edu.et',
      phoneNumber: '+251912345678',
      department: 'Software Engineering',
      password: 'OwnerPassword123!',
      role: 'owner',
      accountStatus: 'active',
    },
    {
      fullName: 'Selamawit Tadesse',
      universityId: 'HU/CS/0104/17',
      email: 'selamawit.tadesse@haramaya.edu.et',
      phoneNumber: '+251922445566',
      department: 'Computer Science',
      password: 'OwnerPassword123!',
      role: 'owner',
      accountStatus: 'active',
    },
    {
      fullName: 'Mekonnen Alemu',
      universityId: 'HU/ECE/0045/16',
      email: 'mekonnen.alemu@haramaya.edu.et',
      phoneNumber: '+251933778899',
      department: 'Electrical & Computer Engineering',
      password: 'OwnerPassword123!',
      role: 'owner',
      accountStatus: 'active',
    },
    {
      fullName: 'Tigist Hailu',
      universityId: 'HU/IT/0088/17',
      email: 'tigist.hailu@haramaya.edu.et',
      phoneNumber: '+251944556677',
      department: 'Information Technology',
      password: 'OwnerPassword123!',
      role: 'owner',
      accountStatus: 'active',
    },
    {
      fullName: 'Bonsa Feyisa',
      universityId: 'HU/ME/0023/18',
      email: 'bonsa.feyisa@haramaya.edu.et',
      phoneNumber: '+251955667788',
      department: 'Mechanical Engineering',
      password: 'OwnerPassword123!',
      role: 'owner',
      accountStatus: 'active',
    },
  ]);

  const year = new Date().getUTCFullYear();
  const now = new Date();
  const daysAgo = (days) => new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

  const sampleRegistrations = [
    {
      registrationId: `HU-PC-${year}-000001`,
      ownerId: owners[0]._id,
      fullName: owners[0].fullName,
      universityId: owners[0].universityId,
      phoneNumber: owners[0].phoneNumber,
      department: owners[0].department,
      computerType: 'Laptop',
      brand: 'Dell',
      model: 'Latitude 5420',
      serialNumber: 'DL5420HU2026A1',
      registrationStatus: 'approved',
      registeredBy: owners[0]._id,
      approvedBy: admin._id,
      registeredAt: daysAgo(14),
      approvedAt: daysAgo(13),
      history: [
        {
          action: 'SUBMITTED',
          status: 'pending',
          changedBy: owners[0]._id,
          changedByName: owners[0].fullName,
          summary: 'Self-submitted registration pending administrator verification.',
          changedAt: daysAgo(14),
        },
        {
          action: 'APPROVED',
          status: 'approved',
          changedBy: admin._id,
          changedByName: admin.fullName,
          summary: 'Registration verified and approved by administrator.',
          changedAt: daysAgo(13),
        },
      ],
    },
    {
      registrationId: `HU-PC-${year}-000002`,
      ownerId: owners[1]._id,
      fullName: owners[1].fullName,
      universityId: owners[1].universityId,
      phoneNumber: owners[1].phoneNumber,
      department: owners[1].department,
      computerType: 'Laptop',
      brand: 'HP',
      model: 'EliteBook 840 G8',
      serialNumber: 'HP840G8HU2026B2',
      registrationStatus: 'approved',
      registeredBy: admin._id,
      approvedBy: admin._id,
      registeredAt: daysAgo(9),
      approvedAt: daysAgo(9),
      history: [
        {
          action: 'ADMIN_REGISTERED',
          status: 'approved',
          changedBy: admin._id,
          changedByName: admin.fullName,
          summary: 'Registered on behalf of owner and immediately approved by administrator.',
          changedAt: daysAgo(9),
        },
      ],
    },
    {
      registrationId: `HU-PC-${year}-000003`,
      ownerId: owners[2]._id,
      fullName: owners[2].fullName,
      universityId: owners[2].universityId,
      phoneNumber: owners[2].phoneNumber,
      department: owners[2].department,
      computerType: 'Laptop',
      brand: 'Lenovo',
      model: 'ThinkPad X1 Carbon',
      serialNumber: 'LNX1CHU2026C3',
      registrationStatus: 'pending',
      registeredBy: owners[2]._id,
      approvedBy: null,
      registeredAt: daysAgo(1),
      approvedAt: null,
      history: [
        {
          action: 'SUBMITTED',
          status: 'pending',
          changedBy: owners[2]._id,
          changedByName: owners[2].fullName,
          summary: 'Self-submitted registration pending administrator verification.',
          changedAt: daysAgo(1),
        },
      ],
    },
    {
      registrationId: `HU-PC-${year}-000004`,
      ownerId: owners[3]._id,
      fullName: owners[3].fullName,
      universityId: owners[3].universityId,
      phoneNumber: owners[3].phoneNumber,
      department: owners[3].department,
      computerType: 'Desktop',
      brand: 'Asus',
      model: 'ProArt Station PD5',
      serialNumber: 'ASPD5HU2026D4',
      registrationStatus: 'pending',
      registeredBy: owners[3]._id,
      approvedBy: null,
      registeredAt: daysAgo(0),
      approvedAt: null,
      history: [
        {
          action: 'SUBMITTED',
          status: 'pending',
          changedBy: owners[3]._id,
          changedByName: owners[3].fullName,
          summary: 'Self-submitted registration pending administrator verification.',
          changedAt: daysAgo(0),
        },
      ],
    },
    {
      registrationId: `HU-PC-${year}-000005`,
      ownerId: owners[4]._id,
      fullName: owners[4].fullName,
      universityId: owners[4].universityId,
      phoneNumber: owners[4].phoneNumber,
      department: owners[4].department,
      computerType: 'Laptop',
      brand: 'Apple',
      model: 'MacBook Air M2',
      serialNumber: 'APMBA2HU2026E5',
      registrationStatus: 'rejected',
      registeredBy: owners[4]._id,
      approvedBy: null,
      registeredAt: daysAgo(5),
      approvedAt: null,
      rejectionReason: 'Serial number sticker did not match the hardware label during physical check.',
      statusReason: 'Serial number sticker did not match the hardware label during physical check.',
      history: [
        {
          action: 'SUBMITTED',
          status: 'pending',
          changedBy: owners[4]._id,
          changedByName: owners[4].fullName,
          summary: 'Self-submitted registration pending administrator verification.',
          changedAt: daysAgo(5),
        },
        {
          action: 'REJECTED',
          status: 'rejected',
          changedBy: admin._id,
          changedByName: admin.fullName,
          summary: 'Registration rejected: Serial number sticker did not match the hardware label during physical check.',
          changedAt: daysAgo(4),
        },
      ],
    },
  ];

  const createdRegs = await PCRegistration.insertMany(sampleRegistrations);

  await RegistrationCounter.findOneAndUpdate(
    { _id: `HU-PC-${year}` },
    { $set: { sequence: sampleRegistrations.length, updatedAt: new Date() } },
    { upsert: true, returnDocument: 'after' }
  );

  await AuditLog.insertMany([
    {
      userId: admin._id,
      actorName: admin.fullName,
      actorUniversityId: admin.universityId,
      action: 'APPROVE_REGISTRATION',
      targetType: 'PCRegistration',
      targetRecordId: createdRegs[0]._id,
      targetIdentifier: createdRegs[0].registrationId,
      details: `Approved registration ${createdRegs[0].registrationId} for ${createdRegs[0].fullName} (${createdRegs[0].universityId}).`,
      createdAt: daysAgo(13),
    },
    {
      userId: admin._id,
      actorName: admin.fullName,
      actorUniversityId: admin.universityId,
      action: 'ADMIN_CREATE_REGISTRATION',
      targetType: 'PCRegistration',
      targetRecordId: createdRegs[1]._id,
      targetIdentifier: createdRegs[1].registrationId,
      details: `Administrator ${admin.fullName} registered PC ${createdRegs[1].registrationId} for ${createdRegs[1].fullName}.`,
      createdAt: daysAgo(9),
    },
    {
      userId: admin._id,
      actorName: admin.fullName,
      actorUniversityId: admin.universityId,
      action: 'REJECT_REGISTRATION',
      targetType: 'PCRegistration',
      targetRecordId: createdRegs[4]._id,
      targetIdentifier: createdRegs[4].registrationId,
      details: `Rejected registration ${createdRegs[4].registrationId}. Reason: Serial number sticker did not match the hardware label during physical check.`,
      createdAt: daysAgo(4),
    },
  ]);

  return { seeded: true };
}
