const sequelize = require('../db');
const Client = require('./client');
const Attorney = require('./attorney');
const Case = require('./case');

// A client has many cases. Deleting a client also deletes their cases.
Client.hasMany(Case, { foreignKey: { name: 'clientId', allowNull: false }, as: 'cases', onDelete: 'CASCADE' });
Case.belongsTo(Client, { foreignKey: 'clientId', as: 'client' });

// An attorney has many cases. Deleting an attorney leaves the cases unassigned.
Attorney.hasMany(Case, { foreignKey: { name: 'attorneyId', allowNull: true }, as: 'cases', onDelete: 'SET NULL' });
Case.belongsTo(Attorney, { foreignKey: 'attorneyId', as: 'attorney' });

module.exports = { sequelize, Client, Attorney, Case };
