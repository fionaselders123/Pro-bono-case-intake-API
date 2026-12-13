// All people below are fictional sample data generated with AI.
const bcrypt = require('bcrypt');
const { sequelize, Client, Attorney, Case, User } = require('./models');

const clients = [
  ['Marcus Bell', 'Chatham', 3, 28400],
  ['Tanya Ruiz', 'Chatham', 1, 14200],
  ['Devon Carter', 'Bryan', 4, 36100],
  ['Alisha Grant', 'Effingham', 2, 19800],
  ['Harold Nguyen', 'Liberty', 5, 41250],
  ['Priya Shah', 'Chatham', 2, 23700],
  ['Curtis Boone', 'Bulloch', 1, 11900],
  ['Monique Ellis', 'Glynn', 3, 26500],
  ['Ramon Ortiz', 'McIntosh', 6, 44800],
  ['Shelby Price', 'Camden', 2, 17350],
].map(([name, county, householdSize, householdIncome]) => ({ name, county, householdSize, householdIncome }));

const attorneys = [
  ['Jordan Lee', 'jordan.lee@example.org', 'Housing', true],
  ['Simone Watts', 'simone.watts@example.org', 'Family', true],
  ['Peter Alvarez', 'peter.alvarez@example.org', 'Consumer', false],
  ['Nia Coleman', 'nia.coleman@example.org', 'Public Benefits', true],
  ['Grant Holloway', 'grant.holloway@example.org', 'Employment', true],
].map(([name, email, practiceArea, acceptingCases]) => ({ name, email, practiceArea, acceptingCases }));

// [clientId, attorneyId, caseType, status, dateOpened, dateClosed, notes]
const cases = [
  [1, 1, 'Housing', 'open', '2026-09-14', null, 'Eviction notice received'],
  [1, 4, 'Public Benefits', 'closed', '2026-03-02', '2026-05-18', 'SNAP recertification appeal'],
  [2, 2, 'Family', 'open', '2026-10-01', null, 'Custody modification'],
  [3, 3, 'Consumer', 'referred', '2026-08-21', null, 'Debt collection lawsuit'],
  [4, 4, 'Public Benefits', 'open', '2026-11-05', null, 'Medicaid denial'],
  [5, null, 'Employment', 'intake', '2026-12-01', null, 'Unpaid final wages'],
  [6, 1, 'Housing', 'closed', '2026-04-11', '2026-06-30', 'Security deposit dispute'],
  [7, null, 'Consumer', 'intake', '2026-12-07', null, 'Vehicle repossession'],
  [8, 2, 'Family', 'closed', '2026-02-19', '2026-07-09', 'Guardianship petition'],
  [9, 1, 'Housing', 'open', '2026-10-27', null, 'Repairs refused by landlord'],
  [10, 5, 'Employment', 'open', '2026-11-16', null, 'Unemployment appeal'],
  [2, 1, 'Housing', 'referred', '2026-07-08', null, 'Public housing termination'],
].map(([clientId, attorneyId, caseType, status, dateOpened, dateClosed, notes]) =>
  ({ clientId, attorneyId, caseType, status, dateOpened, dateClosed, notes }));

// Fills empty tables. Every seeded account uses SEED_PASSWORD, so no password lives in the code.
async function insertSampleData() {
  const password = process.env.SEED_PASSWORD;
  if (!password || password.length < 8) {
    throw new Error('Set SEED_PASSWORD (at least 8 characters) in .env or your host settings');
  }
  const passwordHash = await bcrypt.hash(password, 10);

  await sequelize.transaction(async (transaction) => {
    const options = { validate: true, transaction };
    await Client.bulkCreate(clients, options);
    await Attorney.bulkCreate(attorneys, options);
    await Case.bulkCreate(cases, options);
    await User.bulkCreate([
      { email: 'staff@example.org', passwordHash, role: 'staff' },
      { email: attorneys[0].email, passwordHash, attorneyId: 1 },
      { email: attorneys[1].email, passwordHash, attorneyId: 2 },
    ], options);
  });
  console.log(`Seeded ${clients.length} clients, ${attorneys.length} attorneys, ${cases.length} cases, 3 users.`);
}

async function seed() {
  try {
    await sequelize.sync({ force: true }); // erases existing data
    await insertSampleData();
  } catch (err) {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

if (require.main === module) seed();

module.exports = insertSampleData;
