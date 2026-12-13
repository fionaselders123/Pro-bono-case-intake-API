const app = require('./app');
const { sequelize } = require('./database/models');

const PORT = process.env.PORT || 3000;

async function start() {
  try {
    await sequelize.authenticate();
    app.listen(PORT, () => console.log(`API running at http://localhost:${PORT}`));
  } catch (err) {
    console.error('Could not connect to the database:', err.message);
    process.exit(1);
  }
}

start();
