const crudRouter = require('./crudRouter');
const { Client, Case } = require('../database/models');

module.exports = crudRouter(Client, {
  name: 'Client',
  fields: ['name', 'county', 'householdSize', 'householdIncome'],
  include: [{ model: Case, as: 'cases' }],
});
