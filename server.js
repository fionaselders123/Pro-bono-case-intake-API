const app = require('./app');
const { sequelize } = require('./database/models');

const PORT = process.env.PORT || 3000;

async function start() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    console.error('JWT_SECRET must be set to at least 32 characters');
    process.exit(1);
  }
  try {
    await sequelize.authenticate();
    app.listen(PORT, () => console.log(`API running at http://localhost:${PORT}`));
  } catch (err) {
    console.error('Could not connect to the database:', err.message);
    process.exit(1);
  }
}

start();
