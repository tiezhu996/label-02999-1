const express = require('express');
const router = express.Router();
const { verifyToken, checkRole, checkPermission } = require('../middleware/auth');
const { AfterSale, User, Order, Product, OperationLog } = require('../models');

const logAction = async (userType, userId, action, detail, ip) => {
  try {
    await OperationLog.create({ user_type: userType, user_id: userId, action, detail, ip });
  } catch (e) { console.error('Log error:', e); }
};

router.get('/', verifyToken, async (req, res) => {
  try {
    const { page = 1, pageSize = 10, status } = req.query;
    const where = {};
    if (req.user.role === 'user') where.user_id = req.user.id;
    if (req.user.role === 'merchant') where.merchant_id = req.user.id;
    if (status !== undefined) where.status = status;
    const { count, rows } = await AfterSale.findAndCountAll({
      where, offset: (page - 1) * pageSize, limit: parseInt(pageSize),
      include: [
        { model: User, attributes: ['id', 'name', 'phone'] },
        { model: Order, include: [{ model: Product, attributes: ['id', 'name', 'image'] }] }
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
    const { order_id, type, reason } = req.body;
    if (!order_id || !type || !reason) {
      return res.status(422).json({ code: 422, message: '订单ID、售后类型和原因不能为空' });
    }
    const order = await Order.findByPk(order_id);
    if (!order) return res.status(404).json({ code: 404, message: '订单不存在' });
    if (order.user_id !== req.user.id) return res.status(403).json({ code: 403, message: '无权操作' });
    const aftersale = await AfterSale.create({ order_id, user_id: req.user.id, merchant_id: order.merchant_id, type, reason });
    await Order.update({ status: 6 }, { where: { id: order_id } });
    res.status(201).json({ code: 200, data: aftersale, message: '售后申请提交成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 商家处理售后
router.put('/:id', verifyToken, checkRole('merchant'), async (req, res) => {
  try {
    const aftersale = await AfterSale.findByPk(req.params.id);
    if (!aftersale) return res.status(404).json({ code: 404, message: '售后记录不存在' });
    if (aftersale.merchant_id !== req.user.id) return res.status(403).json({ code: 403, message: '无权操作' });
    const { status, reply } = req.body;
    await aftersale.update({ status, reply });
    await logAction('merchant', req.user.id, '处理售后', `处理售后ID: ${req.params.id}`, req.ip);
    res.json({ code: 200, message: '处理成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 管理员管理售后
router.put('/:id/admin', verifyToken, checkRole('admin'), checkPermission('aftersale_manage'), async (req, res) => {
  try {
    const aftersale = await AfterSale.findByPk(req.params.id);
    if (!aftersale) return res.status(404).json({ code: 404, message: '售后记录不存在' });
    const { status, reply } = req.body;
    await aftersale.update({ status, reply });
    await logAction('admin', req.user.id, '管理售后', `管理售后ID: ${req.params.id}`, req.ip);
    res.json({ code: 200, message: '处理成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

module.exports = router;
