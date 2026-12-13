process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters';
process.env.SEED_PASSWORD = 'TestPassword123';

const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../app');
const insertSampleData = require('../database/seed');
const { sequelize, Case, User } = require('../database/models');

let staff;
let attorney; // Jordan Lee, attorney 1: cases 1, 7, 10, 12

const login = async (email, password = process.env.SEED_PASSWORD) => {
  const res = await request(app).post('/api/auth/login').send({ email, password });
  return res.body.token;
};
const as = (token) => {
  const call = (method) => (url) => request(app)[method](url).set('Authorization', `Bearer ${token}`);
  return { get: call('get'), post: call('post'), put: call('put'), delete: call('delete') };
};

beforeAll(() => jest.spyOn(console, 'log').mockImplementation(() => {}));
beforeEach(async () => {
  await sequelize.sync({ force: true });
  await insertSampleData();
  staff = as(await login('staff@example.org'));
  attorney = as(await login('jordan.lee@example.org'));
});
afterAll(() => sequelize.close());

describe('authentication', () => {
  const signup = { name: 'New Lawyer', email: 'new@example.org', password: 'LongPassword1', practiceArea: 'Family' };

  test('registers an attorney, hashes the password, and ignores a requested role', async () => {
    const res = await request(app).post('/api/auth/register').send({ ...signup, role: 'staff' });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('attorney');
    expect(res.body.token).toBeDefined();
    expect(res.body.user.passwordHash).toBeUndefined();
    const stored = await User.findByPk(res.body.user.id);
    expect(stored.passwordHash).not.toBe(signup.password);
  });

  test.each([
    ['a missing field', { email: 'x@example.org' }, 400],
    ['a short password', { ...signup, password: 'short' }, 400],
    ['a bad email', { ...signup, email: 'nope' }, 400],
    ['an existing account email', { ...signup, email: 'staff@example.org' }, 409],
    ['an existing attorney profile email', { ...signup, email: 'nia.coleman@example.org' }, 409],
  ])('rejects registration with %s', async (_, body, status) => {
    expect((await request(app).post('/api/auth/register').send(body)).status).toBe(status);
  });

  test('rejects a wrong password and a missing body', async () => {
    const wrong = await request(app).post('/api/auth/login').send({ email: 'staff@example.org', password: 'wrong-password' });
    expect(wrong.status).toBe(401);
    expect((await request(app).post('/api/auth/login')).status).toBe(400);
  });

  test('requires a valid, unexpired token', async () => {
    expect((await request(app).get('/api/cases')).status).toBe(401);
    expect((await as('garbage').get('/api/cases')).status).toBe(401);
    const expired = jwt.sign({ sub: '1', version: 0, exp: 1 }, process.env.JWT_SECRET);
    expect((await as(expired).get('/api/cases')).status).toBe(401);
  });

  test('logout invalidates the token', async () => {
    expect((await staff.get('/api/auth/me')).body.role).toBe('staff');
    expect((await staff.post('/api/auth/logout')).status).toBe(204);
    expect((await staff.get('/api/auth/me')).status).toBe(401);
  });
});

describe('staff CRUD', () => {
  const resources = [
    ['clients', { name: 'A Person', county: 'Chatham', householdSize: 1, householdIncome: 1000 }, { county: 'Bryan' }],
    ['attorneys', { name: 'A Lawyer', email: 'a@example.org', practiceArea: 'Housing' }, { acceptingCases: false }],
    ['cases', { caseType: 'Family', clientId: 1 }, { status: 'open' }],
  ];

  test.each(resources)('creates, reads, updates and deletes %s', async (path, body, change) => {
    const created = await staff.post(`/api/${path}`).send(body);
    expect(created.status).toBe(201);
    const url = `/api/${path}/${created.body.id}`;
    expect((await staff.get(url)).status).toBe(200);
    expect((await staff.put(url).send(change)).body).toMatchObject(change);
    expect((await staff.delete(url)).status).toBe(204);
    expect((await staff.get(url)).status).toBe(404);
  });

  test.each(resources)('returns errors for bad input on %s', async (path) => {
    expect((await staff.post(`/api/${path}`)).status).toBe(400);
    expect((await staff.get(`/api/${path}/abc`)).status).toBe(400);
    expect((await staff.get(`/api/${path}/999`)).status).toBe(404);
    expect((await staff.delete(`/api/${path}/999`)).status).toBe(404);
  });

  test('enforces relationships and business rules', async () => {
    const post = (body) => staff.post('/api/cases').send({ caseType: 'Family', clientId: 1, ...body });
    expect((await post({ clientId: 999 })).status).toBe(400);
    expect((await post({ clientId: 'abc' })).status).toBe(400);
    expect((await post({ status: 'closed' })).status).toBe(400);
    expect((await post({ dateClosed: '2026-12-01' })).status).toBe(400);
    expect((await post({ attorneyId: 3 })).status).toBe(409);
    expect((await staff.put('/api/cases/1').send({ attorneyId: 3 })).status).toBe(409);
    // An existing assignment can still be edited.
    expect((await staff.put('/api/cases/4').send({ notes: 'Updated' })).status).toBe(200);
  });

  test('cascades deletes and disables a removed attorney login', async () => {
    await staff.delete('/api/clients/1');
    expect(await Case.count({ where: { clientId: 1 } })).toBe(0);
    await staff.delete('/api/attorneys/1');
    expect((await attorney.get('/api/auth/me')).status).toBe(401);
    expect((await Case.findByPk(7)).attorneyId).toBeNull();
  });
});

describe('attorney permissions and ownership', () => {
  test('lists only their own cases, clients and profile', async () => {
    const cases = await attorney.get('/api/cases');
    expect(cases.body.total).toBe(4);
    expect(cases.body.data.every((c) => c.attorneyId === 1)).toBe(true);
    const clients = await attorney.get('/api/clients');
    expect(clients.body.data.map((c) => c.id)).toEqual([1, 2, 6, 9]);
    const profiles = await attorney.get('/api/attorneys');
    expect(profiles.body.data.map((a) => a.id)).toEqual([1]);
  });

  test("hides other attorneys' records, including through filters", async () => {
    expect((await attorney.get('/api/cases/3')).status).toBe(404);
    expect((await attorney.get('/api/clients/3')).status).toBe(404);
    expect((await attorney.get('/api/attorneys/2')).status).toBe(404);
    expect((await attorney.put('/api/cases/3').send({ notes: 'x' })).status).toBe(404);
    expect((await attorney.get('/api/cases?attorneyId=2')).body.total).toBe(0);
    const shared = await attorney.get('/api/clients/1'); // case 2 belongs to attorney 4
    expect(shared.body.cases.map((c) => c.id)).toEqual([1]);
  });

  test('can update status and notes but not reassign', async () => {
    const res = await attorney.put('/api/cases/1').send({ status: 'closed', dateClosed: '2026-12-01', notes: 'Resolved' });
    expect(res.status).toBe(200);
    expect((await attorney.put('/api/cases/1').send({ attorneyId: 2 })).status).toBe(403);
    expect((await attorney.put('/api/cases/1').send({ clientId: 3 })).status).toBe(403);
  });

  test.each(['clients', 'attorneys', 'cases'])('cannot create or delete %s', async (path) => {
    expect((await attorney.post(`/api/${path}`).send({})).status).toBe(403);
    expect((await attorney.delete(`/api/${path}/1`)).status).toBe(403);
  });

  test('cannot edit clients or profiles, or view the summary', async () => {
    expect((await attorney.put('/api/clients/1').send({ county: 'Bryan' })).status).toBe(403);
    expect((await attorney.put('/api/attorneys/1').send({ name: 'x' })).status).toBe(403);
    expect((await attorney.get('/api/cases/summary')).status).toBe(403);
  });
});

describe('filtering, pagination and summary', () => {
  test('paginates', async () => {
    const res = await staff.get('/api/cases?page=2&limit=5');
    expect(res.body).toMatchObject({ page: 2, limit: 5, total: 12, totalPages: 3 });
    expect(res.body.data[0].id).toBe(6);
  });

  test('filters and searches', async () => {
    expect((await staff.get('/api/cases?status=open&caseType=Housing')).body.total).toBe(2);
    expect((await staff.get('/api/cases?county=Chatham')).body.total).toBe(5);
    expect((await staff.get('/api/cases?q=EVICTION')).body.total).toBe(1);
    expect((await staff.get('/api/clients?county=Chatham')).body.total).toBe(3);
  });

  test.each(['limit=0', 'limit=101', 'page=abc', 'status=nope', 'status=open&status=closed'])(
    'rejects ?%s',
    async (query) => {
      expect((await staff.get(`/api/cases?${query}`)).status).toBe(400);
    },
  );

  test('summarizes cases by type', async () => {
    const all = await staff.get('/api/cases/summary');
    expect(all.body.totalCases).toBe(12);
    const filtered = await staff.get('/api/cases/summary?county=Chatham&maxIncome=15000');
    expect(filtered.body.totalCases).toBe(2);
    expect(filtered.body.byType.map((t) => t.caseType)).toEqual(['Family', 'Housing']);
  });
});
