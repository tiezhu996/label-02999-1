const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const { Admin, Merchant, User } = require('../models');

router.get('/', verifyToken, async (req, res) => {
  try {
    let user;
    if (req.user.role === 'admin') {
      user = await Admin.findByPk(req.user.id, { attributes: { exclude: ['password'] } });
    } else if (req.user.role === 'merchant') {
      user = await Merchant.findByPk(req.user.id, { attributes: { exclude: ['password'] } });
    } else {
      user = await User.findByPk(req.user.id, { attributes: { exclude: ['password'] } });
    }
    if (!user) return res.status(404).json({ code: 404, message: '用户不存在' });
    res.json({ code: 200, data: { ...user.toJSON(), role: req.user.role } });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

module.exports = router;
