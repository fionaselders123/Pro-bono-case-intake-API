// Safe to run on every deploy: creates missing tables and seeds only an empty database.
const { sequelize, User } = require('./models');
const insertSampleData = require('./seed');

async function init() {
  try {
    await sequelize.sync();
    if ((await User.count()) === 0) await insertSampleData();
  } catch (err) {
    console.error('Database initialization failed:', err.message);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

init();
