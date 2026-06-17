const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const { OperationLog } = require('../models');

router.get('/', verifyToken, async (req, res) => {
  try {
    const { page = 1, pageSize = 10 } = req.query;
    const where = { user_type: req.user.role, user_id: req.user.id };
    const { count, rows } = await OperationLog.findAndCountAll({
      where, offset: (page - 1) * pageSize, limit: parseInt(pageSize),
      order: [['created_at', 'DESC']]
    });
    res.json({ code: 200, data: { list: rows, total: count, page: parseInt(page), pageSize: parseInt(pageSize) } });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

module.exports = router;
