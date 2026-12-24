const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const db = require('../config/db');
const { createUser, findUser, hashPassword, passwordMatches } = require('../services/users');
const loadEnv = require('../config/env');
const { isUuid } = require('../utils');

const env = loadEnv();

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const signAccessToken = (user) =>
  jwt.sign({ id: user._id, role: user.role, version: user.tokenVersion }, env.jwtSecret, {
    expiresIn: env.jwtExpire,
  });

const signRefreshToken = (user, nonce) =>
  jwt.sign({ id: user._id, nonce, version: user.tokenVersion }, env.jwtRefreshSecret, {
    expiresIn: env.jwtRefreshExpire,
  });

const getCookieOptions = (maxAgeMs) => {
  return {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? 'none' : 'lax',
    maxAge: maxAgeMs,
  };
};

const toMilliseconds = (duration) => {
  if (duration.endsWith('d')) return Number(duration.slice(0, -1)) * 24 * 60 * 60 * 1000;
  if (duration.endsWith('h')) return Number(duration.slice(0, -1)) * 60 * 60 * 1000;
  if (duration.endsWith('m')) return Number(duration.slice(0, -1)) * 60 * 1000;
  return 7 * 24 * 60 * 60 * 1000;
};

// Signs in this device and stores any other changes to the user
const startSession = async (res, user, changes = {}) => {
  const nonce = crypto.randomUUID();
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user, nonce);

  await db.update('users', user._id, { ...changes, refreshTokenHash: hashToken(refreshToken) });

  res.cookie(
    env.accessTokenCookieName,
    accessToken,
    getCookieOptions(toMilliseconds(env.jwtExpire))
  );
  res.cookie(
    env.refreshTokenCookieName,
    refreshToken,
    getCookieOptions(toMilliseconds(env.jwtRefreshExpire))
  );

  return accessToken;
};

const clearAuthCookies = (res) => {
  res.clearCookie(env.accessTokenCookieName, getCookieOptions(0));
  res.clearCookie(env.refreshTokenCookieName, getCookieOptions(0));
};

// ── POST /api/auth/register ──────────────────────────────────
const register = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { name, email, password, roleSecret } = req.body;
    let role = 'customer';

    // Check if roleSecret matches system admin secret
    if (roleSecret && env.adminSecret && roleSecret === env.adminSecret) {
      role = 'admin';
    }

    // Check if email already in use
    const existing = await db.one('select id from users where email = $1', [email]);
    if (existing) {
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }

    const user = await createUser({ name, email, password, role });
    const accessToken = await startSession(res, user);

    res.status(201).json({
      success: true,
      token: accessToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ── POST /api/auth/login ─────────────────────────────────────
const login = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const { email, password } = req.body;
    const identifier = (email || '').trim().toLowerCase();

    const user = await db.one('select * from users where email = $1', [identifier]);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const isMatch = await passwordMatches(password, user);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    if (user.isBlocked) {
      return res.status(403).json({ success: false, message: 'This account has been blocked' });
    }

    const accessToken = await startSession(res, user, { lastLoginAt: new Date() });

    res.json({
      success: true,
      token: accessToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

const refreshToken = async (req, res, next) => {
  try {
    const token = req.cookies?.[env.refreshTokenCookieName];
    if (!token) {
      return res.status(401).json({ success: false, message: 'Missing refresh token' });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, env.jwtRefreshSecret);
    } catch {
      clearAuthCookies(res);
      return res.status(401).json({ success: false, message: 'Invalid refresh token' });
    }

    const user = await findUser(decoded.id, '*');
    if (!user || !user.refreshTokenHash) {
      clearAuthCookies(res);
      return res.status(401).json({ success: false, message: 'Session expired' });
    }

    const incomingHash = hashToken(token);
    const storedBuffer = Buffer.from(user.refreshTokenHash, 'hex');
    const incomingBuffer = Buffer.from(incomingHash, 'hex');
    const hashesMatch =
      storedBuffer.length === incomingBuffer.length &&
      crypto.timingSafeEqual(storedBuffer, incomingBuffer);

    if (!hashesMatch || user.tokenVersion !== decoded.version) {
      await db.update('users', user._id, { refreshTokenHash: null });
      clearAuthCookies(res);
      return res.status(401).json({ success: false, message: 'Session invalidated' });
    }

    const accessToken = await startSession(res, user);
    res.json({ success: true, token: accessToken });
  } catch (error) {
    next(error);
  }
};

const logout = async (req, res, next) => {
  try {
    const token = req.cookies?.[env.refreshTokenCookieName];
    if (token) {
      const decoded = jwt.decode(token);
      if (isUuid(decoded?.id)) {
        await db.update('users', decoded.id, { refreshTokenHash: null });
      }
    }

    clearAuthCookies(res);
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (error) {
    next(error);
  }
};

const logoutAll = async (req, res, next) => {
  try {
    await db.update('users', req.user._id, {
      tokenVersion: req.user.tokenVersion + 1,
      refreshTokenHash: null,
    });

    clearAuthCookies(res);
    res.json({ success: true, message: 'Logged out from all sessions' });
  } catch (error) {
    next(error);
  }
};

// ── PUT /api/auth/password ───────────────────────────────────
// Signs out every other device and keeps this one signed in.
const changePassword = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, errors: errors.array() });
    }

    const user = await findUser(req.user._id, '*');
    if (!(await passwordMatches(req.body.currentPassword, user))) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect' });
    }

    user.tokenVersion += 1;
    const accessToken = await startSession(res, user, {
      passwordHash: await hashPassword(req.body.newPassword),
      tokenVersion: user.tokenVersion,
    });
    res.json({ success: true, token: accessToken });
  } catch (error) {
    next(error);
  }
};

// ── GET /api/auth/me ─────────────────────────────────────────
const getMe = async (req, res) => {
  // req.user is already set by the protect middleware
  res.json({
    success: true,
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
    },
  });
};

module.exports = { register, login, refreshToken, logout, logoutAll, changePassword, getMe };
