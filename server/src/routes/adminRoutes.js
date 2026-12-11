import { Router } from 'express';
import {
  adminCreateRegistration,
  approveRegistration,
  exportReports,
  getAllRegistrations,
  getAuditLogs,
  getDashboardStats,
  getPendingRegistrations,
  getReports,
  getUsers,
  lookupUserByUniversityId,
  rejectRegistration,
  resolveCorrectionRequest,
  updateRegistrationStatus,
  updateUserStatus,
} from '../controllers/adminController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  adminCreateRegistrationSchema,
  changeStatusSchema,
  rejectRegistrationSchema,
  resolveCorrectionSchema,
  updateUserStatusSchema,
} from '../validators/registrationValidator.js';

const router = Router();

router.use(authenticate, authorize('admin'));

router.get('/dashboard', getDashboardStats);
router.get('/registrations', getAllRegistrations);
router.post('/registrations', validateBody(adminCreateRegistrationSchema), adminCreateRegistration);
router.get('/registrations/pending', getPendingRegistrations);
router.patch('/registrations/:id/approve', approveRegistration);
router.patch('/registrations/:id/reject', validateBody(rejectRegistrationSchema), rejectRegistration);
router.patch('/registrations/:id/status', validateBody(changeStatusSchema), updateRegistrationStatus);
router.patch(
  '/registrations/:id/corrections/:correctionId',
  validateBody(resolveCorrectionSchema),
  resolveCorrectionRequest
);

router.get('/users', getUsers);
router.get('/users/lookup/:universityId', lookupUserByUniversityId);
router.patch('/users/:id/status', validateBody(updateUserStatusSchema), updateUserStatus);

router.get('/reports', getReports);
router.get('/reports/export', exportReports);
router.get('/audit-logs', getAuditLogs);

export default router;
