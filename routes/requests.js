const express = require('express');
const { db } = require('../db');
const { cleanString } = require('../lib/validate');
const { getSkillsFor } = require('../lib/users');
const {
  SELECT_WITH_PEOPLE,
  serializeRequest,
  getRequestForViewer,
} = require('../lib/requests');
const requireAuth = require('../middleware/requireAuth');

const router = express.Router();

const hasSkill = (list, name) => list.some((s) => s.toLowerCase() === name.toLowerCase());
const displaySkill = (list, name) => list.find((s) => s.toLowerCase() === name.toLowerCase()) || name;

router.post('/requests', requireAuth, (req, res) => {
  const body = req.body || {};
  const toUser = Number(body.toUser);
  const giveSkill = cleanString(body.giveSkill, 40);
  const getSkill = cleanString(body.getSkill, 40);
  const message = cleanString(body.message, 500);

  if (!Number.isInteger(toUser) || toUser <= 0) {
    return res.status(400).json({ error: 'Choose who you want to swap with.' });
  }
  if (toUser === req.userId) {
    return res.status(400).json({ error: 'You cannot send a swap request to yourself.' });
  }
  if (!giveSkill || !getSkill) {
    return res.status(400).json({ error: 'Choose a skill to teach and a skill to learn.' });
  }

  const target = db.get('SELECT id, name FROM users WHERE id = ?', [toUser]);
  if (!target) {
    return res.status(404).json({ error: 'That student no longer exists.' });
  }

  const mySkills = getSkillsFor(req.userId);
  const theirSkills = getSkillsFor(toUser);

  if (!hasSkill(mySkills.teach, giveSkill)) {
    return res.status(400).json({ error: 'You can only offer a skill you have listed under "I can teach".' });
  }
  if (!hasSkill(theirSkills.teach, getSkill)) {
    return res.status(400).json({ error: `${target.name} does not teach "${getSkill}".` });
  }

  // Any pending request between the two people (either direction) blocks a duplicate.
  const existing = db.get(
    `SELECT id FROM requests
      WHERE status = 'pending'
        AND ((from_user = ? AND to_user = ?) OR (from_user = ? AND to_user = ?))`,
    [req.userId, toUser, toUser, req.userId]
  );
  if (existing) {
    return res.status(409).json({ error: `You already have a pending swap with ${target.name}.` });
  }

  const info = db.run(
    `INSERT INTO requests (from_user, to_user, give_skill, get_skill, message)
     VALUES (?, ?, ?, ?, ?)`,
    [
      req.userId,
      toUser,
      displaySkill(mySkills.teach, giveSkill),
      displaySkill(theirSkills.teach, getSkill),
      message,
    ]
  );

  res.status(201).json({ request: getRequestForViewer(Number(info.lastInsertRowid), req.userId) });
});

router.get('/requests', requireAuth, (req, res) => {
  const rows = db.all(
    `${SELECT_WITH_PEOPLE}
      WHERE r.from_user = ? OR r.to_user = ?
      ORDER BY (r.status = 'pending') DESC, r.created_at DESC, r.id DESC`,
    [req.userId, req.userId]
  );

  const received = [];
  const sent = [];
  for (const row of rows) {
    const item = serializeRequest(row, req.userId);
    if (item.direction === 'received') received.push(item);
    else sent.push(item);
  }

  res.json({
    received,
    sent,
    pendingReceived: received.filter((r) => r.status === 'pending').length,
  });
});

router.patch('/requests/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const action = req.body ? req.body.action : '';
  const allowed = ['accept', 'reject', 'cancel'];

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid request id.' });
  }
  if (!allowed.includes(action)) {
    return res.status(400).json({ error: 'Action must be accept, reject or cancel.' });
  }

  const row = db.get('SELECT * FROM requests WHERE id = ?', [id]);
  if (!row || (row.from_user !== req.userId && row.to_user !== req.userId)) {
    return res.status(404).json({ error: 'Request not found.' });
  }

  if (action === 'cancel') {
    if (row.from_user !== req.userId) {
      return res.status(403).json({ error: 'Only the sender can cancel a request.' });
    }
  } else if (row.to_user !== req.userId) {
    return res.status(403).json({ error: `Only the receiver can ${action} a request.` });
  }

  if (row.status !== 'pending') {
    return res.status(409).json({ error: `This request was already ${row.status}.` });
  }

  const status = action === 'accept' ? 'accepted' : action === 'reject' ? 'rejected' : 'cancelled';

  // Guard against double-clicks racing each other: only one update can win.
  const info = db.run(
    `UPDATE requests
        SET status = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
      WHERE id = ? AND status = 'pending'`,
    [status, id]
  );
  if (info.changes === 0) {
    return res.status(409).json({ error: 'This request is no longer pending.' });
  }

  res.json({ request: getRequestForViewer(id, req.userId) });
});

module.exports = router;
