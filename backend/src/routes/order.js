const express = require('express');
const router = express.Router();
const { verifyToken, checkRole } = require('../middleware/auth');
const { Order, User, Product, Merchant, Review } = require('../models');

router.get('/', verifyToken, async (req, res) => {
  try {
    const { page = 1, pageSize = 10, status } = req.query;
    const where = {};
    if (req.user.role === 'user') where.user_id = req.user.id;
    if (req.user.role === 'merchant') where.merchant_id = req.user.id;
    if (status) where.status = status;
    const { count, rows } = await Order.findAndCountAll({
      where, offset: (page - 1) * pageSize, limit: parseInt(pageSize),
      include: [
        { model: User, attributes: ['id', 'name', 'phone'] },
        { model: Product, attributes: ['id', 'name', 'image', 'price'] },
        { model: Merchant, attributes: ['id', 'shop_name'] },
        { model: Review, attributes: ['id', 'rating'], required: false }
      ],
      order: [['created_at', 'DESC']]
    });
    res.json({ code: 200, data: { list: rows, total: count, page: parseInt(page), pageSize: parseInt(pageSize) } });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

router.post('/', verifyToken, checkRole('user'), async (req, res) => {
  try {
    const { product_id, quantity = 1 } = req.body;
    if (!product_id) return res.status(422).json({ code: 422, message: '商品ID不能为空' });
    if (quantity < 1 || !Number.isInteger(Number(quantity))) {
      return res.status(422).json({ code: 422, message: '购买数量必须为正整数' });
    }
    const product = await Product.findByPk(product_id);
    if (!product) return res.status(404).json({ code: 404, message: '商品不存在' });
    if (product.status !== 1) return res.status(400).json({ code: 400, message: '商品不可购买' });
    if (product.stock < quantity) return res.status(400).json({ code: 400, message: '库存不足' });
    const order_no = `ORD${Date.now()}${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
    const order = await Order.create({
      order_no, user_id: req.user.id, merchant_id: product.merchant_id,
      product_id, quantity, total_price: product.price * quantity
    });
    // 扣减库存
    await     product.update({ stock: product.stock - quantity });
    res.status(201).json({ code: 200, data: order, message: '下单成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 用户付款
router.put('/:id/pay', verifyToken, async (req, res) => {
  try {
    const order = await Order.findByPk(req.params.id);
    if (!order) return res.status(404).json({ code: 404, message: '订单不存在' });
    if (order.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ code: 403, message: '无权操作' });
    }
    if (order.status !== 1) return res.status(400).json({ code: 400, message: '订单状态不允许付款' });
    await order.update({ status: 2 });
    res.json({ code: 200, message: '付款成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 商家发货
router.put('/:id/ship', verifyToken, async (req, res) => {
  try {
    const order = await Order.findByPk(req.params.id);
    if (!order) return res.status(404).json({ code: 404, message: '订单不存在' });
    if (order.merchant_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ code: 403, message: '无权操作' });
    }
    if (order.status !== 2) return res.status(400).json({ code: 400, message: '订单状态不允许发货' });
    await order.update({ status: 3 });
    res.json({ code: 200, message: '发货成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 用户确认收货
router.put('/:id/complete', verifyToken, async (req, res) => {
  try {
    const order = await Order.findByPk(req.params.id);
    if (!order) return res.status(404).json({ code: 404, message: '订单不存在' });
    if (order.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ code: 403, message: '无权操作' });
    }
    if (order.status !== 3) return res.status(400).json({ code: 400, message: '订单状态不允许确认收货' });
    await order.update({ status: 4 });
    res.json({ code: 200, message: '确认收货成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 取消订单
router.put('/:id/cancel', verifyToken, async (req, res) => {
  try {
    const order = await Order.findByPk(req.params.id);
    if (!order) return res.status(404).json({ code: 404, message: '订单不存在' });
    if (order.user_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ code: 403, message: '无权操作' });
    }
    if (![1, 2].includes(order.status)) return res.status(400).json({ code: 400, message: '订单状态不允许取消' });
    const product = await Product.findByPk(order.product_id);
    if (product) await product.update({ stock: product.stock + order.quantity });
    await order.update({ status: 5 });
    res.json({ code: 200, message: '订单已取消' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

module.exports = router;
