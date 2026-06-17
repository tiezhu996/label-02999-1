const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');

const pkg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'package.json'), 'utf8'));

router.get('/version', (req, res) => {
  res.json({
    code: 200,
    data: {
      version: process.env.APP_VERSION || pkg.version || 'unknown',
      name: pkg.name || 'product-backend',
      timestamp: new Date().toISOString()
    },
    message: '操作成功'
  });
});

// 导入各模块路由
const authRoutes = require('./auth');
const passwordRoutes = require('./password');
const categoryRoutes = require('./category');
const adminRoutes = require('./admin');
const userRoutes = require('./user');
const merchantRoutes = require('./merchant');
const productRoutes = require('./product');
const orderRoutes = require('./order');
const favoriteRoutes = require('./favorite');
const reviewRoutes = require('./review');
const complaintRoutes = require('./complaint');
const aftersaleRoutes = require('./aftersale');
const logRoutes = require('./log');
const roleRoutes = require('./role');
const profileRoutes = require('./profile');
const uploadRoutes = require('./upload');

// 认证相关路由
router.use('/', authRoutes);

// 密码管理路由
router.use('/', passwordRoutes);

// 分类管理路由
router.use('/categories', categoryRoutes);

// 管理员管理路由（管理ID）
router.use('/admins', adminRoutes);

// 用户管理路由
router.use('/users', userRoutes);

// 商家管理路由
router.use('/merchants', merchantRoutes);

// 商品管理路由
router.use('/products', productRoutes);

// 订单管理路由
router.use('/orders', orderRoutes);

// 收藏管理路由
router.use('/favorites', favoriteRoutes);

// 评价管理路由
router.use('/reviews', reviewRoutes);

// 投诉管理路由
router.use('/complaints', complaintRoutes);

// 售后管理路由
router.use('/aftersales', aftersaleRoutes);

// 日志查询路由
router.use('/logs', logRoutes);

// 角色权限管理路由
router.use('/roles', roleRoutes);

// 用户信息路由
router.use('/profile', profileRoutes);

// 文件上传路由
router.use('/upload', uploadRoutes);

module.exports = router;
