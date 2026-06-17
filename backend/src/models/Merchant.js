const { DataTypes } = require('sequelize');
const sequelize = require('./db');

const Merchant = sequelize.define('Merchant', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  username: { type: DataTypes.STRING(50), unique: true, allowNull: false },
  password: { type: DataTypes.STRING(255), allowNull: false },
  shop_name: { type: DataTypes.STRING(100), allowNull: false },
  category: { type: DataTypes.STRING(100) },
  phone: { type: DataTypes.STRING(20), allowNull: false },
  address: { type: DataTypes.STRING(255) },
  license: { type: DataTypes.STRING(255) },
  avatar: { type: DataTypes.STRING(255) },
  status: { type: DataTypes.TINYINT, defaultValue: 1 }
}, { tableName: 'merchants', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at' });

module.exports = Merchant;
