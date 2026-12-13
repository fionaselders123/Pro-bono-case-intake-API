// Rejects ids like "abc" or "-1" before they reach the database.
function validateId(req, res, next, id) {
  if (!/^[1-9]\d{0,8}$/.test(id)) {
    return res.status(400).json({ error: 'id must be a positive integer' });
  }
  next();
}

module.exports = validateId;
