import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import adminRoutes from './routes/adminRoutes.js';
import authRoutes from './routes/authRoutes.js';
import registrationRoutes from './routes/registrationRoutes.js';
import { COMPUTER_BRANDS, HARAMAYA_DEPARTMENTS, STATUS_LABELS } from './utils/constants.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow requests without origin (curl, tests, mobile) and configured origins
        if (!origin) return callback(null, true);
        const allowedOrigins = env.clientOrigin.split(',').map((o) => o.trim());
        if (allowedOrigins.includes(origin) || env.nodeEnv === 'development') {
          return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true, limit: '5mb' }));
  app.use(cookieParser());

  app.get('/api/health', (req, res) => {
    res.json({
      success: true,
      service: 'HU-PCReg API',
      status: 'healthy',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/meta', (req, res) => {
    res.json({
      success: true,
      departments: HARAMAYA_DEPARTMENTS,
      brands: COMPUTER_BRANDS,
      statuses: STATUS_LABELS,
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/registrations', registrationRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
