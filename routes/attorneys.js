const crudRouter = require('./crudRouter');
const { Attorney, Case } = require('../database/models');

module.exports = crudRouter(Attorney, {
  name: 'Attorney',
  fields: ['name', 'email', 'practiceArea', 'acceptingCases'],
  include: [{ model: Case, as: 'cases' }],
});
