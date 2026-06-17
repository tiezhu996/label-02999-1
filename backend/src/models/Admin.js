const { DataTypes } = require('sequelize');
const sequelize = require('./db');

const Admin = sequelize.define('Admin', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  username: { type: DataTypes.STRING(50), unique: true, allowNull: false },
  password: { type: DataTypes.STRING(255), allowNull: false },
  name: { type: DataTypes.STRING(100) },
  phone: { type: DataTypes.STRING(20) },
  role_id: { type: DataTypes.INTEGER, defaultValue: null }
}, { tableName: 'admins', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at' });

module.exports = Admin;
