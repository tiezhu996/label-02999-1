/**
 * 输入校验中间件
 * 提供通用的输入验证与边界检查
 */

// 手机号格式校验
const isValidPhone = (phone) => /^1[3-9]\d{9}$/.test(phone);

// 邮箱格式校验
const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

// 用户名校验（2-50字符，字母数字下划线）
const isValidUsername = (username) => /^[a-zA-Z0-9_\u4e00-\u9fa5]{2,50}$/.test(username);

// 密码校验（6-50字符）
const isValidPassword = (password) => password && password.length >= 6 && password.length <= 50;

// 通用校验中间件工厂
const validate = (rules) => {
  return (req, res, next) => {
    const errors = [];
    for (const rule of rules) {
      const value = req.body[rule.field];

      // 必填校验
      if (rule.required && (value === undefined || value === null || value === '')) {
        errors.push(`${rule.label || rule.field} 不能为空`);
        continue;
      }

      // 非必填且为空则跳过后续校验
      if (!rule.required && (value === undefined || value === null || value === '')) continue;

      // 类型校验
      if (rule.type === 'phone' && !isValidPhone(value)) {
        errors.push(`${rule.label || rule.field} 格式不正确（需11位手机号）`);
      }
      if (rule.type === 'email' && !isValidEmail(value)) {
        errors.push(`${rule.label || rule.field} 格式不正确`);
      }
      if (rule.type === 'username' && !isValidUsername(value)) {
        errors.push(`${rule.label || rule.field} 格式不正确（2-50字符）`);
      }
      if (rule.type === 'password' && !isValidPassword(value)) {
        errors.push(`${rule.label || rule.field} 长度需在6-50字符之间`);
      }

      // 数值范围校验
      if (rule.type === 'number') {
        const num = Number(value);
        if (isNaN(num)) {
          errors.push(`${rule.label || rule.field} 必须是数字`);
        } else {
          if (rule.min !== undefined && num < rule.min) {
            errors.push(`${rule.label || rule.field} 不能小于 ${rule.min}`);
          }
          if (rule.max !== undefined && num > rule.max) {
            errors.push(`${rule.label || rule.field} 不能大于 ${rule.max}`);
          }
        }
      }

      // 字符串长度校验
      if (rule.type === 'string' && typeof value === 'string') {
        if (rule.minLength && value.length < rule.minLength) {
          errors.push(`${rule.label || rule.field} 长度不能少于 ${rule.minLength} 字符`);
        }
        if (rule.maxLength && value.length > rule.maxLength) {
          errors.push(`${rule.label || rule.field} 长度不能超过 ${rule.maxLength} 字符`);
        }
      }
    }

    if (errors.length > 0) {
      return res.status(422).json({ code: 422, message: errors[0], errors });
    }
    next();
  };
};

// 预定义校验规则集
const registerAdminRules = validate([
  { field: 'username', label: '用户名', required: true, type: 'username' },
  { field: 'password', label: '密码', required: true, type: 'password' },
  { field: 'phone', label: '手机号', type: 'phone' }
]);

const registerMerchantRules = validate([
  { field: 'username', label: '用户名', required: true, type: 'username' },
  { field: 'password', label: '密码', required: true, type: 'password' },
  { field: 'shop_name', label: '店铺名称', required: true, type: 'string', minLength: 2, maxLength: 100 },
  { field: 'phone', label: '手机号', required: true, type: 'phone' }
]);

const registerUserRules = validate([
  { field: 'username', label: '用户名', required: true, type: 'username' },
  { field: 'password', label: '密码', required: true, type: 'password' },
  { field: 'phone', label: '手机号', type: 'phone' },
  { field: 'email', label: '邮箱', type: 'email' }
]);

const loginRules = validate([
  { field: 'username', label: '用户名', required: true },
  { field: 'password', label: '密码', required: true }
]);

const createProductRules = validate([
  { field: 'name', label: '商品名称', required: true, type: 'string', minLength: 1, maxLength: 200 },
  { field: 'price', label: '商品价格', required: true, type: 'number', min: 0, max: 9999999.99 },
  { field: 'stock', label: '库存', type: 'number', min: 0, max: 9999999 }
]);

const createReviewRules = validate([
  { field: 'order_id', label: '订单ID', required: true },
  { field: 'rating', label: '评分', required: true, type: 'number', min: 1, max: 5 }
]);

const changePasswordRules = validate([
  { field: 'oldPassword', label: '原密码', required: true },
  { field: 'newPassword', label: '新密码', required: true, type: 'password' }
]);

module.exports = {
  validate,
  loginRules,
  registerAdminRules,
  registerMerchantRules,
  registerUserRules,
  createProductRules,
  createReviewRules,
  changePasswordRules
};
