// Skill tag helpers: trimming, case-insensitive de-duplication, and DB upserts.

const MAX_SKILL_LENGTH = 40;

// Turn [" Python ", "python", "UI/UX"] into ["Python", "UI/UX"].
// The first spelling wins so users keep the casing they typed.
function normalizeSkillList(input) {
  if (!Array.isArray(input)) return [];
  const seen = new Set();
  const result = [];

  for (const item of input) {
    if (typeof item !== 'string') continue;
    let name = item.trim().replace(/\s+/g, ' ').slice(0, MAX_SKILL_LENGTH);
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(name);
  }

  return result;
}

// Returns the skill id, inserting the skill name if it is new.
function getOrCreateSkillId(db, name) {
  const existing = db.get('SELECT id FROM skills WHERE name = ?', [name]);
  if (existing) return existing.id;

  try {
    const info = db.run('INSERT INTO skills (name) VALUES (?)', [name]);
    return Number(info.lastInsertRowid);
  } catch (err) {
    // Another request inserted the same skill in between: just read it back.
    const row = db.get('SELECT id FROM skills WHERE name = ?', [name]);
    if (row) return row.id;
    throw err;
  }
}

module.exports = { MAX_SKILL_LENGTH, normalizeSkillList, getOrCreateSkillId };
