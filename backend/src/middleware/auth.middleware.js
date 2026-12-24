const jwt = require('jsonwebtoken');
const User = require('../models/User');
const loadEnv = require('../config/env');

const env = loadEnv();

// ── Protect: verify JWT and attach user to request ──────────
const protect = async (req, res, next) => {
  let token;

  // Check for Bearer token in Authorization header
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer ')
  ) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies && req.cookies[env.accessTokenCookieName]) {
    token = req.cookies[env.accessTokenCookieName];
  }

  if (!token) {
    return res.status(401).json({ success: false, message: 'Not authorized, no token' });
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    // Attach user to request (without password)
    req.user = await User.findById(decoded.id).select('-password');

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

// ── Admin only ───────────────────────────────────────────────
const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    return next();
  }
  res.status(403).json({ success: false, message: 'Access denied: admin only' });
};

module.exports = { protect, adminOnly };
