const { DataTypes } = require('sequelize');
const sequelize = require('./db');

const Review = sequelize.define('Review', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  order_id: { type: DataTypes.INTEGER, allowNull: false },
  user_id: { type: DataTypes.INTEGER, allowNull: false },
  product_id: { type: DataTypes.INTEGER, allowNull: false },
  merchant_id: { type: DataTypes.INTEGER, allowNull: false },
  rating: { type: DataTypes.TINYINT, allowNull: false },
  content: { type: DataTypes.TEXT },
  reply: { type: DataTypes.TEXT },
  status: { type: DataTypes.TINYINT, defaultValue: 1 }
}, { tableName: 'reviews', timestamps: true, createdAt: 'created_at', updatedAt: 'updated_at' });

module.exports = Review;
