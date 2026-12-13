const jwt = require('jsonwebtoken');
const { User } = require('../database/models');

const unauthorized = (res, message) => res.status(401).json({ error: message });

function signToken(user) {
  return jwt.sign({ sub: String(user.id), version: user.tokenVersion }, process.env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: '1h',
  });
}

// Requires a valid "Authorization: Bearer <token>" header and sets req.user.
async function authenticate(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) return unauthorized(res, 'Authentication token required');

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return unauthorized(res, 'Invalid or expired token');
  }

  // Look the user up each time so logout and deleted accounts take effect immediately.
  const user = await User.findByPk(payload.sub);
  if (!user || user.tokenVersion !== payload.version) return unauthorized(res, 'Invalid or expired token');

  req.user = user;
  next();
}

const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({ error: 'You do not have permission to do that' });
  }
  next();
};

module.exports = { signToken, authenticate, requireRole };
