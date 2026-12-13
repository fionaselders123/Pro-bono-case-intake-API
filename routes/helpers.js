// Small helpers shared by the route files.
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Reads a query value that must be a single string.
function queryString(req, key) {
  const value = req.query[key];
  if (value === undefined) return undefined;
  if (typeof value !== 'string') throw new HttpError(400, `${key} can only be given once`);
  return value;
}

function queryInt(req, key, fallback, max = 999999999) {
  const value = queryString(req, key);
  if (value === undefined) return fallback;
  if (!/^\d{1,9}$/.test(value) || Number(value) < 1 || Number(value) > max) {
    throw new HttpError(400, `${key} must be a whole number from 1 to ${max}`);
  }
  return Number(value);
}

async function paginate(Model, req, options = {}) {
  const page = queryInt(req, 'page', 1);
  const limit = queryInt(req, 'limit', 10, 100);
  const { rows, count } = await Model.findAndCountAll({
    ...options,
    order: [['id', 'ASC']],
    limit,
    offset: (page - 1) * limit,
    distinct: true,
  });
  return { data: rows, page, limit, total: count, totalPages: Math.ceil(count / limit) };
}

module.exports = { HttpError, queryString, queryInt, paginate };
