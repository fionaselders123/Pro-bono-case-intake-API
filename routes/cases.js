const crudRouter = require('./crudRouter');
const { Case, Client, Attorney } = require('../database/models');

module.exports = crudRouter(Case, {
  name: 'Case',
  fields: ['caseType', 'status', 'notes', 'dateOpened', 'dateClosed', 'clientId', 'attorneyId'],
  include: [{ model: Client, as: 'client' }, { model: Attorney, as: 'attorney' }],
});
