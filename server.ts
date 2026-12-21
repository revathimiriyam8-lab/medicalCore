import express from 'express';
import fs from 'fs';
import path from 'path';
import { PORT } from './server/config.ts';
import adminRoutes from './server/routes/adminRoutes.ts';
import authRoutes from './server/routes/authRoutes.ts';
import inpatientRoutes from './server/routes/inpatientRoutes.ts';
import operationsRoutes from './server/routes/operationsRoutes.ts';
import { ensureSeedData } from './server/services/seedData.ts';

// Initialize JSON data files with fictional demonstration records
ensureSeedData();

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '5mb' }));

// Minimal security headers without blocking iframe preview
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Mount modular API route blueprints
app.use('/api/auth', authRoutes);
app.use('/api', operationsRoutes);
app.use('/api', inpatientRoutes);
app.use('/api', adminRoutes);

app.use('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
