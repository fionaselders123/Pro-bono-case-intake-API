const { HttpError } = require('../routes/helpers');

function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message });
  }
  if (err.name === 'SequelizeValidationError' || err.name === 'SequelizeUniqueConstraintError') {
    return res.status(400).json({ error: 'Validation failed', details: err.errors.map((e) => e.message) });
  }
  if (err.name === 'SequelizeForeignKeyConstraintError') {
    return res.status(400).json({ error: 'clientId or attorneyId does not match an existing record' });
  }
  // PostgreSQL class 22 errors: a value is too long or out of range.
  if (err.name === 'SequelizeDatabaseError' && err.original?.code?.startsWith('22')) {
    return res.status(400).json({ error: 'A value is invalid, too long, or out of range' });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body is not valid JSON' });
  }
  if (err.name && err.name.startsWith('SequelizeConnection')) {
    console.error(err);
    return res.status(503).json({ error: 'Database is unavailable' });
  }
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
}

module.exports = errorHandler;
