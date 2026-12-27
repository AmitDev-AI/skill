// Attaches req.userId for logged-in sessions and rejects everyone else.
const { db } = require('../db');

function requireAuth(req, res, next) {
  const userId = req.session && req.session.userId;

  if (!userId) {
    return res.status(401).json({ error: 'Please log in to continue.' });
  }

  // Session survived an account deletion / database reset: treat as logged out.
  const row = db.get('SELECT id FROM users WHERE id = ?', [userId]);
  if (!row) {
    return req.session.destroy(() => res.status(401).json({ error: 'Please log in to continue.' }));
  }

  req.userId = row.id;
  next();
}

module.exports = requireAuth;
