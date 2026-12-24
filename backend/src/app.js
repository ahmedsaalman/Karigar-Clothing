require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const loadEnv = require('./config/env');
const errorHandler = require('./middleware/errorHandler');
const notFound = require('./middleware/notFound');

// ── Route imports ─────────────────────────────────────────────
const authRoutes = require('./routes/auth.routes');
const productRoutes = require('./routes/product.routes');
const orderRoutes = require('./routes/order.routes');
const discountRoutes = require('./routes/discount.routes');
const cartRoutes = require('./routes/cart.routes');
const adminRoutes = require('./routes/admin.routes');
const storeRoutes = require('./routes/store.routes');
const trackRoutes = require('./routes/track.routes');

const env = loadEnv();

const app = express();
app.set('trust proxy', 1);

// ── Core Middleware ───────────────────────────────────────────
app.use(compression());
app.use(
  helmet({
    crossOriginResourcePolicy: false,
  })
);
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || env.corsOrigins.includes(origin)) {
        return callback(null, true);
      }

      console.error(`🛑 CORS policy violation: Origin "${origin}" is not allowed. Allowed origins:`, env.corsOrigins);
      return callback(new Error('CORS policy violation'));
    },
    credentials: true,
  })
);
// Visit tracking has its own limit so browsing never uses up the shop's allowance
app.use('/api/track', trackRoutes);
app.use(
  rateLimit({
    windowMs: env.rateLimitWindowMs,
    max: env.rateLimitMax,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many requests' } },
  })
);
if (env.nodeEnv !== 'test') {
  app.use(morgan(env.isProd ? 'combined' : 'dev'));
}
app.use(cookieParser());
app.use(express.json({ limit: env.requestLimit }));
app.use(express.urlencoded({ extended: false }));
app.use(
  '/assets/photos',
  express.static(path.resolve(__dirname, '../../photos'), {
    maxAge: env.isProd ? '30d' : 0,
    immutable: env.isProd,
  })
);

// Images uploaded from the admin panel
app.use(
  '/uploads',
  express.static(path.resolve(__dirname, '../uploads'), {
    maxAge: env.isProd ? '30d' : 0,
    setHeaders: (res) => res.set('X-Content-Type-Options', 'nosniff'),
  })
);

// ── Health Check ──────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Libas Studio API is running', env: process.env.NODE_ENV });
});

// ── API Routes ────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/discounts', discountRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/store', storeRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFound);

// ── Global Error Handler ──────────────────────────────────────
app.use(errorHandler);

module.exports = app;
