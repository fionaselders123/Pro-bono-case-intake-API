const { Op } = require('sequelize');
const crudRouter = require('./crudRouter');
const { requireRole } = require('../middleware/auth');
const { HttpError, queryString, queryInt } = require('./helpers');
const { sequelize, Case, Client, Attorney } = require('../database/models');

const scope = (user) => (user.role === 'staff' ? {} : { attorneyId: user.attorneyId });

// GET /api/cases?status=&caseType=&attorneyId=&county=&q=
function listQuery(req, visible) {
  const filters = [visible];

  for (const [key, allowed] of [['status', Case.STATUSES], ['caseType', Case.CASE_TYPES]]) {
    const value = queryString(req, key);
    if (value === undefined) continue;
    if (!allowed.includes(value)) throw new HttpError(400, `${key} must be one of: ${allowed.join(', ')}`);
    filters.push({ [key]: value });
  }

  const attorneyId = queryInt(req, 'attorneyId');
  if (attorneyId) filters.push({ attorneyId });

  const q = queryString(req, 'q');
  if (q) {
    // PostgreSQL needs ILIKE to ignore case; SQLite's LIKE already does.
    const like = sequelize.getDialect() === 'postgres' ? Op.iLike : Op.like;
    filters.push({ notes: { [like]: `%${q}%` } });
  }

  const county = queryString(req, 'county');
  const include = county ? [{ model: Client, as: 'client', where: { county } }] : [];

  return { where: { [Op.and]: filters }, include };
}

// An attorney who is not accepting cases cannot be given a new one.
async function checkAssignment(data, existing) {
  if (data.attorneyId === undefined || data.attorneyId === null) return;
  if (existing && Number(data.attorneyId) === existing.attorneyId) return;
  if (!/^[1-9]\d{0,8}$/.test(String(data.attorneyId))) return; // model validation reports this
  const attorney = await Attorney.findByPk(data.attorneyId);
  if (attorney && !attorney.acceptingCases) {
    throw new HttpError(409, 'That attorney is not accepting new cases');
  }
}

// GET /api/cases/summary?county=&maxIncome=  (staff only)
function summaryRoute(router) {
  router.get('/summary', requireRole('staff'), async (req, res) => {
    const county = queryString(req, 'county');
    const maxIncome = queryInt(req, 'maxIncome');
    const where = {};
    if (county) where.county = county;
    if (maxIncome) where.householdIncome = { [Op.lte]: maxIncome };

    const cases = await Case.findAll({ include: [{ model: Client, as: 'client', where }] });

    const today = new Date().toISOString().slice(0, 10);
    const totals = {};
    for (const item of cases) {
      const days = Math.max(0, (Date.parse(item.dateClosed || today) - Date.parse(item.dateOpened)) / 86400000);
      totals[item.caseType] ??= { count: 0, days: 0 };
      totals[item.caseType].count += 1;
      totals[item.caseType].days += days;
    }

    res.json({
      totalCases: cases.length,
      byType: Object.entries(totals).sort().map(([caseType, t]) => ({
        caseType,
        count: t.count,
        averageDaysOpen: Math.round(t.days / t.count),
      })),
    });
  });
}

module.exports = crudRouter(Case, {
  name: 'Case',
  fields: ['caseType', 'status', 'notes', 'dateOpened', 'dateClosed', 'clientId', 'attorneyId'],
  scope,
  include: () => [{ model: Client, as: 'client' }, { model: Attorney, as: 'attorney' }],
  listQuery,
  attorneyFields: ['status', 'notes', 'dateClosed'],
  beforeSave: checkAssignment,
  extraRoutes: summaryRoute,
});
