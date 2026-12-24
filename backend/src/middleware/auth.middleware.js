const jwt = require('jsonwebtoken');
const { findUser } = require('../services/users');
const loadEnv = require('../config/env');

const env = loadEnv();

const getToken = (req) =>
  req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.split(' ')[1]
    : req.cookies?.[env.accessTokenCookieName];

// ── Protect: verify JWT and attach user to request ──────────
const protect = async (req, res, next) => {
  const token = getToken(req);

  if (!token) {
    return res.status(401).json({ success: false, message: 'Not authorized, no token' });
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    // Attach user to request (without password)
    req.user = await findUser(decoded.id);

    if (!req.user) {
      return res.status(401).json({ success: false, message: 'User no longer exists' });
    }
    // tokenVersion changes on "log out everywhere", password change and blocking
    if (req.user.isBlocked || req.user.tokenVersion !== decoded.version) {
      return res.status(401).json({ success: false, message: 'Session is no longer valid' });
    }

    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Not authorized, token invalid' });
  }
};

// ── Guests welcome ───────────────────────────────────────────
// Without a token req.user stays empty. An expired token still gets a 401, so
// the website renews it and the order is saved to the customer's account.
const optionalAuth = (req, res, next) => (getToken(req) ? protect(req, res, next) : next());

// ── Admin only ───────────────────────────────────────────────
const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    return next();
  }
  res.status(403).json({ success: false, message: 'Access denied: admin only' });
};

module.exports = { protect, optionalAuth, adminOnly };
