const express = require('express');
const router = express.Router();
const { verifyToken, checkRole, checkPermission } = require('../middleware/auth');
const { Merchant, OperationLog } = require('../models');
const { Op } = require('sequelize');

const logAction = async (userType, userId, action, detail, ip) => {
  try {
    await OperationLog.create({ user_type: userType, user_id: userId, action, detail, ip });
  } catch (e) { console.error('Log error:', e); }
};

router.get('/', verifyToken, checkRole('admin'), checkPermission('merchant_manage'), async (req, res) => {
  try {
    const { page = 1, pageSize = 10, keyword } = req.query;
    const where = keyword ? { [Op.or]: [{ username: { [Op.like]: `%${keyword}%` } }, { shop_name: { [Op.like]: `%${keyword}%` } }] } : {};
    const { count, rows } = await Merchant.findAndCountAll({
      where, offset: (page - 1) * pageSize, limit: parseInt(pageSize),
      attributes: { exclude: ['password'] }
    });
    res.json({ code: 200, data: { list: rows, total: count, page: parseInt(page), pageSize: parseInt(pageSize) } });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

router.put('/:id', verifyToken, checkRole('admin'), checkPermission('merchant_manage'), async (req, res) => {
  try {
    const { shop_name, category, phone, address, status } = req.body;
    if (phone && !/^1[3-9]\d{9}$/.test(phone)) {
      return res.status(422).json({ code: 422, message: '手机号格式不正确' });
    }
    const merchant = await Merchant.findByPk(req.params.id);
    if (!merchant) return res.status(404).json({ code: 404, message: '商家不存在' });
    await merchant.update({ shop_name, category, phone, address, status });
    await logAction('admin', req.user.id, '修改商家', `修改商家ID: ${req.params.id}`, req.ip);
    res.json({ code: 200, message: '修改成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

router.delete('/:id', verifyToken, checkRole('admin'), checkPermission('merchant_manage'), async (req, res) => {
  try {
    const merchant = await Merchant.findByPk(req.params.id);
    if (!merchant) return res.status(404).json({ code: 404, message: '商家不存在' });
    await merchant.destroy();
    await logAction('admin', req.user.id, '删除商家', `删除商家ID: ${req.params.id}`, req.ip);
    res.json({ code: 200, message: '删除成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

module.exports = router;
