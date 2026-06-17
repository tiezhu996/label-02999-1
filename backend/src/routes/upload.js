const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const { verifyToken } = require('../middleware/auth');

// 配置 multer 存储
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const name = `${Date.now()}-${Math.random().toString(36).substr(2, 8)}${ext}`;
    cb(null, name);
  }
});

// 文件过滤 - 仅允许图片
const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('仅支持 JPG/PNG/GIF/WEBP 格式的图片'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB
});

// 单文件上传
router.post('/', verifyToken, (req, res) => {
  upload.single('file')(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(422).json({ code: 422, message: '文件大小不能超过 5MB' });
      }
      return res.status(400).json({ code: 400, message: err.message });
    }
    if (err) {
      return res.status(400).json({ code: 400, message: err.message });
    }
    if (!req.file) {
      return res.status(422).json({ code: 422, message: '请选择要上传的文件' });
    }
    const url = `/uploads/${req.file.filename}`;
    res.status(201).json({ code: 200, data: { url, filename: req.file.filename }, message: '上传成功' });
  });
});

module.exports = router;
