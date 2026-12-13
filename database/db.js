require('dotenv').config({ quiet: true });
const { Sequelize } = require('sequelize');

// Tests use a throwaway in-memory database so they never touch development data.
const storage = process.env.NODE_ENV === 'test'
  ? ':memory:'
  : process.env.DB_PATH || 'database/case_intake.sqlite';

const sequelize = new Sequelize({ dialect: 'sqlite', storage, logging: false });

module.exports = sequelize;
