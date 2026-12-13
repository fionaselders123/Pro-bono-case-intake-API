const { DataTypes } = require('sequelize');
const sequelize = require('../db');

const Client = sequelize.define('Client', {
  name: { type: DataTypes.STRING, allowNull: false, validate: { notEmpty: true } },
  county: { type: DataTypes.STRING, allowNull: false, validate: { notEmpty: true } },
  householdSize: { type: DataTypes.INTEGER, allowNull: false, validate: { isInt: true, min: 1 } },
  householdIncome: { type: DataTypes.INTEGER, allowNull: false, validate: { isInt: true, min: 0 } },
});

module.exports = Client;
