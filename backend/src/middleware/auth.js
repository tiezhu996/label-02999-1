const jwt = require('jsonwebtoken');
const { Admin, Role } = require('../models');

const isProduction = process.env.NODE_ENV === 'production';
const JWT_SECRET = process.env.JWT_SECRET;

// 已知的弱默认值黑名单，生产环境禁止使用
const KNOWN_WEAK_SECRETS = [
  'default-dev-secret-change-in-production',
  'dev-only-secret-do-not-use-in-production',
  'product-mgmt-system-jwt-secret-2026',
  'secret',
  'jwt-secret',
  'your-strong-random-secret-here',
  'change-me',
];

if (isProduction) {
  if (!JWT_SECRET) {
    console.error('❌ FATAL: JWT_SECRET 环境变量未设置。生产环境必须通过环境变量提供强密钥！');
    process.exit(1);
  }
  if (KNOWN_WEAK_SECRETS.includes(JWT_SECRET) || JWT_SECRET.length < 16) {
    console.error('❌ FATAL: JWT_SECRET 为已知弱默认值或长度不足16字符，生产环境禁止使用！请生成强随机密钥：openssl rand -base64 32');
    process.exit(1);
  }
}
if (!JWT_SECRET) {
  console.warn('⚠️  WARNING: JWT_SECRET 未设置，使用开发默认值。生产环境请务必配置 JWT_SECRET 环境变量！');
}
const SECRET = JWT_SECRET || 'dev-only-secret-do-not-use-in-production';

const generateToken = (payload) => {
  return jwt.sign(payload, SECRET, { expiresIn: '7d' });
};

const verifyToken = (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({ code: 401, message: '未登录' });
  }
  try {
    const decoded = jwt.verify(token, SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ code: 401, message: 'token无效' });
  }
};

const checkRole = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ code: 403, message: '无权限' });
    }
    next();
  };
};

// 动态权限校验中间件 - 从数据库读取管理员角色的permissions字段进行校验
const checkPermission = (requiredPermission) => {
  return async (req, res, next) => {
    try {
      // 非管理员角色直接通过（由checkRole控制）
      if (req.user.role !== 'admin') return next();
      
      const admin = await Admin.findByPk(req.user.id);
      if (!admin) return res.status(403).json({ code: 403, message: '管理员不存在' });
      
      // 没有分配角色的管理员，默认拥有所有权限（向后兼容）
      if (!admin.role_id) return next();
      
      const role = await Role.findByPk(admin.role_id);
      if (!role) return res.status(403).json({ code: 403, message: '角色不存在' });
      
      let permissions = [];
      try {
        permissions = JSON.parse(role.permissions || '[]');
      } catch (e) {
        permissions = [];
      }
      
      // "all" 权限表示超级管理员
      if (permissions.includes('all')) return next();
      
      if (!permissions.includes(requiredPermission)) {
        return res.status(403).json({ code: 403, message: `无权限执行此操作，需要 ${requiredPermission} 权限` });
      }
      
      next();
    } catch (error) {
      res.status(500).json({ code: 500, message: '权限校验失败' });
    }
  };
};

module.exports = { generateToken, verifyToken, checkRole, checkPermission };
