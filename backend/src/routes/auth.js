const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { generateToken } = require('../middleware/auth');
const { Admin, Merchant, User, OperationLog } = require('../models');
const { loginRules, registerAdminRules, registerMerchantRules, registerUserRules } = require('../middleware/validate');

// 记录操作日志
const logAction = async (userType, userId, action, detail, ip) => {
  try {
    await OperationLog.create({ user_type: userType, user_id: userId, action, detail, ip });
  } catch (e) { console.error('Log error:', e); }
};

// 管理员登录
router.post('/admin/login', loginRules, async (req, res) => {
  try {
    const { username, password } = req.body;
    const admin = await Admin.findOne({ where: { username } });
    if (!admin || !bcrypt.compareSync(password, admin.password)) {
      return res.status(401).json({ code: 401, message: '账号或密码错误' });
    }
    const token = generateToken({ id: admin.id, role: 'admin', username: admin.username });
    await logAction('admin', admin.id, '登录', '管理员登录', req.ip);
    res.json({ code: 200, data: { token, user: { id: admin.id, username: admin.username, name: admin.name } } });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 管理员注册
router.post('/admin/register', registerAdminRules, async (req, res) => {
  try {
    const { username, password, name, phone } = req.body;
    const exists = await Admin.findOne({ where: { username } });
    if (exists) return res.status(409).json({ code: 409, message: '用户名已存在' });
    const hashedPassword = bcrypt.hashSync(password, 10);
    const admin = await Admin.create({ username, password: hashedPassword, name, phone });
    res.status(201).json({ code: 200, data: { id: admin.id }, message: '注册成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 商家登录
router.post('/merchant/login', loginRules, async (req, res) => {
  try {
    const { username, password } = req.body;
    const merchant = await Merchant.findOne({ where: { username } });
    if (!merchant || !bcrypt.compareSync(password, merchant.password)) {
      return res.status(401).json({ code: 401, message: '账号或密码错误' });
    }
    if (merchant.status === 0) return res.status(403).json({ code: 403, message: '账号已被禁用' });
    const token = generateToken({ id: merchant.id, role: 'merchant', username: merchant.username });
    await logAction('merchant', merchant.id, '登录', '商家登录', req.ip);
    res.json({ code: 200, data: { token, user: { id: merchant.id, username: merchant.username, shop_name: merchant.shop_name } } });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 商家注册
router.post('/merchant/register', registerMerchantRules, async (req, res) => {
  try {
    const { username, password, shop_name, category, phone, address, license, avatar } = req.body;
    const exists = await Merchant.findOne({ where: { username } });
    if (exists) return res.status(409).json({ code: 409, message: '用户名已存在' });
    const hashedPassword = bcrypt.hashSync(password, 10);
    const merchant = await Merchant.create({ username, password: hashedPassword, shop_name, category, phone, address, license, avatar });
    res.status(201).json({ code: 200, data: { id: merchant.id }, message: '注册成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 用户登录
router.post('/user/login', loginRules, async (req, res) => {
  try {
    const { username, password } = req.body;
    const user = await User.findOne({ where: { username } });
    if (!user || !bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ code: 401, message: '账号或密码错误' });
    }
    if (user.status === 0) return res.status(403).json({ code: 403, message: '账号已被禁用' });
    const token = generateToken({ id: user.id, role: 'user', username: user.username });
    res.json({ code: 200, data: { token, user: { id: user.id, username: user.username, name: user.name } } });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

// 用户注册
router.post('/user/register', registerUserRules, async (req, res) => {
  try {
    const { username, password, name, phone, avatar, gender, email } = req.body;
    const exists = await User.findOne({ where: { username } });
    if (exists) return res.status(409).json({ code: 409, message: '用户名已存在' });
    const hashedPassword = bcrypt.hashSync(password, 10);
    const user = await User.create({ username, password: hashedPassword, name, phone, avatar, gender, email });
    res.status(201).json({ code: 200, data: { id: user.id }, message: '注册成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

module.exports = router;
