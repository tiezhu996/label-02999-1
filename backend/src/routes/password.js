const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const { verifyToken, checkRole } = require('../middleware/auth');
const { Admin, Merchant, User, OperationLog } = require('../models');
const { changePasswordRules } = require('../middleware/validate');

const logAction = async (userType, userId, action, detail, ip) => {
  try {
    await OperationLog.create({ user_type: userType, user_id: userId, action, detail, ip });
  } catch (e) { console.error('Log error:', e); }
};

router.put('/admin/password', verifyToken, checkRole('admin'), changePasswordRules, async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    const admin = await Admin.findByPk(req.user.id);
    if (!admin) return res.status(404).json({ code: 404, message: '管理员不存在' });
    if (!bcrypt.compareSync(oldPassword, admin.password)) {
      return res.status(401).json({ code: 401, message: '原密码错误' });
    }
    admin.password = bcrypt.hashSync(newPassword, 10);
    await admin.save();
    await logAction('admin', req.user.id, '修改密码', '管理员修改密码', req.ip);
    res.json({ code: 200, message: '密码修改成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

router.put('/merchant/password', verifyToken, checkRole('merchant'), changePasswordRules, async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    const merchant = await Merchant.findByPk(req.user.id);
    if (!merchant) return res.status(404).json({ code: 404, message: '商家不存在' });
    if (!bcrypt.compareSync(oldPassword, merchant.password)) {
      return res.status(401).json({ code: 401, message: '原密码错误' });
    }
    merchant.password = bcrypt.hashSync(newPassword, 10);
    await merchant.save();
    await logAction('merchant', req.user.id, '修改密码', '商家修改密码', req.ip);
    res.json({ code: 200, message: '密码修改成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

router.put('/user/password', verifyToken, checkRole('user'), changePasswordRules, async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    const user = await User.findByPk(req.user.id);
    if (!user) return res.status(404).json({ code: 404, message: '用户不存在' });
    if (!bcrypt.compareSync(oldPassword, user.password)) {
      return res.status(401).json({ code: 401, message: '原密码错误' });
    }
    user.password = bcrypt.hashSync(newPassword, 10);
    await user.save();
    await logAction('user', req.user.id, '修改密码', '用户修改密码', req.ip);
    res.json({ code: 200, message: '密码修改成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

module.exports = router;
