// Request helpers shared by the request routes.
const { db } = require('../db');

const SELECT_WITH_PEOPLE = `
  SELECT r.*,
         sender.name  AS from_name,
         sender.email AS from_email,
         sender.department AS from_department,
         receiver.name  AS to_name,
         receiver.email AS to_email,
         receiver.department AS to_department
    FROM requests r
    JOIN users sender   ON sender.id = r.from_user
    JOIN users receiver ON receiver.id = r.to_user
`;

function serializeRequest(row, viewerId) {
  const isSender = row.from_user === viewerId;
  const otherName = isSender ? row.to_name : row.from_name;
  const otherId = isSender ? row.to_user : row.from_user;
  const otherDepartment = isSender ? row.to_department : row.from_department;
  // Contact details are only shared after a request is accepted.
  const otherEmail = row.status === 'accepted' ? (isSender ? row.to_email : row.from_email) : null;

  return {
    id: row.id,
    direction: isSender ? 'sent' : 'received',
    fromUser: { id: row.from_user, name: row.from_name },
    toUser: { id: row.to_user, name: row.to_name },
    otherUser: { id: otherId, name: otherName, department: otherDepartment, email: otherEmail },
    giveSkill: row.give_skill,
    getSkill: row.get_skill,
    message: row.message,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function getRequestForViewer(id, viewerId) {
  const row = db.get(
    `${SELECT_WITH_PEOPLE}
      WHERE r.id = ? AND (r.from_user = ? OR r.to_user = ?)`,
    [id, viewerId, viewerId]
  );
  return row ? serializeRequest(row, viewerId) : null;
}

module.exports = { SELECT_WITH_PEOPLE, serializeRequest, getRequestForViewer }; 
