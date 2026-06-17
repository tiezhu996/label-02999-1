const { DataTypes } = require('sequelize');
const sequelize = require('./db');

const Complaint = sequelize.define('Complaint', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  user_id: { type: DataTypes.INTEGER, allowNull: false },
  merchant_id: { type: DataTypes.INTEGER },
  order_id: { type: DataTypes.INTEGER },
  type: { type: DataTypes.STRING(50), allowNull: false },
  content: { type: DataTypes.TEXT, allowNull: false },
  status: { type: DataTypes.TINYINT, defaultValue: 0 },
  reply: { type: DataTypes.TEXT }
}, { tableName: 'complaints', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at' });

module.exports = Complaint;
