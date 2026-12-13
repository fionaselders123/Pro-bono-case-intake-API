const express = require('express');
const validateId = require('../middleware/validateId');

// Builds the five CRUD routes shared by all three resources.
// `fields` lists what a request body is allowed to set.
function crudRouter(Model, { name, fields, include = [] }) {
  const router = express.Router();
  router.param('id', validateId);

  const pick = (body = {}) =>
    Object.fromEntries(fields.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));
  const notFound = (res) => res.status(404).json({ error: `${name} not found` });

  router.get('/', async (req, res) => {
    res.json(await Model.findAll({ order: [['id', 'ASC']] }));
  });

  router.get('/:id', async (req, res) => {
    const record = await Model.findByPk(req.params.id, { include });
    if (!record) return notFound(res);
    res.json(record);
  });

  router.post('/', async (req, res) => {
    const record = await Model.create(pick(req.body));
    res.status(201).json(record);
  });

  router.put('/:id', async (req, res) => {
    const record = await Model.findByPk(req.params.id);
    if (!record) return notFound(res);
    await record.update(pick(req.body));
    res.json(record);
  });

  router.delete('/:id', async (req, res) => {
    const deleted = await Model.destroy({ where: { id: req.params.id } });
    if (!deleted) return notFound(res);
    res.status(204).end();
  });

  return router;
}

module.exports = crudRouter;
