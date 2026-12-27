// npm run seed — resets the demo students and their sample requests.
// Your own accounts (any email not listed below) are left untouched.
require('dotenv').config();

const bcrypt = require('bcryptjs');
const { db } = require('./db');
const { getOrCreateSkillId } = require('./lib/skills');

const DEMO_PASSWORD = 'demo1234';

const STUDENTS = [
  {
    name: 'Priya Sharma',
    email: 'priya@campus.edu',
    department: 'Computer Science',
    year: 'Year 3',
    bio: 'Third-year CS student. I break things in Python by day and fix them by night. Want to get better at design and video.',
    teach: ['Python', 'Web Development'],
    learn: ['UI/UX Design', 'Video Editing'],
  },
  {
    name: 'Marcus Lee',
    email: 'marcus@campus.edu',
    department: 'Visual Communication',
    year: 'Year 2',
    bio: 'Design nerd. I can walk you through Figma, wireframes and colour systems — in exchange, teach me to code.',
    teach: ['UI/UX Design', 'Figma'],
    learn: ['Python', 'Public Speaking'],
  },
  {
    name: 'Aisha Khan',
    email: 'aisha@campus.edu',
    department: 'Film & Media',
    year: 'Year 4',
    bio: 'I edit short films and shoot on a beat-up DSLR that still works. Learning Figma so my posters stop looking like Word docs.',
    teach: ['Video Editing', 'Photography'],
    learn: ['Figma', 'Arduino'],
  },
  {
    name: 'Diego Alvarez',
    email: 'diego@campus.edu',
    department: 'Mechatronics',
    year: 'Year 2',
    bio: 'Arduino tinkerer. My desk is 60% jumper wires. I want to learn to edit the videos I take of my robots failing.',
    teach: ['Arduino', 'Python'],
    learn: ['Video Editing', 'Public Speaking'],
  },
  {
    name: 'Emma Novak',
    email: 'emma@campus.edu',
    department: 'Business Administration',
    year: 'Year 1',
    bio: 'Debate club captain. I can help you present without panic. Trying to build my first portfolio website.',
    teach: ['Public Speaking', 'Figma'],
    learn: ['Web Development', 'Photography'],
  },
  {
    name: "Liam O'Connor",
    email: 'liam@campus.edu',
    department: 'Software Engineering',
    year: 'Year 3',
    bio: 'Full-stack dev who spends too long on CSS. Happy to teach web basics; curious about hardware and design.',
    teach: ['Web Development', 'Python'],
    learn: ['Arduino', 'UI/UX Design'],
  },
  {
    name: 'Sofia Rossi',
    email: 'sofia@campus.edu',
    department: 'Fine Arts',
    year: 'Year 4',
    bio: 'Photographer and part-time video editor. I trade camera lessons for help with my portfolio site.',
    teach: ['Photography', 'Video Editing'],
    learn: ['Web Development', 'Public Speaking'],
  },
];

const REQUESTS = [
  {
    from: 'priya@campus.edu',
    to: 'marcus@campus.edu',
    giveSkill: 'Python',
    getSkill: 'UI/UX Design',
    message: 'Hey Marcus! Could you look at my portfolio layout? I can get you comfortable with Python in a few sessions.',
    status: 'pending',
    ageDays: 1,
  },
  {
    from: 'aisha@campus.edu',
    to: 'priya@campus.edu',
    giveSkill: 'Video Editing',
    getSkill: 'Python',
    message: 'I can show you Premiere Pro and colour grading. Teach me loops and functions?',
    status: 'accepted',
    ageDays: 5,
  },
  {
    from: 'emma@campus.edu',
    to: 'aisha@campus.edu',
    giveSkill: 'Figma',
    getSkill: 'Photography',
    message: 'Could you show me camera basics? I can walk you through Figma components in return.',
    status: 'rejected',
    ageDays: 8,
  },
];

function run() {
  const passwordHash = bcrypt.hashSync(DEMO_PASSWORD, 10);

  db.tx(() => {
    // Delete only the demo accounts; cascade removes their skills and requests.
    for (const student of STUDENTS) {
      const existing = db.get('SELECT id FROM users WHERE email = ?', [student.email]);
      if (existing) db.run('DELETE FROM users WHERE id = ?', [existing.id]);
    }

    const ids = new Map();

    for (const student of STUDENTS) {
      const info = db.run(
        `INSERT INTO users (name, email, password_hash, department, year, bio)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [student.name, student.email, passwordHash, student.department, student.year, student.bio]
      );
      const userId = Number(info.lastInsertRowid);
      ids.set(student.email, userId);

      for (const [type, skills] of [
        ['teach', student.teach],
        ['learn', student.learn],
      ]) {
        for (const skill of skills) {
          db.run('INSERT OR IGNORE INTO user_skills (user_id, skill_id, type) VALUES (?, ?, ?)', [
            userId,
            getOrCreateSkillId(db, skill),
            type,
          ]);
        }
      }
    }

    for (const request of REQUESTS) {
      const fromId = ids.get(request.from);
      const toId = ids.get(request.to);
      if (!fromId || !toId) continue;

      db.run(
        `INSERT INTO requests
           (from_user, to_user, give_skill, get_skill, message, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?,
                 strftime('%Y-%m-%dT%H:%M:%fZ', 'now', ?),
                 strftime('%Y-%m-%dT%H:%M:%fZ', 'now', ?))`,
        [
          fromId,
          toId,
          request.giveSkill,
          request.getSkill,
          request.message,
          request.status,
          `-${request.ageDays} days`,
          `-${request.ageDays} days`,
        ]
      );
    }

    // Remove skills that no longer belong to anybody.
    db.run('DELETE FROM skills WHERE id NOT IN (SELECT DISTINCT skill_id FROM user_skills)');
  });

  console.log(`\nSeeded ${STUDENTS.length} demo students and ${REQUESTS.length} sample requests.`);
  console.log(`Password for every demo account: ${DEMO_PASSWORD}\n`);
  for (const student of STUDENTS) {
    console.log(`  ${student.email.padEnd(22)} ${student.name.padEnd(16)} teaches ${student.teach.join(', ')}`);
  }
  console.log('\nStart the app with: npm start   (http://localhost:3000)\n');
}

try {
  run();
} finally {
  db.close();
}
