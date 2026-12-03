import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { getDbStatus } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import eventRoutes from './routes/eventRoutes.js';
import stayRoutes from './routes/stayRoutes.js';
import vehicleRoutes from './routes/vehicleRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import itineraryRoutes from './routes/itineraryRoutes.js';
import favouriteRoutes from './routes/favouriteRoutes.js';
import supportRoutes from './routes/supportRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendDistDir = path.resolve(__dirname, '../../source/dist');

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    })
  );
  app.use(cors({ origin: env.corsOrigin }));
  if (env.nodeEnv !== 'test') {
    app.use(morgan('dev'));
  }
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.get('/api', (_req, res) => {
    res.json({
      service: 'akwantu-backend',
      status: 'running',
      health: '/api/health',
    });
  });

  app.get('/api/health', (_req, res) => {
    const database = getDbStatus();
    res.json({
      status: database === 'connected' ? 'ok' : 'degraded',
      service: 'akwantu-backend',
      environment: env.nodeEnv,
      database,
      googleEnabled: Boolean(env.googleClientId),
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/events', eventRoutes);
  app.use('/api/stays', stayRoutes);
  app.use('/api/vehicles', vehicleRoutes);
  app.use('/api/bookings', bookingRoutes);
  app.use('/api/itinerary', itineraryRoutes);
  app.use('/api/favourites', favouriteRoutes);
  app.use('/api/support', supportRoutes);
  app.use('/api/notifications', notificationRoutes);

  // Serve AKWANTU frontend on http://localhost:4000 so Google OAuth has a valid HTTP origin
  app.use(express.static(frontendDistDir));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp();
