import { Router } from 'express';
import { requireAdmin } from '../middleware/requireAdmin.js';
import {
  listGarments,
  getGarmentById,
  createGarment,
  updateGarment,
  deleteGarment,
  createVariant,
  updateVariant,
  deleteVariant,
} from '../controllers/garmentController.js';

const router = Router();

router.get('/', listGarments);
router.get('/:id', getGarmentById);
router.post('/', requireAdmin, createGarment);
router.patch('/:id', requireAdmin, updateGarment);
router.delete('/:id', requireAdmin, deleteGarment);
router.post('/:id/variants', requireAdmin, createVariant);

const variantRoutes = Router();

variantRoutes.patch('/:variantId', requireAdmin, updateVariant);
variantRoutes.delete('/:variantId', requireAdmin, deleteVariant);

export default router;
export { variantRoutes };