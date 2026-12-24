const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { isUuid } = require('../utils');

// Everything except the password and session hashes
const PUBLIC_COLUMNS =
  'id, name, email, role, is_blocked, last_login_at, token_version, created_at, updated_at';

const hashPassword = (password) => bcrypt.hash(password, 10);
const passwordMatches = (password, user) => bcrypt.compare(password, user.passwordHash);

const findUser = async (id, columns = PUBLIC_COLUMNS) =>
  isUuid(id) ? db.one(`select ${columns} from users where id = $1`, [id]) : null;

const createUser = async ({ name, email, password, role }) =>
  db.insert('users', {
    name: name.trim(),
    email: email.trim().toLowerCase(),
    passwordHash: await hashPassword(password),
    role,
  });

module.exports = { PUBLIC_COLUMNS, hashPassword, passwordMatches, findUser, createUser };
