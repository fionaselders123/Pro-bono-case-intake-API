const express = require('express');
const bcrypt = require('bcrypt');
const { rateLimit } = require('express-rate-limit');
const { signToken, authenticate } = require('../middleware/auth');
const { HttpError } = require('./helpers');
const { sequelize, User, Attorney } = require('../database/models');

const router = express.Router();

// Slows down password guessing.
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  skip: () => process.env.NODE_ENV === 'test',
  message: { error: 'Too many attempts. Try again in a few minutes.' },
});

const publicUser = (user) => ({ id: user.id, email: user.email, role: user.role, attorneyId: user.attorneyId });

function requireStrings(body = {}, keys) {
  const missing = keys.filter((k) => typeof body[k] !== 'string' || !body[k].trim());
  if (missing.length) throw new HttpError(400, `Required: ${missing.join(', ')}`);
}

// Public sign-up always creates an attorney. Any "role" in the body is ignored.
router.post('/register', limiter, async (req, res) => {
  requireStrings(req.body, ['name', 'email', 'password', 'practiceArea']);
  const { name, password, practiceArea } = req.body;
  const email = req.body.email.trim().toLowerCase();

  if (password.length < 8 || Buffer.byteLength(password) > 72) {
    throw new HttpError(400, 'password must be 8 to 72 characters');
  }
  // Never attach a new login to an existing profile, or anyone could claim its cases.
  if ((await User.findOne({ where: { email } })) || (await Attorney.findOne({ where: { email } }))) {
    throw new HttpError(409, 'That email is already in use');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await sequelize.transaction(async (transaction) => {
    const attorney = await Attorney.create({ name, email, practiceArea }, { transaction });
    return User.create({ email, passwordHash, role: 'attorney', attorneyId: attorney.id }, { transaction });
  });

  res.status(201).json({ user: publicUser(user), token: signToken(user) });
});

router.post('/login', limiter, async (req, res) => {
  requireStrings(req.body, ['email', 'password']);
  const user = await User.findOne({ where: { email: req.body.email.trim().toLowerCase() } });
  const ok = user && (await bcrypt.compare(req.body.password, user.passwordHash));
  if (!ok) throw new HttpError(401, 'Incorrect email or password');
  res.json({ user: publicUser(user), token: signToken(user) });
});

// Logs the user out everywhere by invalidating all of their tokens.
router.post('/logout', authenticate, async (req, res) => {
  await req.user.increment('tokenVersion');
  res.status(204).end();
});

router.get('/me', authenticate, (req, res) => res.json(publicUser(req.user)));

module.exports = router;
