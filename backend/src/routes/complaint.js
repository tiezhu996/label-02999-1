const express = require('express');
const router = express.Router();
const { verifyToken, checkRole, checkPermission } = require('../middleware/auth');
const { Complaint, User, OperationLog } = require('../models');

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
    if (status !== undefined) where.status = status;
    const { count, rows } = await Complaint.findAndCountAll({
      where, offset: (page - 1) * pageSize, limit: parseInt(pageSize),
      include: [{ model: User, attributes: ['id', 'name', 'phone'] }],
      order: [['created_at', 'DESC']]
    });
    res.json({ code: 200, data: { list: rows, total: count, page: parseInt(page), pageSize: parseInt(pageSize) } });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

router.post('/', verifyToken, checkRole('user'), async (req, res) => {
  try {
    const { merchant_id, order_id, type, content } = req.body;
    if (!type || !content) {
      return res.status(422).json({ code: 422, message: '投诉类型和内容不能为空' });
    }
    const complaint = await Complaint.create({ user_id: req.user.id, merchant_id, order_id, type, content });
    res.status(201).json({ code: 200, data: complaint, message: '投诉提交成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

router.put('/:id', verifyToken, checkRole('admin'), checkPermission('complaint_manage'), async (req, res) => {
  try {
    const { status, reply } = req.body;
    const complaint = await Complaint.findByPk(req.params.id);
    if (!complaint) return res.status(404).json({ code: 404, message: '投诉不存在' });
    await complaint.update({ status, reply });
    await logAction('admin', req.user.id, '处理投诉', `处理投诉ID: ${req.params.id}`, req.ip);
    res.json({ code: 200, message: '处理成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

module.exports = router;
