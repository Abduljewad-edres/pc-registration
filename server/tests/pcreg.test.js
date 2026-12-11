import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { AuditLog } from '../src/models/AuditLog.js';
import { PCRegistration } from '../src/models/PCRegistration.js';
import { RegistrationCounter } from '../src/models/RegistrationCounter.js';
import { User } from '../src/models/User.js';

const SAMPLE_PHOTO_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

let app;

describe('HU-PCReg End-to-End API Integration Tests', () => {
  before(async () => {
    process.env.NODE_ENV = 'test';
    await connectDatabase({ uri: 'memory', allowMemoryFallback: true });
    app = createApp();
  });

  after(async () => {
    await disconnectDatabase();
  });

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      PCRegistration.deleteMany({}),
      RegistrationCounter.deleteMany({}),
      AuditLog.deleteMany({}),
    ]);
  });

  async function createOwnerAndToken(overrides = {}) {
    const payload = {
      fullName: 'Abduljewad Edres',
      universityId: 'HU/SE/0001/18',
      email: 'abduljewad@haramaya.edu.et',
      phoneNumber: '+251912345678',
      department: 'Software Engineering',
      password: 'Password123!',
      ...overrides,
    };
    const res = await request(app).post('/api/auth/register').send(payload);
    assert.equal(res.status, 201);
    return { user: res.body.user, token: res.body.token };
  }

  async function createAdminAndToken() {
    const admin = await User.create({
      fullName: 'Dawit Bekele',
      universityId: 'HU/STAFF/0012/15',
      email: 'admin@haramaya.edu.et',
      phoneNumber: '+251911223344',
      department: 'Administration & Support Staff',
      password: 'AdminPassword123!',
      role: 'admin',
      accountStatus: 'active',
    });

    const loginRes = await request(app).post('/api/auth/login').send({
      identifier: 'admin@haramaya.edu.et',
      password: 'AdminPassword123!',
    });
    assert.equal(loginRes.status, 200);
    return { admin, token: loginRes.body.token };
  }

  it('12.1 Authentication: registers owner with hashed password, logs in via email or University ID, rejects invalid credentials', async () => {
    const { user } = await createOwnerAndToken();
    assert.equal(user.role, 'owner');
    assert.equal(user.universityId, 'HU/SE/0001/18');

    const dbUser = await User.findById(user.id).select('+password');
    assert.notEqual(dbUser.password, 'Password123!');
    assert.ok(dbUser.password.startsWith('$2'));

    // Login with University ID
    const loginById = await request(app).post('/api/auth/login').send({
      identifier: 'hu/se/0001/18',
      password: 'Password123!',
    });
    assert.equal(loginById.status, 200);
    assert.ok(loginById.body.token);

    // Reject invalid password
    const badLogin = await request(app).post('/api/auth/login').send({
      identifier: 'abduljewad@haramaya.edu.et',
      password: 'WrongPassword',
    });
    assert.equal(badLogin.status, 401);

    // Reject unauthenticated access to protected routes
    const unauth = await request(app).get('/api/registrations/my');
    assert.equal(unauth.status, 401);
  });

  it('12.2 Registration: generates sequential backend IDs, saves ownerPhoto, enforces 1-PC-per-account, and rejects duplicate serials', async () => {
    const { token } = await createOwnerAndToken();
    const { token: secondOwnerToken } = await createOwnerAndToken({
      fullName: 'Tigist Hailu',
      universityId: 'HU/IT/0088/17',
      email: 'tigist@haramaya.edu.et',
    });
    const year = new Date().getUTCFullYear();

    // Missing required field
    const invalidRes = await request(app)
      .post('/api/registrations')
      .set('Authorization', `Bearer ${token}`)
      .send({
        computerType: 'Laptop',
        brand: 'Dell',
      });
    assert.equal(invalidRes.status, 400);

    // Invalid photo format rejected
    const badPhotoRes = await request(app)
      .post('/api/registrations')
      .set('Authorization', `Bearer ${token}`)
      .send({
        computerType: 'Laptop',
        brand: 'Dell',
        model: 'Latitude 5420',
        serialNumber: 'BADPHOTO1',
        ownerPhoto: 'not-a-valid-data-url',
      });
    assert.equal(badPhotoRes.status, 400);

    // Valid registration #1 with ownerPhoto
    const reg1 = await request(app)
      .post('/api/registrations')
      .set('Authorization', `Bearer ${token}`)
      .send({
        computerType: 'Laptop',
        brand: 'Dell',
        model: 'Latitude 5420',
        serialNumber: 'abc-123456',
        ownerPhoto: SAMPLE_PHOTO_DATA_URL,
      });
    assert.equal(reg1.status, 201);
    assert.equal(reg1.body.registration.registrationId, `HU-PC-${year}-000001`);
    assert.equal(reg1.body.registration.registrationStatus, 'pending');
    assert.equal(reg1.body.registration.serialNumber, 'ABC-123456');
    assert.equal(reg1.body.registration.ownerPhoto, SAMPLE_PHOTO_DATA_URL);

    // /auth/me reflects hasRegisteredPc: true
    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.user.hasRegisteredPc, true);

    // Second PC registration by same owner account is blocked (1 account = 1 PC)
    const secondPcSameOwner = await request(app)
      .post('/api/registrations')
      .set('Authorization', `Bearer ${token}`)
      .send({
        computerType: 'Desktop',
        brand: 'HP',
        model: 'EliteDesk 800',
        serialNumber: 'HP998877',
        ownerPhoto: SAMPLE_PHOTO_DATA_URL,
      });
    assert.equal(secondPcSameOwner.status, 409);

    // Duplicate serial number (different casing/spaces) rejected even from another owner
    const dupRes = await request(app)
      .post('/api/registrations')
      .set('Authorization', `Bearer ${secondOwnerToken}`)
      .send({
        computerType: 'Laptop',
        brand: 'Dell',
        model: 'Latitude 5420',
        serialNumber: ' ABC-123456 ',
      });
    assert.equal(dupRes.status, 409);

    // Valid registration #2 by second owner succeeds
    const reg2 = await request(app)
      .post('/api/registrations')
      .set('Authorization', `Bearer ${secondOwnerToken}`)
      .send({
        computerType: 'Desktop',
        brand: 'HP',
        model: 'EliteDesk 800',
        serialNumber: 'HP998877',
      });
    assert.equal(reg2.status, 201);
    assert.equal(reg2.body.registration.registrationId, `HU-PC-${year}-000002`);
  });

  it('12.3 & 12.4 Search, Approval, Rejection, Record Management, and Audit Logs', async () => {
    const { token: ownerToken } = await createOwnerAndToken();
    const { token: adminToken } = await createAdminAndToken();

    const submit1 = await request(app)
      .post('/api/registrations')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        computerType: 'Laptop',
        brand: 'Lenovo',
        model: 'ThinkPad T14',
        serialNumber: 'LN-T14-001',
        ownerPhoto: SAMPLE_PHOTO_DATA_URL,
      });
    assert.equal(submit1.status, 201);
    const regId = submit1.body.registration.registrationId;
    const mongoId = submit1.body.registration._id;

    // Pending queue visibility
    const pendingRes = await request(app)
      .get('/api/admin/registrations/pending')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(pendingRes.status, 200);
    assert.equal(pendingRes.body.registrations.length, 1);

    // Approve registration
    const approveRes = await request(app)
      .patch(`/api/admin/registrations/${mongoId}/approve`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.body.registration.registrationStatus, 'approved');
    assert.ok(approveRes.body.registration.approvedAt);

    // Search by registration ID includes ownerPhoto
    const searchFound = await request(app)
      .get(`/api/registrations/search/${regId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(searchFound.status, 200);
    assert.equal(searchFound.body.registration.serialNumber, 'LN-T14-001');
    assert.equal(searchFound.body.registration.ownerPhoto, SAMPLE_PHOTO_DATA_URL);

    // Search nonexistent registration ID
    const searchMissing = await request(app)
      .get('/api/registrations/search/HU-PC-2026-999999')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(searchMissing.status, 404);
    assert.equal(searchMissing.body.message, 'No registered computer was found with this registration ID.');

    // Admin-assisted registration + rejection requiring reason
    const adminAssist = await request(app)
      .post('/api/admin/registrations')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        fullName: 'Selamawit Tadesse',
        universityId: 'HU/CS/0104/17',
        phoneNumber: '+251922445566',
        department: 'Computer Science',
        computerType: 'Laptop',
        brand: 'Apple',
        model: 'MacBook Pro',
        serialNumber: 'MBP-100200',
        approveImmediately: false,
      });
    assert.equal(adminAssist.status, 201);
    assert.equal(adminAssist.body.registration.registrationStatus, 'pending');

    // Admin lookup reports existing PC for that University ID
    const lookupRes = await request(app)
      .get('/api/admin/users/lookup/HU%2FCS%2F0104%2F17')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(lookupRes.status, 200);
    assert.equal(lookupRes.body.hasExistingPc, true);
    assert.equal(lookupRes.body.existingRegistration.registrationId, adminAssist.body.registration.registrationId);

    // Admin-assisted registration rejects duplicate University ID (1 University ID = 1 PC)
    const adminDupUnivId = await request(app)
      .post('/api/admin/registrations')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        fullName: 'Selamawit Tadesse',
        universityId: ' hu/cs/0104/17 ',
        phoneNumber: '+251922445566',
        department: 'Computer Science',
        computerType: 'Desktop',
        brand: 'Dell',
        model: 'OptiPlex 7090',
        serialNumber: 'OPT7090-UNIQUE',
        approveImmediately: true,
      });
    assert.equal(adminDupUnivId.status, 409);

    // Reject without reason fails validation (BR-07)
    const rejectNoReason = await request(app)
      .patch(`/api/admin/registrations/${adminAssist.body.registration._id}/reject`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: '' });
    assert.equal(rejectNoReason.status, 400);

    // Reject with valid reason
    const rejectWithReason = await request(app)
      .patch(`/api/admin/registrations/${adminAssist.body.registration._id}/reject`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Serial number sticker was illegible during inspection.' });
    assert.equal(rejectWithReason.status, 200);
    assert.equal(rejectWithReason.body.registration.registrationStatus, 'rejected');
    assert.equal(
      rejectWithReason.body.registration.rejectionReason,
      'Serial number sticker was illegible during inspection.'
    );

    // Update record preserves registrationId (BR-11)
    const updateRes = await request(app)
      .put(`/api/registrations/${mongoId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ model: 'ThinkPad T14 Gen 3', registrationId: 'HACKED-ID' });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.registration.registrationId, regId);
    assert.equal(updateRes.body.registration.model, 'ThinkPad T14 Gen 3');

    // Audit logs recorded
    const auditRes = await request(app)
      .get('/api/admin/audit-logs')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(auditRes.status, 200);
    assert.ok(auditRes.body.logs.length >= 4);
  });

  it('12.5 Security & RBAC: blocks owners from admin endpoints, audit logs, and other owners records', async () => {
    const { token: owner1Token } = await createOwnerAndToken({
      universityId: 'HU/SE/0001/18',
      email: 'owner1@haramaya.edu.et',
    });
    const { token: owner2Token } = await createOwnerAndToken({
      fullName: 'Second Student',
      universityId: 'HU/SE/0002/18',
      email: 'owner2@haramaya.edu.et',
    });

    const owner1Reg = await request(app)
      .post('/api/registrations')
      .set('Authorization', `Bearer ${owner1Token}`)
      .send({
        computerType: 'Laptop',
        brand: 'Dell',
        model: 'XPS 13',
        serialNumber: 'XPS13-OWNER1',
      });
    assert.equal(owner1Reg.status, 201);
    const regId = owner1Reg.body.registration.registrationId;

    // Owner2 cannot access Owner1's record
    const crossRead = await request(app)
      .get(`/api/registrations/search/${regId}`)
      .set('Authorization', `Bearer ${owner2Token}`);
    assert.equal(crossRead.status, 403);

    // Owner cannot access admin endpoints
    const adminDash = await request(app)
      .get('/api/admin/dashboard')
      .set('Authorization', `Bearer ${owner1Token}`);
    assert.equal(adminDash.status, 403);

    const auditAttempt = await request(app)
      .get('/api/admin/audit-logs')
      .set('Authorization', `Bearer ${owner1Token}`);
    assert.equal(auditAttempt.status, 403);
  });

  it('12.6 Concurrency & Exports: parallel registrations produce unique sequential IDs and CSV/XLSX exports succeed', async () => {
    const { token: adminToken } = await createAdminAndToken();

    const payloads = Array.from({ length: 8 }, (_, idx) => ({
      fullName: `Owner ${idx + 1}`,
      universityId: `HU/SE/010${idx}/18`,
      phoneNumber: '+251911000000',
      department: 'Software Engineering',
      computerType: idx % 2 === 0 ? 'Laptop' : 'Desktop',
      brand: 'Dell',
      model: `Latitude 54${idx}0`,
      serialNumber: `CONCURRENT-SN-${idx + 1}`,
      ownerPhoto: SAMPLE_PHOTO_DATA_URL,
    }));

    const responses = await Promise.all(
      payloads.map((body) =>
        request(app)
          .post('/api/admin/registrations')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(body)
      )
    );

    for (const res of responses) {
      assert.equal(res.status, 201);
    }

    const generatedIds = responses.map((r) => r.body.registration.registrationId);
    const uniqueIds = new Set(generatedIds);
    assert.equal(uniqueIds.size, 8);

    // Reports & Exports
    const reportRes = await request(app)
      .get('/api/admin/reports')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(reportRes.status, 200);
    assert.equal(reportRes.body.summary.total, 8);

    const csvRes = await request(app)
      .get('/api/admin/reports/export?format=csv')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(csvRes.status, 200);
    assert.match(csvRes.headers['content-type'], /text\/csv/);
    assert.ok(csvRes.text.includes('CONCURRENT-SN-1'));

    const xlsxRes = await request(app)
      .get('/api/admin/reports/export?format=xlsx')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(xlsxRes.status, 200);
    assert.match(
      xlsxRes.headers['content-type'],
      /application\/vnd\.openxmlformats-officedocument\.spreadsheetml\.sheet/
    );
  });
});
