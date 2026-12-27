require('dotenv').config();

const path = require('node:path');
const express = require('express');
const session = require('express-session');

const { db, driverName } = require('./db');
const authRoutes = require('./routes/auth');
const profileRoutes = require('./routes/profile');
const searchRoutes = require('./routes/search');
const matchesRoutes = require('./routes/matches');
const requestRoutes = require('./routes/requests');

const app = express();
const PORT = Number(process.env.PORT) || 3000;

if (!process.env.SESSION_SECRET) {
  console.warn('[warn] SESSION_SECRET is not set. Copy .env.example to .env and set a secret.');
}

app.disable('x-powered-by');
app.use(express.json({ limit: '32kb' }));

app.use(
  session({
    name: 'skillswap.sid',
    secret: process.env.SESSION_SECRET || 'skillswap-dev-secret-change-me',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: false, // set true behind HTTPS in production
      maxAge: 7 * 24 * 60 * 60 * 1000,
    },
  })
);

// API routes
app.use('/api', authRoutes);
app.use('/api', profileRoutes);
app.use('/api', searchRoutes);
app.use('/api', matchesRoutes);
app.use('/api', requestRoutes);

// Static frontend
const publicDir = path.join(__dirname, 'public');
app.use(express.static(publicDir));

// Unknown API route -> JSON 404 instead of the HTML shell.
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Not found.' });
});

// JSON error handler.
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body must be valid JSON.' });
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server.' });
});

const server = app.listen(PORT, () => {
  console.log(`SkillSwap running on http://localhost:${PORT}`);
  console.log(`[db] driver: ${driverName}`);
});

function shutdown() {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

module.exports = app;
