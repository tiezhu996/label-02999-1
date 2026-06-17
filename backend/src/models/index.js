const sequelize = require('./db');
const Admin = require('./Admin');
const Merchant = require('./Merchant');
const User = require('./User');
const Category = require('./Category');
const Product = require('./Product');
const Order = require('./Order');
const Favorite = require('./Favorite');
const Review = require('./Review');
const Complaint = require('./Complaint');
const AfterSale = require('./AfterSale');
const OperationLog = require('./OperationLog');
const Role = require('./Role');

// Associations
Product.belongsTo(Merchant, { foreignKey: 'merchant_id' });
Product.belongsTo(Category, { foreignKey: 'category_id' });
Merchant.hasMany(Product, { foreignKey: 'merchant_id' });
Order.belongsTo(User, { foreignKey: 'user_id' });
Order.belongsTo(Merchant, { foreignKey: 'merchant_id' });
Order.belongsTo(Product, { foreignKey: 'product_id' });
Favorite.belongsTo(User, { foreignKey: 'user_id' });
Favorite.belongsTo(Product, { foreignKey: 'product_id' });
Review.belongsTo(User, { foreignKey: 'user_id' });
Review.belongsTo(Product, { foreignKey: 'product_id' });
Review.belongsTo(Order, { foreignKey: 'order_id' });
Order.hasOne(Review, { foreignKey: 'order_id' });
Complaint.belongsTo(User, { foreignKey: 'user_id' });
AfterSale.belongsTo(Order, { foreignKey: 'order_id' });
AfterSale.belongsTo(User, { foreignKey: 'user_id' });
AfterSale.belongsTo(Merchant, { foreignKey: 'merchant_id' });

module.exports = {
  sequelize,
  Admin,
  Merchant,
  User,
  Category,
  Product,
  Order,
  Favorite,
  Review,
  Complaint,
  AfterSale,
  OperationLog,
  Role
};
