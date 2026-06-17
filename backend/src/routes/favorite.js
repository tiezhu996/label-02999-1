const express = require('express');
const router = express.Router();
const { verifyToken, checkRole } = require('../middleware/auth');
const { Favorite, Product, Merchant } = require('../models');

router.get('/', verifyToken, checkRole('user'), async (req, res) => {
  try {
    const { page = 1, pageSize = 10 } = req.query;
    const { count, rows } = await Favorite.findAndCountAll({
      where: { user_id: req.user.id },
      offset: (page - 1) * pageSize, limit: parseInt(pageSize),
      include: [{ model: Product, include: [{ model: Merchant, attributes: ['id', 'shop_name'] }] }],
      order: [['created_at', 'DESC']]
    });
    res.json({ code: 200, data: { list: rows, total: count, page: parseInt(page), pageSize: parseInt(pageSize) } });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

router.post('/', verifyToken, checkRole('user'), async (req, res) => {
  try {
    const { product_id } = req.body;
    if (!product_id) return res.status(422).json({ code: 422, message: '商品ID不能为空' });
    const exists = await Favorite.findOne({ where: { user_id: req.user.id, product_id } });
    if (exists) return res.status(409).json({ code: 409, message: '已收藏该商品' });
    await Favorite.create({ user_id: req.user.id, product_id });
    res.status(201).json({ code: 200, message: '收藏成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

router.delete('/:product_id', verifyToken, checkRole('user'), async (req, res) => {
  try {
    const deleted = await Favorite.destroy({ where: { user_id: req.user.id, product_id: req.params.product_id } });
    if (!deleted) return res.status(404).json({ code: 404, message: '收藏记录不存在' });
    res.json({ code: 200, message: '取消收藏成功' });
  } catch (error) {
    res.status(500).json({ code: 500, message: error.message });
  }
});

module.exports = router;
