process.env.NODE_ENV = 'test';

const request = require('supertest');
const app = require('../app');
const { sequelize, Client, Attorney, Case } = require('../database/models');

const client = { name: 'Test Client', county: 'Chatham', householdSize: 2, householdIncome: 20000 };
const attorney = { name: 'Test Attorney', email: 'test@example.org', practiceArea: 'Housing' };

beforeEach(async () => {
  await sequelize.sync({ force: true });
  await Client.create(client);
  await Attorney.create(attorney);
  await Case.create({ caseType: 'Housing', clientId: 1, attorneyId: 1 });
});

afterAll(() => sequelize.close());

const resources = [
  { path: 'clients', valid: { ...client, name: 'Second Client' }, change: { county: 'Bryan' } },
  { path: 'attorneys', valid: { ...attorney, email: 'second@example.org' }, change: { acceptingCases: false } },
  { path: 'cases', valid: { caseType: 'Family', clientId: 1 }, change: { status: 'open' } },
];

describe.each(resources)('/api/$path', ({ path, valid, change }) => {
  const url = `/api/${path}`;

  test('lists and fetches records', async () => {
    const list = await request(app).get(url);
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(1);

    const one = await request(app).get(`${url}/1`);
    expect(one.status).toBe(200);
    expect(one.body.id).toBe(1);
  });

  test('creates a record', async () => {
    const res = await request(app).post(url).send(valid);
    expect(res.status).toBe(201);
    expect(res.body.id).toBe(2);
  });

  test('updates a record', async () => {
    const res = await request(app).put(`${url}/1`).send(change);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject(change);
  });

  test('deletes a record', async () => {
    expect((await request(app).delete(`${url}/1`)).status).toBe(204);
    expect((await request(app).get(`${url}/1`)).status).toBe(404);
  });

  test('returns 400 for a missing body', async () => {
    const res = await request(app).post(url);
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Validation failed');
  });

  test('returns 400 for a bad id and 404 for an unknown id', async () => {
    expect((await request(app).get(`${url}/abc`)).status).toBe(400);
    expect((await request(app).put(`${url}/999`).send(change)).status).toBe(404);
    expect((await request(app).delete(`${url}/999`)).status).toBe(404);
  });
});

describe('relationships and constraints', () => {
  test('rejects a case for a client that does not exist', async () => {
    const res = await request(app).post('/api/cases').send({ caseType: 'Family', clientId: 999 });
    expect(res.status).toBe(400);
  });

  test('deleting a client removes their cases', async () => {
    await request(app).delete('/api/clients/1');
    expect(await Case.count()).toBe(0);
  });

  test('deleting an attorney leaves the case unassigned', async () => {
    await request(app).delete('/api/attorneys/1');
    expect((await Case.findByPk(1)).attorneyId).toBeNull();
  });

  test('rejects a duplicate attorney email', async () => {
    const res = await request(app).post('/api/attorneys').send(attorney);
    expect(res.status).toBe(400);
  });

  test('rejects malformed JSON', async () => {
    const res = await request(app).post('/api/clients').set('Content-Type', 'application/json').send('{bad');
    expect(res.status).toBe(400);
  });
});
