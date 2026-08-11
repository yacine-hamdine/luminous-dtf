import { Router } from 'express';
import { requireAdmin } from '../middleware/requireAdmin.js';
import {
  createOrder,
  listOrders,
  getOrderById,
  updateOrderStatus,
} from '../controllers/orderController.js';

const router = Router();

router.post('/', createOrder);

const adminOrderRoutes = Router();

adminOrderRoutes.use(requireAdmin);
adminOrderRoutes.get('/', listOrders);
adminOrderRoutes.get('/:id', getOrderById);
adminOrderRoutes.patch('/:id/status', updateOrderStatus);

export default router;
export { adminOrderRoutes };