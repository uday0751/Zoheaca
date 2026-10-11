import { Router } from 'express';
import {
  getMyOrganization, updateMyOrganization, listOrganizationStaff, listOrganizations, getOrganization, getPublicStats,
  listPublicBranches, listMyBranches, createBranch, updateBranch, setBranchActive,
  setDoctorBranch, setStaffBranch,
} from '../controllers/orgController.js';
import { listPublicDepartments } from '../controllers/departmentController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { attachActor, requirePermission } from '../utils/permissions.js';

const router = Router();

const authedOrgActor = [requireAuth, requireRole('hospital', 'staff'), attachActor()];

// Literal paths before the public /:id, or Express would match /me and
// /stats/public against it as if "me"/"stats" were an organization id.
router.get('/stats/public', getPublicStats); // public
router.get('/me', ...authedOrgActor, getMyOrganization);
router.patch('/me', ...authedOrgActor, updateMyOrganization);
router.get('/branches/mine', ...authedOrgActor, listMyBranches);
router.post('/branches', ...authedOrgActor, createBranch);
router.patch('/branches/:id', ...authedOrgActor, updateBranch);
router.patch('/branches/:id/deactivate', ...authedOrgActor, setBranchActive);
router.patch('/branches/:id/reactivate', ...authedOrgActor, setBranchActive);
router.patch('/doctors/:doctorOrgId/branch', ...authedOrgActor, setDoctorBranch);
router.patch('/staff/:memberId/branch', ...authedOrgActor, setStaffBranch);
router.get('/', listOrganizations); // public
router.get('/:id/staff', ...authedOrgActor, requirePermission('manage_staff'), listOrganizationStaff);
router.get('/:orgId/branches', listPublicBranches); // public
router.get('/:orgId/departments', listPublicDepartments); // public
router.get('/:id', getOrganization); // public

export default router;
