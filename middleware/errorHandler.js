const { sequelize } = require('./models');

async function setup() {
  try {
    await sequelize.authenticate();
    await sequelize.sync({ force: true }); // drops and recreates all tables
    console.log('Database tables created.');
  } catch (err) {
    console.error('Database setup failed:', err.message);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

setup();
