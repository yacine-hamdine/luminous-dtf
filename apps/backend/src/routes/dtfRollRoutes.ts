import { Router } from 'express';
import { requireAdmin } from '../middleware/requireAdmin.js';
import {
  listDtfRolls,
  getDtfRollById,
  createDtfRoll,
  updateDtfRoll,
  deleteDtfRoll,
} from '../controllers/dtfRollController.js';

const router = Router();

router.get('/', listDtfRolls);
router.get('/:id', getDtfRollById);
router.post('/', requireAdmin, createDtfRoll);
router.patch('/:id', requireAdmin, updateDtfRoll);
router.delete('/:id', requireAdmin, deleteDtfRoll);

export default router;