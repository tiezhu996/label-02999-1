const express = require('express');
const router = express.Router();
const { verifyToken, checkRole, checkPermission } = require('../middleware/auth');
const { Category, OperationLog } = require('../models');

const logAction = async (userType, userId, action, detail, ip) => {
  try {
    await OperationLog.create({ user_type: userType, user_id: userId, action, detail, ip });
  } catch (e) { console.error('Log error:', e); }
};

router.get('/', async (req, res) => {
  try {
    const categories = await Category.findAll({ order: [['sort_order', 'ASC']] });
    res.json({ code: 200, data: categories });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

router.post('/', verifyToken, checkRole('admin'), checkPermission('category_manage'), async (req, res) => {
  try {
    const { name, parent_id, sort_order } = req.body;
    if (!name || !name.trim()) {
      return res.status(422).json({ code: 422, message: '分类名称不能为空' });
    }
    const category = await Category.create({ name, parent_id: parent_id || 0, sort_order: sort_order || 0 });
    await logAction('admin', req.user.id, '添加分类', `添加分类: ${name}`, req.ip);
    res.status(201).json({ code: 200, data: category, message: '添加成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

router.put('/:id', verifyToken, checkRole('admin'), checkPermission('category_manage'), async (req, res) => {
  try {
    const { name, parent_id, sort_order } = req.body;
    const category = await Category.findByPk(req.params.id);
    if (!category) return res.status(404).json({ code: 404, message: '分类不存在' });
    await category.update({ name, parent_id, sort_order });
    await logAction('admin', req.user.id, '修改分类', `修改分类ID: ${req.params.id}`, req.ip);
    res.json({ code: 200, message: '修改成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

router.delete('/:id', verifyToken, checkRole('admin'), checkPermission('category_manage'), async (req, res) => {
  try {
    const category = await Category.findByPk(req.params.id);
    if (!category) return res.status(404).json({ code: 404, message: '分类不存在' });
    await category.destroy();
    await logAction('admin', req.user.id, '删除分类', `删除分类ID: ${req.params.id}`, req.ip);
    res.json({ code: 200, message: '删除成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

module.exports = router;
