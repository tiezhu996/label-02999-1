const express = require('express');
const router = express.Router();
const { verifyToken, checkRole, checkPermission } = require('../middleware/auth');
const { User, OperationLog } = require('../models');
const { Op } = require('sequelize');

const logAction = async (userType, userId, action, detail, ip) => {
  try {
    await OperationLog.create({ user_type: userType, user_id: userId, action, detail, ip });
  } catch (e) { console.error('Log error:', e); }
};

router.get('/', verifyToken, checkRole('admin'), checkPermission('user_manage'), async (req, res) => {
  try {
    const { page = 1, pageSize = 10, keyword } = req.query;
    const where = keyword ? { [Op.or]: [{ username: { [Op.like]: `%${keyword}%` } }, { name: { [Op.like]: `%${keyword}%` } }] } : {};
    const { count, rows } = await User.findAndCountAll({
      where, offset: (page - 1) * pageSize, limit: parseInt(pageSize),
      attributes: { exclude: ['password'] }
    });
    res.json({ code: 200, data: { list: rows, total: count, page: parseInt(page), pageSize: parseInt(pageSize) } });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

router.put('/:id', verifyToken, checkRole('admin'), checkPermission('user_manage'), async (req, res) => {
  try {
    const { name, phone, status, avatar, gender, email } = req.body;
    if (phone && !/^1[3-9]\d{9}$/.test(phone)) {
      return res.status(422).json({ code: 422, message: '手机号格式不正确' });
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(422).json({ code: 422, message: '邮箱格式不正确' });
    }
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ code: 404, message: '用户不存在' });
    await user.update({ name, phone, status, avatar, gender, email });
    await logAction('admin', req.user.id, '修改用户', `修改用户ID: ${req.params.id}`, req.ip);
    res.json({ code: 200, message: '修改成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

router.delete('/:id', verifyToken, checkRole('admin'), checkPermission('user_manage'), async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ code: 404, message: '用户不存在' });
    await user.destroy();
    await logAction('admin', req.user.id, '删除用户', `删除用户ID: ${req.params.id}`, req.ip);
    res.json({ code: 200, message: '删除成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

module.exports = router;
