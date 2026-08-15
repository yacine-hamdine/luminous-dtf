import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { frontendOrigin } from './lib/env.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import garmentRoutes, { adminGarmentRoutes, variantRoutes } from './routes/garmentRoutes.js';
import dtfRollRoutes, { adminDtfRollRoutes } from './routes/dtfRollRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import orderRoutes, { adminOrderRoutes } from './routes/orderRoutes.js';

const app = express();

// Required for express-rate-limit to see the real client IP behind a reverse
// proxy; without it every request shares the proxy's address and one visitor
// can exhaust the limit for everyone.
app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(helmet());
app.use(cors({ origin: frontendOrigin() }));
app.use(express.json({ limit: '1mb' }));
app.use(process.env.NODE_ENV === 'production' ? morgan('combined') : morgan('dev'));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/admin', authRoutes);
app.use('/api/garments', garmentRoutes);
app.use('/api/garment-variants', variantRoutes);
app.use('/api/dtf-rolls', dtfRollRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin/orders', adminOrderRoutes);
app.use('/api/admin/garments', adminGarmentRoutes);
app.use('/api/admin/dtf-rolls', adminDtfRollRoutes);

// Keeps unknown API paths on the JSON `{ error }` contract instead of falling
// through to Express' default HTML error page.
app.use('/api', notFound);
app.use(errorHandler);

export default app;
