// Small, dependency-free input validation helpers.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function asString(value) {
  return typeof value === 'string' ? value : '';
}

// Trim + cap length so nobody can store a megabyte of text.
function cleanString(value, maxLength) {
  return asString(value).trim().slice(0, maxLength);
}

function cleanEmail(value) {
  return asString(value).trim().toLowerCase().slice(0, 254);
}

function validateSignup(body = {}) {
  const name = cleanString(body.name, 60);
  const email = cleanEmail(body.email);
  const password = asString(body.password);

  const errors = [];
  if (name.length < 2) errors.push('Name must be at least 2 characters.');
  if (name.length > 60) errors.push('Name must be 60 characters or fewer.');
  if (!EMAIL_RE.test(email)) errors.push('Enter a valid email address.');
  if (password.length < 8) errors.push('Password must be at least 8 characters.');
  if (password.length > 200) errors.push('Password must be 200 characters or fewer.');

  return { values: { name, email, password }, errors };
}

function validateLogin(body = {}) {
  const email = cleanEmail(body.email);
  const password = asString(body.password);
  const errors = [];
  if (!email) errors.push('Email is required.');
  if (!password) errors.push('Password is required.');
  return { values: { email, password }, errors };
}

function validateProfile(body = {}) {
  const name = cleanString(body.name, 60);
  const department = cleanString(body.department, 80);
  const year = cleanString(body.year, 40);
  const bio = cleanString(body.bio, 500);

  const errors = [];
  if (name.length < 2) errors.push('Name must be at least 2 characters.');

  return { values: { name, department, year, bio }, errors };
}

module.exports = {
  EMAIL_RE,
  cleanString,
  cleanEmail,
  validateSignup,
  validateLogin,
  validateProfile,
};
