const { Op, literal } = require('sequelize');
const crudRouter = require('./crudRouter');
const { queryString } = require('./helpers');
const { Client, Case } = require('../database/models');

// Attorneys see only clients who have a case assigned to them.
function scope(user) {
  if (user.role === 'staff') return {};
  const attorneyId = Number(user.attorneyId);
  return { id: { [Op.in]: literal(`(SELECT "clientId" FROM "Cases" WHERE "attorneyId" = ${attorneyId})`) } };
}

module.exports = crudRouter(Client, {
  name: 'Client',
  fields: ['name', 'county', 'householdSize', 'householdIncome'],
  scope,
  // An attorney must not see the client's cases that belong to other attorneys.
  include: (user) => [{
    model: Case,
    as: 'cases',
    required: false,
    where: user.role === 'staff' ? {} : { attorneyId: user.attorneyId },
  }],
  listQuery: (req, visible) => {
    const county = queryString(req, 'county');
    return { where: { [Op.and]: [visible, county ? { county } : {}] } };
  },
});
