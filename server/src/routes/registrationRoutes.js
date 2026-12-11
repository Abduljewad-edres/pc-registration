import { Router } from 'express';
import {
  createSelfRegistration,
  getMyRegistrations,
  getRegistrationById,
  searchByRegistrationId,
  submitCorrectionRequest,
  updateRegistration,
} from '../controllers/registrationController.js';
import { authenticate } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import {
  correctionRequestSchema,
  createSelfRegistrationSchema,
  updateRegistrationSchema,
} from '../validators/registrationValidator.js';

const router = Router();

router.use(authenticate);

router.post('/', validateBody(createSelfRegistrationSchema), createSelfRegistration);
router.get('/my', getMyRegistrations);
router.get('/search/:registrationId', searchByRegistrationId);
router.get('/:id', getRegistrationById);
router.put('/:id', validateBody(updateRegistrationSchema), updateRegistration);
router.post('/:id/corrections', validateBody(correctionRequestSchema), submitCorrectionRequest);

export default router;
