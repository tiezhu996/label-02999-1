const express = require('express');
const router = express.Router();
const { verifyToken, checkRole } = require('../middleware/auth');
const { Role, Admin, OperationLog } = require('../models');

const logAction = async (userType, userId, action, detail, ip) => {
  try {
    await OperationLog.create({ user_type: userType, user_id: userId, action, detail, ip });
  } catch (e) { console.error('Log error:', e); }
};

router.get('/', verifyToken, checkRole('admin'), async (req, res) => {
  try {
    const roles = await Role.findAll();
    res.json({ code: 200, data: roles });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

router.post('/', verifyToken, checkRole('admin'), async (req, res) => {
  try {
    const { name, permissions } = req.body;
    if (!name || !name.trim()) {
      return res.status(422).json({ code: 422, message: '角色名称不能为空' });
    }
    const role = await Role.create({ name, permissions: JSON.stringify(permissions) });
    await logAction('admin', req.user.id, '创建角色', `创建角色: ${name}`, req.ip);
    res.status(201).json({ code: 200, data: role, message: '创建成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

router.put('/:id', verifyToken, checkRole('admin'), async (req, res) => {
  try {
    const { name, permissions } = req.body;
    const role = await Role.findByPk(req.params.id);
    if (!role) return res.status(404).json({ code: 404, message: '角色不存在' });
    await role.update({ name, permissions: JSON.stringify(permissions) });
    await logAction('admin', req.user.id, '修改角色', `修改角色ID: ${req.params.id}`, req.ip);
    res.json({ code: 200, message: '修改成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

router.delete('/:id', verifyToken, checkRole('admin'), async (req, res) => {
  try {
    const role = await Role.findByPk(req.params.id);
    if (!role) return res.status(404).json({ code: 404, message: '角色不存在' });
    await role.destroy();
    await logAction('admin', req.user.id, '删除角色', `删除角色ID: ${req.params.id}`, req.ip);
    res.json({ code: 200, message: '删除成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 为管理员分配角色
router.put('/assign/:adminId', verifyToken, checkRole('admin'), async (req, res) => {
  try {
    const { role_id } = req.body;
    const admin = await Admin.findByPk(req.params.adminId);
    if (!admin) return res.status(404).json({ code: 404, message: '管理员不存在' });
    if (role_id) {
      const role = await Role.findByPk(role_id);
      if (!role) return res.status(404).json({ code: 404, message: '角色不存在' });
    }
    await admin.update({ role_id: role_id || null });
    await logAction('admin', req.user.id, '分配角色', `为管理员ID: ${req.params.adminId} 分配角色ID: ${role_id}`, req.ip);
    res.json({ code: 200, message: '角色分配成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

module.exports = router;
