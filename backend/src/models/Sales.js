const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Sale = sequelize.define('Sale', {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    total: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
    saleDate: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, { tableName: 'sales', timestamps: true });

module.exports = Sale;