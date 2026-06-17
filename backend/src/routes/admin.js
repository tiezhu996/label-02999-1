const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { verifyToken, checkRole } = require('../middleware/auth');
const { Admin, Role, OperationLog } = require('../models');
const { Op } = require('sequelize');

const logAction = async (userType, userId, action, detail, ip) => {
  try {
    await OperationLog.create({ user_type: userType, user_id: userId, action, detail, ip });
  } catch (e) { console.error('Log error:', e); }
};

// 获取管理员列表
router.get('/', verifyToken, checkRole('admin'), async (req, res) => {
  try {
    const { page = 1, pageSize = 10, keyword } = req.query;
    const where = keyword
      ? { [Op.or]: [{ username: { [Op.like]: `%${keyword}%` } }, { name: { [Op.like]: `%${keyword}%` } }] }
      : {};
    const { count, rows } = await Admin.findAndCountAll({
      where,
      offset: (page - 1) * pageSize,
      limit: parseInt(pageSize),
      attributes: { exclude: ['password'] },
      order: [['created_at', 'DESC']]
    });
    res.json({ code: 200, data: { list: rows, total: count, page: parseInt(page), pageSize: parseInt(pageSize) } });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 获取单个管理员详情
router.get('/:id', verifyToken, checkRole('admin'), async (req, res) => {
  try {
    const admin = await Admin.findByPk(req.params.id, {
      attributes: { exclude: ['password'] }
    });
    if (!admin) return res.status(404).json({ code: 404, message: '管理员不存在' });
    // 附带角色信息
    let role = null;
    if (admin.role_id) {
      role = await Role.findByPk(admin.role_id);
    }
    res.json({ code: 200, data: { ...admin.toJSON(), role } });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 修改管理员信息
router.put('/:id', verifyToken, checkRole('admin'), async (req, res) => {
  try {
    const { name, phone, role_id } = req.body;
    const admin = await Admin.findByPk(req.params.id);
    if (!admin) return res.status(404).json({ code: 404, message: '管理员不存在' });
    await admin.update({ name, phone, role_id });
    await logAction('admin', req.user.id, '修改管理员', `修改管理员ID: ${req.params.id}`, req.ip);
    res.json({ code: 200, message: '修改成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 重置管理员密码
router.put('/:id/reset-password', verifyToken, checkRole('admin'), async (req, res) => {
  try {
    const { newPassword } = req.body;
    if (!newPassword || newPassword.length < 6) {
      return res.status(422).json({ code: 422, message: '新密码长度不能少于6位' });
    }
    const admin = await Admin.findByPk(req.params.id);
    if (!admin) return res.status(404).json({ code: 404, message: '管理员不存在' });
    admin.password = bcrypt.hashSync(newPassword, 10);
    await admin.save();
    await logAction('admin', req.user.id, '重置密码', `重置管理员ID: ${req.params.id} 的密码`, req.ip);
    res.json({ code: 200, message: '密码重置成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 删除管理员
router.delete('/:id', verifyToken, checkRole('admin'), async (req, res) => {
  try {
    if (parseInt(req.params.id) === req.user.id) {
      return res.status(400).json({ code: 400, message: '不能删除自己的账号' });
    }
    const admin = await Admin.findByPk(req.params.id);
    if (!admin) return res.status(404).json({ code: 404, message: '管理员不存在' });
    await admin.destroy();
    await logAction('admin', req.user.id, '删除管理员', `删除管理员ID: ${req.params.id}`, req.ip);
    res.json({ code: 200, message: '删除成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

module.exports = router;
