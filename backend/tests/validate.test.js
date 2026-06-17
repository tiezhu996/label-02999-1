/**
 * 输入校验中间件单元测试
 */

// Mock express req/res/next
const mockReq = (body = {}) => ({ body });
const mockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};
const mockNext = jest.fn();

const { validate, loginRules, registerAdminRules, registerMerchantRules, registerUserRules, createProductRules, createReviewRules, changePasswordRules } = require('../src/middleware/validate');

describe('validate middleware', () => {
  beforeEach(() => {
    mockNext.mockClear();
  });

  describe('loginRules', () => {
    test('should pass with valid credentials', () => {
      const req = mockReq({ username: 'admin', password: 'admin123' });
      const res = mockRes();
      loginRules(req, res, mockNext);
      expect(mockNext).toHaveBeenCalled();
    });

    test('should fail without username', () => {
      const req = mockReq({ password: 'admin123' });
      const res = mockRes();
      loginRules(req, res, mockNext);
      expect(res.status).toHaveBeenCalledWith(422);
      expect(mockNext).not.toHaveBeenCalled();
    });

    test('should fail without password', () => {
      const req = mockReq({ username: 'admin' });
      const res = mockRes();
      loginRules(req, res, mockNext);
      expect(res.status).toHaveBeenCalledWith(422);
      expect(mockNext).not.toHaveBeenCalled();
    });
  });

  describe('registerAdminRules', () => {
    test('should pass with valid data', () => {
      const req = mockReq({ username: 'newadmin', password: 'pass123' });
      const res = mockRes();
      registerAdminRules(req, res, mockNext);
      expect(mockNext).toHaveBeenCalled();
    });

    test('should fail with short password', () => {
      const req = mockReq({ username: 'newadmin', password: '123' });
      const res = mockRes();
      registerAdminRules(req, res, mockNext);
      expect(res.status).toHaveBeenCalledWith(422);
    });

    test('should validate phone format when provided', () => {
      const req = mockReq({ username: 'newadmin', password: 'pass123', phone: '123' });
      const res = mockRes();
      registerAdminRules(req, res, mockNext);
      expect(res.status).toHaveBeenCalledWith(422);
    });

    test('should pass with valid phone', () => {
      const req = mockReq({ username: 'newadmin', password: 'pass123', phone: '13800000000' });
      const res = mockRes();
      registerAdminRules(req, res, mockNext);
      expect(mockNext).toHaveBeenCalled();
    });
  });

  describe('registerMerchantRules', () => {
    test('should pass with valid data', () => {
      const req = mockReq({ username: 'shop1', password: 'pass123', shop_name: '测试店铺', phone: '13800000001' });
      const res = mockRes();
      registerMerchantRules(req, res, mockNext);
      expect(mockNext).toHaveBeenCalled();
    });

    test('should fail without shop_name', () => {
      const req = mockReq({ username: 'shop1', password: 'pass123', phone: '13800000001' });
      const res = mockRes();
      registerMerchantRules(req, res, mockNext);
      expect(res.status).toHaveBeenCalledWith(422);
    });

    test('should fail with invalid phone', () => {
      const req = mockReq({ username: 'shop1', password: 'pass123', shop_name: '测试店铺', phone: 'abc' });
      const res = mockRes();
      registerMerchantRules(req, res, mockNext);
      expect(res.status).toHaveBeenCalledWith(422);
    });
  });

  describe('registerUserRules', () => {
    test('should pass with valid data', () => {
      const req = mockReq({ username: 'user1', password: 'pass123' });
      const res = mockRes();
      registerUserRules(req, res, mockNext);
      expect(mockNext).toHaveBeenCalled();
    });

    test('should validate email format when provided', () => {
      const req = mockReq({ username: 'user1', password: 'pass123', email: 'invalid' });
      const res = mockRes();
      registerUserRules(req, res, mockNext);
      expect(res.status).toHaveBeenCalledWith(422);
    });

    test('should pass with valid email', () => {
      const req = mockReq({ username: 'user1', password: 'pass123', email: 'test@example.com' });
      const res = mockRes();
      registerUserRules(req, res, mockNext);
      expect(mockNext).toHaveBeenCalled();
    });
  });

  describe('createProductRules', () => {
    test('should pass with valid product data', () => {
      const req = mockReq({ name: '测试商品', price: 99.99 });
      const res = mockRes();
      createProductRules(req, res, mockNext);
      expect(mockNext).toHaveBeenCalled();
    });

    test('should fail with negative price', () => {
      const req = mockReq({ name: '测试商品', price: -10 });
      const res = mockRes();
      createProductRules(req, res, mockNext);
      expect(res.status).toHaveBeenCalledWith(422);
    });

    test('should fail without name', () => {
      const req = mockReq({ price: 99.99 });
      const res = mockRes();
      createProductRules(req, res, mockNext);
      expect(res.status).toHaveBeenCalledWith(422);
    });

    test('should fail with negative stock', () => {
      const req = mockReq({ name: '测试商品', price: 99.99, stock: -5 });
      const res = mockRes();
      createProductRules(req, res, mockNext);
      expect(res.status).toHaveBeenCalledWith(422);
    });
  });

  describe('createReviewRules', () => {
    test('should pass with valid review data', () => {
      const req = mockReq({ order_id: 1, rating: 5 });
      const res = mockRes();
      createReviewRules(req, res, mockNext);
      expect(mockNext).toHaveBeenCalled();
    });

    test('should fail with rating > 5', () => {
      const req = mockReq({ order_id: 1, rating: 6 });
      const res = mockRes();
      createReviewRules(req, res, mockNext);
      expect(res.status).toHaveBeenCalledWith(422);
    });

    test('should fail with rating < 1', () => {
      const req = mockReq({ order_id: 1, rating: 0 });
      const res = mockRes();
      createReviewRules(req, res, mockNext);
      expect(res.status).toHaveBeenCalledWith(422);
    });

    test('should fail without order_id', () => {
      const req = mockReq({ rating: 5 });
      const res = mockRes();
      createReviewRules(req, res, mockNext);
      expect(res.status).toHaveBeenCalledWith(422);
    });
  });

  describe('changePasswordRules', () => {
    test('should pass with valid passwords', () => {
      const req = mockReq({ oldPassword: 'old123', newPassword: 'new123' });
      const res = mockRes();
      changePasswordRules(req, res, mockNext);
      expect(mockNext).toHaveBeenCalled();
    });

    test('should fail with short new password', () => {
      const req = mockReq({ oldPassword: 'old123', newPassword: '12' });
      const res = mockRes();
      changePasswordRules(req, res, mockNext);
      expect(res.status).toHaveBeenCalledWith(422);
    });
  });
});

describe('custom validate factory', () => {
  test('should validate number range', () => {
    const middleware = validate([
      { field: 'score', label: '分数', required: true, type: 'number', min: 0, max: 100 }
    ]);
    const req = mockReq({ score: 150 });
    const res = mockRes();
    const next = jest.fn();
    middleware(req, res, next);
    expect(res.status).toHaveBeenCalledWith(422);
    expect(next).not.toHaveBeenCalled();
  });

  test('should validate string length', () => {
    const middleware = validate([
      { field: 'title', label: '标题', required: true, type: 'string', minLength: 2, maxLength: 10 }
    ]);
    const req = mockReq({ title: 'a' });
    const res = mockRes();
    const next = jest.fn();
    middleware(req, res, next);
    expect(res.status).toHaveBeenCalledWith(422);
  });

  test('should skip optional empty fields', () => {
    const middleware = validate([
      { field: 'nickname', label: '昵称', type: 'string', minLength: 2 }
    ]);
    const req = mockReq({});
    const res = mockRes();
    const next = jest.fn();
    middleware(req, res, next);
    expect(next).toHaveBeenCalled();
  });
});
