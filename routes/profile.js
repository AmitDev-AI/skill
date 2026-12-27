const express = require('express');
const { db } = require('../db');
const { validateProfile } = require('../lib/validate');
const { normalizeSkillList, getOrCreateSkillId } = require('../lib/skills');
const { getUserWithSkills } = require('../lib/users');
const requireAuth = require('../middleware/requireAuth');

const router = express.Router();
const MAX_TAGS_PER_LIST = 20;

router.put('/profile', requireAuth, (req, res) => {
  const { values, errors } = validateProfile(req.body);

  const rawTeach = req.body ? req.body.teach : undefined;
  const rawLearn = req.body ? req.body.learn : undefined;
  if (rawTeach !== undefined && !Array.isArray(rawTeach)) errors.push('"teach" must be a list of skills.');
  if (rawLearn !== undefined && !Array.isArray(rawLearn)) errors.push('"learn" must be a list of skills.');

  const teach = normalizeSkillList(rawTeach || []);
  const learn = normalizeSkillList(rawLearn || []);
  if (teach.length > MAX_TAGS_PER_LIST) errors.push(`You can list up to ${MAX_TAGS_PER_LIST} teaching skills.`);
  if (learn.length > MAX_TAGS_PER_LIST) errors.push(`You can list up to ${MAX_TAGS_PER_LIST} learning skills.`);

  if (errors.length) {
    return res.status(400).json({ error: errors[0], errors });
  }

  // Full replace of the profile + its skill tags, in one transaction.
  db.tx(() => {
    db.run(
      'UPDATE users SET name = ?, department = ?, year = ?, bio = ? WHERE id = ?',
      [values.name, values.department, values.year, values.bio, req.userId]
    );

    db.run('DELETE FROM user_skills WHERE user_id = ?', [req.userId]);

    const insert = 'INSERT OR IGNORE INTO user_skills (user_id, skill_id, type) VALUES (?, ?, ?)';
    for (const name of teach) {
      db.run(insert, [req.userId, getOrCreateSkillId(db, name), 'teach']);
    }
    for (const name of learn) {
      db.run(insert, [req.userId, getOrCreateSkillId(db, name), 'learn']);
    }

    // Keep the skills dictionary tidy: drop tags nobody uses any more.
    db.run('DELETE FROM skills WHERE id NOT IN (SELECT DISTINCT skill_id FROM user_skills)');
  });

  res.json({ user: getUserWithSkills(req.userId, { includeEmail: true }) });
});

module.exports = router;
