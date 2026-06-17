const { DataTypes } = require('sequelize');
const sequelize = require('./db');

const AfterSale = sequelize.define('AfterSale', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  order_id: { type: DataTypes.INTEGER, allowNull: false },
  user_id: { type: DataTypes.INTEGER, allowNull: false },
  merchant_id: { type: DataTypes.INTEGER, allowNull: false },
  type: { type: DataTypes.TINYINT, allowNull: false },
  reason: { type: DataTypes.TEXT, allowNull: false },
  status: { type: DataTypes.TINYINT, defaultValue: 0 },
  reply: { type: DataTypes.TEXT }
}, { tableName: 'aftersales', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at' });

module.exports = AfterSale;
