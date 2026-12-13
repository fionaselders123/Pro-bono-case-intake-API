const { DataTypes } = require('sequelize');
const sequelize = require('../db');

const Attorney = sequelize.define('Attorney', {
  name: { type: DataTypes.STRING, allowNull: false, validate: { notEmpty: true } },
  email: { type: DataTypes.STRING, allowNull: false, unique: true, validate: { isEmail: true } },
  practiceArea: { type: DataTypes.STRING, allowNull: false, validate: { notEmpty: true } },
  acceptingCases: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
});

module.exports = Attorney;
