const crudRouter = require('./crudRouter');
const { Attorney, Case } = require('../database/models');

module.exports = crudRouter(Attorney, {
  name: 'Attorney',
  fields: ['name', 'email', 'practiceArea', 'acceptingCases'],
  // Attorneys see only their own profile.
  scope: (user) => (user.role === 'staff' ? {} : { id: user.attorneyId }),
  include: () => [{ model: Case, as: 'cases' }],
  listQuery: (req, visible) => ({ where: visible }),
});
