const { DataTypes } = require('sequelize');
const sequelize = require('./db');

const Product = sequelize.define('Product', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  merchant_id: { type: DataTypes.INTEGER, allowNull: false },
  category_id: { type: DataTypes.INTEGER },
  name: { type: DataTypes.STRING(200), allowNull: false },
  description: { type: DataTypes.TEXT },
  price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  image: { type: DataTypes.STRING(255) },
  status: { type: DataTypes.TINYINT, defaultValue: 0 },
  stock: { type: DataTypes.INTEGER, defaultValue: 0 },
  color: { type: DataTypes.STRING(50) },
  shape: { type: DataTypes.STRING(50) },
  features: { type: DataTypes.TEXT }
}, { tableName: 'products', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at' });

module.exports = Product;
