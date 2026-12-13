require('dotenv').config({ quiet: true });
const { Sequelize } = require('sequelize');

function connect() {
  // Tests use a throwaway in-memory database so they never touch real data.
  if (process.env.NODE_ENV === 'test') {
    return new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false });
  }
  // On Render, DATABASE_URL points at PostgreSQL. Locally we use a SQLite file.
  if (process.env.DATABASE_URL) {
    return new Sequelize(process.env.DATABASE_URL, {
      dialect: 'postgres',
      logging: false,
      dialectOptions: process.env.DB_SSL === 'true' ? { ssl: { require: true } } : {},
    });
  }
  return new Sequelize({
    dialect: 'sqlite',
    storage: process.env.DB_PATH || 'database/case_intake.sqlite',
    logging: false,
  });
}

module.exports = connect();
