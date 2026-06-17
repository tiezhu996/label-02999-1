const { DataTypes } = require('sequelize');
const sequelize = require('./db');

const OperationLog = sequelize.define('OperationLog', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  user_type: { type: DataTypes.STRING(20), allowNull: false },
  user_id: { type: DataTypes.INTEGER, allowNull: false },
  action: { type: DataTypes.STRING(100), allowNull: false },
  detail: { type: DataTypes.TEXT },
  ip: { type: DataTypes.STRING(50) }
}, { tableName: 'operation_logs', timestamps: true, createdAt: 'created_at', updatedAt: false });

module.exports = OperationLog;
