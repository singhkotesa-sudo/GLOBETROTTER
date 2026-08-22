import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import morgan from 'morgan';
import { connectDB } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import tripRoutes from './routes/tripRoutes.js';
import { notFound, errorHandler } from './middleware/error.js';

dotenv.config();
const app = express();
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://127.0.0.1:5500').split(',').map(origin => origin.trim());
const attempts = new Map();
function authLimit(req, res, next) { const key = `${req.ip}:${req.path}`; const now = Date.now(); const record = attempts.get(key) || { count: 0, reset: now + 15 * 60_000 }; if (now > record.reset) { record.count = 0; record.reset = now + 15 * 60_000; } record.count += 1; attempts.set(key, record); if (record.count > 30) return res.status(429).json({ success: false, message: 'Too many attempts. Please try again later.' }); next(); }
app.use(cors({ origin(origin, callback) { if (!origin || allowedOrigins.includes(origin)) return callback(null, true); return callback(new Error('Origin not allowed by CORS')); }, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));
app.get('/api/health', (req, res) => res.json({ success: true }));
app.use('/api/auth', authLimit, authRoutes);
app.use('/api/trips', tripRoutes);
app.use(notFound);
app.use(errorHandler);
connectDB().then(() => app.listen(process.env.PORT || 5000, () => console.log(`API running on port ${process.env.PORT || 5000}`))).catch(error => { console.error('MongoDB connection failed', error.message); process.exit(1); });
