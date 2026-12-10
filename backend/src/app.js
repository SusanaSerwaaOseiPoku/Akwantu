import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { connectDB, getDbStatus, isDbConfigured } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import eventRoutes from './routes/eventRoutes.js';
import stayRoutes from './routes/stayRoutes.js';
import vehicleRoutes from './routes/vehicleRoutes.js';
import providerRoutes from './routes/providerRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import itineraryRoutes from './routes/itineraryRoutes.js';
import favouriteRoutes from './routes/favouriteRoutes.js';
import supportRoutes from './routes/supportRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendDistDir = path.resolve(__dirname, '../../source/dist');
const faviconPath = path.resolve(__dirname, '../public/favicon.svg');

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

  app.get('/api/health', async (_req, res) => {
    if (getDbStatus() !== 'connected' && isDbConfigured()) {
      try {
        await connectDB();
      } catch (err) {
        console.error('[AKWANTU health DB connect error]', err.message);
      }
    }
    const database = getDbStatus();
    res.json({
      status: database === 'connected' ? 'ok' : 'degraded',
      service: 'akwantu-backend',
      environment: env.nodeEnv,
      dbConfigured: isDbConfigured(),
      database,
      googleEnabled: Boolean((process.env.GOOGLE_CLIENT_ID || env.googleClientId || '').trim()),
      timestamp: new Date().toISOString(),
    });
  });

  // Ensure MongoDB is connected before database-backed API routes run (required for serverless platforms like Vercel)
  app.use('/api', async (req, _res, next) => {
    if (req.method === 'GET' && req.path === '/auth/config') {
      return next();
    }
    try {
      await connectDB();
      return next();
    } catch (err) {
      return next(err);
    }
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/events', eventRoutes);
  app.use('/api/stays', stayRoutes);
  app.use('/api/vehicles', vehicleRoutes);
  app.use('/api/transport-providers', providerRoutes);
  app.use('/api/bookings', bookingRoutes);
  app.use('/api/itinerary', itineraryRoutes);
  app.use('/api/favourites', favouriteRoutes);
  app.use('/api/support', supportRoutes);
  app.use('/api/notifications', notificationRoutes);

  app.get(['/favicon.svg', '/favicon.ico'], (_req, res) => {
    res.type('image/svg+xml').sendFile(faviconPath);
  });

  // Serve AKWANTU frontend on http://localhost:4000 so Google OAuth has a valid HTTP origin
  app.use(express.static(frontendDistDir));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp();
