const { DataTypes } = require('sequelize');
const sequelize = require('./db');

const Order = sequelize.define('Order', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  order_no: { type: DataTypes.STRING(50), unique: true, allowNull: false },
  user_id: { type: DataTypes.INTEGER, allowNull: false },
  merchant_id: { type: DataTypes.INTEGER, allowNull: false },
  product_id: { type: DataTypes.INTEGER, allowNull: false },
  quantity: { type: DataTypes.INTEGER, defaultValue: 1 },
  total_price: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
  status: { type: DataTypes.TINYINT, defaultValue: 1 }
}, { tableName: 'orders', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at' });

module.exports = Order;
