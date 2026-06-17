const express = require('express');
const router = express.Router();
const { verifyToken, checkRole, checkPermission } = require('../middleware/auth');
const { Review, User, Product, Order, OperationLog } = require('../models');
const { createReviewRules } = require('../middleware/validate');

const logAction = async (userType, userId, action, detail, ip) => {
  try {
    await OperationLog.create({ user_type: userType, user_id: userId, action, detail, ip });
  } catch (e) { console.error('Log error:', e); }
};

router.get('/', verifyToken, async (req, res) => {
  try {
    const { page = 1, pageSize = 10, product_id } = req.query;
    const where = {};
    if (req.user.role === 'merchant') where.merchant_id = req.user.id;
    if (product_id) where.product_id = product_id;
    const { count, rows } = await Review.findAndCountAll({
      where, offset: (page - 1) * pageSize, limit: parseInt(pageSize),
      include: [
        { model: User, attributes: ['id', 'name', 'avatar'] },
        { model: Product, attributes: ['id', 'name', 'image'] }
      ],
      order: [['created_at', 'DESC']]
    });
    res.json({ code: 200, data: { list: rows, total: count, page: parseInt(page), pageSize: parseInt(pageSize) } });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

router.post('/', verifyToken, checkRole('user'), createReviewRules, async (req, res) => {
  try {
    const { order_id, rating, content } = req.body;
    const order = await Order.findByPk(order_id);
    if (!order) return res.status(404).json({ code: 404, message: '订单不存在' });
    if (order.user_id !== req.user.id) return res.status(403).json({ code: 403, message: '无权操作' });
    const exists = await Review.findOne({ where: { order_id } });
    if (exists) return res.status(409).json({ code: 409, message: '该订单已评价' });
    const review = await Review.create({
      order_id, user_id: req.user.id, product_id: order.product_id,
      merchant_id: order.merchant_id, rating, content
    });
    res.status(201).json({ code: 200, data: review, message: '评价成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 商家回复评价
router.put('/:id/reply', verifyToken, checkRole('merchant'), async (req, res) => {
  try {
    if (!req.body.reply || !req.body.reply.trim()) {
      return res.status(422).json({ code: 422, message: '回复内容不能为空' });
    }
    const review = await Review.findByPk(req.params.id);
    if (!review) return res.status(404).json({ code: 404, message: '评价不存在' });
    if (review.merchant_id !== req.user.id) return res.status(403).json({ code: 403, message: '无权操作' });
    await review.update({ reply: req.body.reply });
    await logAction('merchant', req.user.id, '回复评价', `回复评价ID: ${req.params.id}`, req.ip);
    res.json({ code: 200, message: '回复成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 管理员管理评价
router.put('/:id/status', verifyToken, checkRole('admin'), checkPermission('review_manage'), async (req, res) => {
  try {
    const review = await Review.findByPk(req.params.id);
    if (!review) return res.status(404).json({ code: 404, message: '评价不存在' });
    await review.update({ status: req.body.status });
    await logAction('admin', req.user.id, '管理评价', `修改评价ID: ${req.params.id}`, req.ip);
    res.json({ code: 200, message: '操作成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

module.exports = router;
