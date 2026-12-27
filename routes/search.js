const express = require('express');
const { db } = require('../db');
const { cleanString } = require('../lib/validate');
const { getSkillsFor, serializeUser } = require('../lib/users');
const requireAuth = require('../middleware/requireAuth');

const router = express.Router();

// Escape LIKE wildcards so a literal "%" does not match every student.
function likePattern(query) {
  const escaped = query.replace(/[\\%_]/g, '\\$&');
  return `%${escaped}%`;
}

router.get('/search', requireAuth, (req, res) => {
  const skill = cleanString(req.query.skill, 40);
  if (!skill) {
    return res.status(400).json({ error: 'Type a skill to search for.' });
  }

  const rows = db.all(
    `SELECT DISTINCT u.id, u.name, u.email, u.department, u.year, u.bio, u.created_at
       FROM users u
       JOIN user_skills us ON us.user_id = u.id
       JOIN skills s ON s.id = us.skill_id
      WHERE s.name LIKE ? ESCAPE '\\'
        AND u.id <> ?
      ORDER BY u.name COLLATE NOCASE ASC
      LIMIT 50`,
    [likePattern(skill), req.userId]
  );

  const results = rows.map((row) => serializeUser(row, getSkillsFor(row.id)));
  res.json({ query: skill, results });
});

module.exports = router;
