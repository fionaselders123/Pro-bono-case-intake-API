const express = require('express');
const { Op } = require('sequelize');
const validateId = require('../middleware/validateId');
const { authenticate, requireRole } = require('../middleware/auth');
const { HttpError, paginate } = require('./helpers');

// Builds the CRUD routes shared by all three resources.
//   fields         what a request body is allowed to set
//   scope          limits which rows the current user can see
//   include        related records returned with a single item
//   listQuery      extra filters for the list endpoint
//   attorneyFields fields an attorney may update (none means staff only)
//   beforeSave     extra rules checked before create and update
function crudRouter(Model, {
  name,
  fields,
  scope,
  include = () => [],
  listQuery = () => ({}),
  attorneyFields = [],
  beforeSave = async () => {},
  extraRoutes,
}) {
  const router = express.Router();
  router.use(authenticate);
  if (extraRoutes) extraRoutes(router); // must come before "/:id"
  router.param('id', validateId);

  const pick = (body = {}) =>
    Object.fromEntries(fields.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));

  // Records outside the user's scope look the same as records that do not exist.
  const findVisible = async (req, options = {}) => {
    const record = await Model.findOne({
      ...options,
      where: { [Op.and]: [{ id: req.params.id }, scope(req.user)] },
    });
    if (!record) throw new HttpError(404, `${name} not found`);
    return record;
  };

  router.get('/', async (req, res) => {
    res.json(await paginate(Model, req, listQuery(req, scope(req.user))));
  });

  router.get('/:id', async (req, res) => {
    res.json(await findVisible(req, { include: include(req.user) }));
  });

  router.post('/', requireRole('staff'), async (req, res) => {
    const data = pick(req.body);
    await beforeSave(data);
    res.status(201).json(await Model.create(data));
  });

  router.put('/:id', async (req, res) => {
    if (req.user.role !== 'staff' && attorneyFields.length === 0) {
      throw new HttpError(403, 'You do not have permission to do that');
    }
    const record = await findVisible(req);

    const data = pick(req.body);
    if (req.user.role !== 'staff') {
      const blocked = Object.keys(data).filter((f) => !attorneyFields.includes(f));
      if (blocked.length) throw new HttpError(403, `Attorneys cannot change: ${blocked.join(', ')}`);
    }
    await beforeSave(data, record);
    res.json(await record.update(data));
  });

  router.delete('/:id', requireRole('staff'), async (req, res) => {
    const deleted = await Model.destroy({ where: { id: req.params.id } });
    if (!deleted) throw new HttpError(404, `${name} not found`);
    res.status(204).end();
  });

  return router;
}

module.exports = crudRouter;
