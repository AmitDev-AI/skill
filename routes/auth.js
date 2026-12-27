const express = require('express');
const bcrypt = require('bcryptjs');
const { db } = require('../db');
const { validateSignup, validateLogin } = require('../lib/validate');
const { getUserWithSkills } = require('../lib/users');
const { rateLimit } = require('../middleware/rateLimit');
const requireAuth = require('../middleware/requireAuth');

const router = express.Router();

const SESSION_COOKIE = 'skillswap.sid';
const BCRYPT_ROUNDS = 10;

const signupLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: 'Too many accounts created from this address. Please try again later.',
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Too many login attempts. Please wait a few minutes and try again.',
});

router.post('/signup', signupLimiter, (req, res) => {
  const { values, errors } = validateSignup(req.body);
  if (errors.length) {
    return res.status(400).json({ error: errors[0], errors });
  }

  const existing = db.get('SELECT id FROM users WHERE email = ?', [values.email]);
  if (existing) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }

  const passwordHash = bcrypt.hashSync(values.password, BCRYPT_ROUNDS);

  let userId;
  try {
    const info = db.run(
      'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
      [values.name, values.email, passwordHash]
    );
    userId = Number(info.lastInsertRowid);
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    throw err;
  }

  req.session.userId = userId;
  res.status(201).json({ user: getUserWithSkills(userId, { includeEmail: true }) });
});

router.post('/login', loginLimiter, (req, res) => {
  const { values, errors } = validateLogin(req.body);
  if (errors.length) {
    return res.status(400).json({ error: errors[0], errors });
  }

  const row = db.get('SELECT id, password_hash FROM users WHERE email = ?', [values.email]);
  // Same message for unknown email and wrong password: no account enumeration.
  const ok = row ? bcrypt.compareSync(values.password, row.password_hash) : false;
  if (!ok) {
    return res.status(401).json({ error: 'Email or password is incorrect.' });
  }

  req.session.userId = row.id;
  res.json({ user: getUserWithSkills(row.id, { includeEmail: true }) });
});

router.post('/logout', (req, res, next) => {
  if (!req.session) return res.json({ ok: true });
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie(SESSION_COOKIE);
    res.json({ ok: true });
  });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: getUserWithSkills(req.userId, { includeEmail: true }) });
});

module.exports = router;
