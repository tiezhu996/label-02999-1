const { DataTypes } = require('sequelize');
const sequelize = require('./db');

const Role = sequelize.define('Role', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(50), allowNull: false },
  permissions: { type: DataTypes.TEXT }
}, { tableName: 'roles', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at' });

module.exports = Role;
