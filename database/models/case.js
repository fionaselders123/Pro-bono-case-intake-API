const { DataTypes } = require('sequelize');
const sequelize = require('../db');

const CASE_TYPES = ['Housing', 'Family', 'Consumer', 'Public Benefits', 'Employment'];
const STATUSES = ['intake', 'open', 'referred', 'closed'];

const Case = sequelize.define('Case', {
  clientId: { type: DataTypes.INTEGER, allowNull: false, validate: { isInt: true } },
  attorneyId: { type: DataTypes.INTEGER, allowNull: true, validate: { isInt: true } },
  caseType: { type: DataTypes.STRING, allowNull: false, validate: { isIn: [CASE_TYPES] } },
  status: { type: DataTypes.STRING, allowNull: false, defaultValue: 'intake', validate: { isIn: [STATUSES] } },
  notes: { type: DataTypes.TEXT },
  dateOpened: { type: DataTypes.DATEONLY, allowNull: false, defaultValue: DataTypes.NOW, validate: { isDate: true } },
  dateClosed: { type: DataTypes.DATEONLY, validate: { isDate: true } },
}, {
  validate: {
    closedDateMatchesStatus() {
      if (this.status === 'closed' && !this.dateClosed) {
        throw new Error('A closed case needs a dateClosed');
      }
      if (this.status !== 'closed' && this.dateClosed) {
        throw new Error('Only closed cases can have a dateClosed');
      }
    },
    closedAfterOpened() {
      if (this.dateClosed && this.dateClosed < this.dateOpened) {
        throw new Error('dateClosed cannot be before dateOpened');
      }
    },
  },
});

Case.CASE_TYPES = CASE_TYPES;
Case.STATUSES = STATUSES;

module.exports = Case;
