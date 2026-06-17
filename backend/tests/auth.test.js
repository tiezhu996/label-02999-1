/**
 * 认证中间件单元测试
 */
const jwt = require('jsonwebtoken');

// Mock models before requiring auth
jest.mock('../src/models', () => ({
  Admin: { findByPk: jest.fn() },
  Role: { findByPk: jest.fn() }
}));

const { generateToken, verifyToken, checkRole, checkPermission } = require('../src/middleware/auth');
const { Admin, Role } = require('../src/models');

const mockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('auth middleware', () => {
  describe('generateToken', () => {
    test('should generate a valid JWT token', () => {
      const token = generateToken({ id: 1, role: 'admin', username: 'admin' });
      expect(token).toBeTruthy();
      expect(typeof token).toBe('string');
    });

    test('should contain correct payload', () => {
      const token = generateToken({ id: 1, role: 'admin', username: 'admin' });
      const decoded = jwt.decode(token);
      expect(decoded.id).toBe(1);
      expect(decoded.role).toBe('admin');
      expect(decoded.username).toBe('admin');
    });
  });

  describe('verifyToken', () => {
    test('should reject request without token', () => {
      const req = { headers: {} };
      const res = mockRes();
      const next = jest.fn();
      verifyToken(req, res, next);
      expect(res.status).toHaveBeenCalledWith(401);
      expect(next).not.toHaveBeenCalled();
    });

    test('should reject invalid token', () => {
      const req = { headers: { authorization: 'Bearer invalid-token' } };
      const res = mockRes();
      const next = jest.fn();
      verifyToken(req, res, next);
      expect(res.status).toHaveBeenCalledWith(401);
      expect(next).not.toHaveBeenCalled();
    });

    test('should accept valid token and set req.user', () => {
      const token = generateToken({ id: 1, role: 'admin', username: 'admin' });
      const req = { headers: { authorization: `Bearer ${token}` } };
      const res = mockRes();
      const next = jest.fn();
      verifyToken(req, res, next);
      expect(next).toHaveBeenCalled();
      expect(req.user.id).toBe(1);
      expect(req.user.role).toBe('admin');
    });
  });

  describe('checkRole', () => {
    test('should allow matching role', () => {
      const middleware = checkRole('admin');
      const req = { user: { role: 'admin' } };
      const res = mockRes();
      const next = jest.fn();
      middleware(req, res, next);
      expect(next).toHaveBeenCalled();
    });

    test('should reject non-matching role', () => {
      const middleware = checkRole('admin');
      const req = { user: { role: 'user' } };
      const res = mockRes();
      const next = jest.fn();
      middleware(req, res, next);
      expect(res.status).toHaveBeenCalledWith(403);
      expect(next).not.toHaveBeenCalled();
    });

    test('should allow multiple roles', () => {
      const middleware = checkRole('admin', 'merchant');
      const req = { user: { role: 'merchant' } };
      const res = mockRes();
      const next = jest.fn();
      middleware(req, res, next);
      expect(next).toHaveBeenCalled();
    });
  });

  describe('checkPermission', () => {
    beforeEach(() => {
      jest.clearAllMocks();
    });

    test('should pass for non-admin roles', async () => {
      const middleware = checkPermission('user_manage');
      const req = { user: { id: 1, role: 'merchant' } };
      const res = mockRes();
      const next = jest.fn();
      await middleware(req, res, next);
      expect(next).toHaveBeenCalled();
    });

    test('should pass for admin without role_id (backward compatible)', async () => {
      Admin.findByPk.mockResolvedValue({ id: 1, role_id: null });
      const middleware = checkPermission('user_manage');
      const req = { user: { id: 1, role: 'admin' } };
      const res = mockRes();
      const next = jest.fn();
      await middleware(req, res, next);
      expect(next).toHaveBeenCalled();
    });

    test('should pass for admin with "all" permission', async () => {
      Admin.findByPk.mockResolvedValue({ id: 1, role_id: 1 });
      Role.findByPk.mockResolvedValue({ id: 1, permissions: '["all"]' });
      const middleware = checkPermission('user_manage');
      const req = { user: { id: 1, role: 'admin' } };
      const res = mockRes();
      const next = jest.fn();
      await middleware(req, res, next);
      expect(next).toHaveBeenCalled();
    });

    test('should pass for admin with matching permission', async () => {
      Admin.findByPk.mockResolvedValue({ id: 1, role_id: 2 });
      Role.findByPk.mockResolvedValue({ id: 2, permissions: '["user_manage","merchant_manage"]' });
      const middleware = checkPermission('user_manage');
      const req = { user: { id: 1, role: 'admin' } };
      const res = mockRes();
      const next = jest.fn();
      await middleware(req, res, next);
      expect(next).toHaveBeenCalled();
    });

    test('should reject admin without matching permission', async () => {
      Admin.findByPk.mockResolvedValue({ id: 1, role_id: 3 });
      Role.findByPk.mockResolvedValue({ id: 3, permissions: '["product_audit"]' });
      const middleware = checkPermission('user_manage');
      const req = { user: { id: 1, role: 'admin' } };
      const res = mockRes();
      const next = jest.fn();
      await middleware(req, res, next);
      expect(res.status).toHaveBeenCalledWith(403);
      expect(next).not.toHaveBeenCalled();
    });

    test('should reject when admin not found', async () => {
      Admin.findByPk.mockResolvedValue(null);
      const middleware = checkPermission('user_manage');
      const req = { user: { id: 999, role: 'admin' } };
      const res = mockRes();
      const next = jest.fn();
      await middleware(req, res, next);
      expect(res.status).toHaveBeenCalledWith(403);
    });
  });
});
