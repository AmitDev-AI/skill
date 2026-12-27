const express = require('express');
const { db } = require('../db');
const { getSkillsFor, serializeUser } = require('../lib/users');
const { scoreMatch } = require('../lib/match');
const requireAuth = require('../middleware/requireAuth');

const router = express.Router();

router.get('/matches', requireAuth, (req, res) => {
  const me = getSkillsFor(req.userId);

  const others = db.all(
    `SELECT id, name, email, department, year, bio, created_at
       FROM users
      WHERE id <> ?
      ORDER BY name COLLATE NOCASE ASC`,
    [req.userId]
  );

  const matches = [];
  for (const row of others) {
    const theirSkills = getSkillsFor(row.id);
    const result = scoreMatch(me, theirSkills);
    if (result.score === 0) continue; // hide non-matches

    matches.push({
      ...serializeUser(row, theirSkills),
      score: result.score,
      label: result.label,
      perfect: result.perfect,
      explanation: result.explanation,
      theyTeachYouWant: result.theyTeachYouWant,
      youTeachTheyWant: result.youTeachTheyWant,
    });
  }

  matches.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  res.json({ matches, mySkills: me });
});

module.exports = router;
