const { DataTypes } = require('sequelize');
const sequelize = require('../db');

const ROLES = ['staff', 'attorney'];

const User = sequelize.define('User', {
  email: { type: DataTypes.STRING, allowNull: false, unique: true, validate: { isEmail: true } },
  passwordHash: { type: DataTypes.STRING, allowNull: false },
  role: { type: DataTypes.STRING, allowNull: false, defaultValue: 'attorney', validate: { isIn: [ROLES] } },
  // Raising this number makes every token issued earlier invalid (used by logout).
  tokenVersion: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
});

module.exports = User;
