// Shared user serialization so the API never leaks password hashes.
const { db } = require('../db');

function getSkillsFor(userId) {
  const rows = db.all(
    `SELECT skills.name, user_skills.type
       FROM user_skills
       JOIN skills ON skills.id = user_skills.skill_id
      WHERE user_skills.user_id = ?
      ORDER BY skills.name COLLATE NOCASE ASC`,
    [userId]
  );

  const teach = [];
  const learn = [];
  for (const row of rows) {
    if (row.type === 'teach') teach.push(row.name);
    else if (row.type === 'learn') learn.push(row.name);
  }
  return { teach, learn };
}

// Public shape of a user: id, name, department, year, bio, skills (+ email only when asked).
function serializeUser(row, skills, { includeEmail = false } = {}) {
  if (!row) return null;
  const user = {
    id: row.id,
    name: row.name,
    department: row.department,
    year: row.year,
    bio: row.bio,
    createdAt: row.created_at,
    teach: skills.teach,
    learn: skills.learn,
  };
  if (includeEmail) user.email = row.email;
  return user;
}

function getUserRow(userId) {
  return db.get(
    'SELECT id, name, email, department, year, bio, created_at FROM users WHERE id = ?',
    [userId]
  );
}

function getUserWithSkills(userId, options) {
  const row = getUserRow(userId);
  if (!row) return null;
  return serializeUser(row, getSkillsFor(userId), options);
}

module.exports = { getSkillsFor, serializeUser, getUserRow, getUserWithSkills };
