const express = require('express');
const router = express.Router();
const { verifyToken, checkRole, checkPermission } = require('../middleware/auth');
const { Product, Merchant, Category, OperationLog } = require('../models');
const { Op } = require('sequelize');
const { createProductRules } = require('../middleware/validate');

const logAction = async (userType, userId, action, detail, ip) => {
  try {
    await OperationLog.create({ user_type: userType, user_id: userId, action, detail, ip });
  } catch (e) { console.error('Log error:', e); }
};

// 获取商品列表(公开)
router.get('/', async (req, res) => {
  try {
    const { page = 1, pageSize = 10, keyword, category_id, status, merchant_id, id, color, shape, features } = req.query;
    const where = {};
    if (keyword) {
      where[Op.or] = [
        { name: { [Op.like]: `%${keyword}%` } },
        { features: { [Op.like]: `%${keyword}%` } },
        { description: { [Op.like]: `%${keyword}%` } }
      ];
    }
    if (category_id) where.category_id = category_id;
    if (status !== undefined) where.status = status;
    if (merchant_id) where.merchant_id = merchant_id;
    if (id) where.id = id;
    if (color) where.color = { [Op.like]: `%${color}%` };
    if (shape) where.shape = { [Op.like]: `%${shape}%` };
    if (features) where.features = { [Op.like]: `%${features}%` };
    const { count, rows } = await Product.findAndCountAll({
      where, offset: (page - 1) * pageSize, limit: parseInt(pageSize),
      include: [{ model: Merchant, attributes: ['id', 'shop_name'] }, { model: Category, attributes: ['id', 'name'] }],
      order: [['created_at', 'DESC']]
    });
    res.json({ code: 200, data: { list: rows, total: count, page: parseInt(page), pageSize: parseInt(pageSize) } });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 获取商品详情
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id, {
      include: [{ model: Merchant, attributes: ['id', 'shop_name', 'phone'] }, { model: Category, attributes: ['id', 'name'] }]
    });
    if (!product) return res.status(404).json({ code: 404, message: '商品不存在' });
    res.json({ code: 200, data: product });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 商家创建商品
router.post('/', verifyToken, checkRole('merchant'), createProductRules, async (req, res) => {
  try {
    const { name, description, price, image, category_id, stock, color, shape, features } = req.body;
    const product = await Product.create({
      merchant_id: req.user.id, name, description, price, image, category_id, stock: stock || 0, color, shape, features, status: 0
    });
    await logAction('merchant', req.user.id, '创建商品', `创建商品: ${name}`, req.ip);
    res.status(201).json({ code: 200, data: product, message: '创建成功，等待审核' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 商家更新商品
router.put('/:id', verifyToken, checkRole('merchant'), async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) return res.status(404).json({ code: 404, message: '商品不存在' });
    if (product.merchant_id !== req.user.id) {
      return res.status(403).json({ code: 403, message: '无权操作' });
    }
    const { name, description, price, image, category_id, stock, color, shape, features } = req.body;
    if (price !== undefined && (isNaN(price) || price < 0)) {
      return res.status(422).json({ code: 422, message: '价格必须为非负数' });
    }
    if (stock !== undefined && (isNaN(stock) || stock < 0)) {
      return res.status(422).json({ code: 422, message: '库存必须为非负整数' });
    }
    await product.update({ name, description, price, image, category_id, stock, color, shape, features });
    await logAction('merchant', req.user.id, '更新商品', `更新商品ID: ${req.params.id}`, req.ip);
    res.json({ code: 200, message: '更新成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 商家下架商品
router.put('/:id/offline', verifyToken, checkRole('merchant'), async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) return res.status(404).json({ code: 404, message: '商品不存在' });
    if (product.merchant_id !== req.user.id) {
      return res.status(403).json({ code: 403, message: '无权操作' });
    }
    await product.update({ status: 2 });
    await logAction('merchant', req.user.id, '下架商品', `下架商品ID: ${req.params.id}`, req.ip);
    res.json({ code: 200, message: '下架成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 管理员审核商品
router.put('/:id/audit', verifyToken, checkRole('admin'), checkPermission('product_audit'), async (req, res) => {
  try {
    const { status } = req.body;
    if (![1, 3].includes(Number(status))) {
      return res.status(422).json({ code: 422, message: '审核状态值无效（1=通过, 3=拒绝）' });
    }
    const product = await Product.findByPk(req.params.id);
    if (!product) return res.status(404).json({ code: 404, message: '商品不存在' });
    await product.update({ status });
    await logAction('admin', req.user.id, '审核商品', `审核商品ID: ${req.params.id}, 状态: ${status}`, req.ip);
    res.json({ code: 200, message: status === 1 ? '审核通过' : '审核拒绝' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 管理员删除商品
router.delete('/:id', verifyToken, checkRole('admin'), async (req, res) => {
  try {
    const product = await Product.findByPk(req.params.id);
    if (!product) return res.status(404).json({ code: 404, message: '商品不存在' });
    await product.destroy();
    await logAction('admin', req.user.id, '删除商品', `删除商品: ${product.name} (ID: ${req.params.id})`, req.ip);
    res.json({ code: 200, message: '删除成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

module.exports = router;
