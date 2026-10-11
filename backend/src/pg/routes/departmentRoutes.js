import { Router } from 'express';
import {
  listPublicDepartments, listMyDepartments, createDepartment, updateDepartment,
  setDepartmentActive, setDoctorDepartment,
} from '../controllers/departmentController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { attachActor } from '../utils/permissions.js';

const router = Router();

const authedOrgActor = [requireAuth, requireRole('hospital', 'staff'), attachActor()];

router.get('/mine', ...authedOrgActor, listMyDepartments);
router.post('/', ...authedOrgActor, createDepartment);
router.patch('/:id', ...authedOrgActor, updateDepartment);
router.patch('/:id/deactivate', ...authedOrgActor, setDepartmentActive);
router.patch('/:id/reactivate', ...authedOrgActor, setDepartmentActive);
router.patch('/doctors/:doctorOrgId/department', ...authedOrgActor, setDoctorDepartment);

export default router;
