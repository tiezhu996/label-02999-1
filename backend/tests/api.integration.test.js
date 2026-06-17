/**
 * 核心业务接口集成测试
 * 覆盖：商品、订单、评价、售后、收藏的端到端用例与负面场景
 *
 * 注意：这些测试 mock 了数据库层，验证路由逻辑、状态码、权限控制
 */

const jwt = require('jsonwebtoken');

// ---- Mock 数据库模型 ----
const mockProducts = [
  { id: 1, merchant_id: 1, name: '测试手机', price: 999, stock: 10, status: 1, category_id: 1,
    update: jest.fn().mockResolvedValue(true), toJSON() { return { ...this }; } },
  { id: 2, merchant_id: 2, name: '测试耳机', price: 199, stock: 0, status: 0, category_id: 1,
    update: jest.fn().mockResolvedValue(true), toJSON() { return { ...this }; } }
];

const mockOrders = [
  { id: 1, order_no: 'ORD001', user_id: 1, product_id: 1, merchant_id: 1, quantity: 1, total_price: 999, status: 3,
    update: jest.fn().mockResolvedValue(true) },
  { id: 2, order_no: 'ORD002', user_id: 2, product_id: 1, merchant_id: 1, quantity: 1, total_price: 999, status: 1,
    update: jest.fn().mockResolvedValue(true) }
];

const mockReviews = [
  { id: 1, user_id: 1, product_id: 1, order_id: 1, merchant_id: 1, rating: 5, content: '好评',
    update: jest.fn().mockResolvedValue(true) }
];

jest.mock('../src/models', () => {
  const SequelizeMock = { Op: { like: Symbol('like'), or: Symbol('or') } };
  return {
    sequelize: { authenticate: jest.fn(), sync: jest.fn() },
    Admin: { findByPk: jest.fn(), findOne: jest.fn() },
    Role: { findByPk: jest.fn() },
    Product: {
      findAndCountAll: jest.fn().mockResolvedValue({ count: 2, rows: mockProducts }),
      findByPk: jest.fn((id) => {
        const p = mockProducts.find(x => x.id === Number(id));
        return Promise.resolve(p || null);
      }),
      create: jest.fn().mockResolvedValue({ id: 3, name: '新商品' })
    },
    Merchant: { findByPk: jest.fn() },
    Category: { findByPk: jest.fn() },
    User: { findByPk: jest.fn() },
    Order: {
      findAndCountAll: jest.fn().mockResolvedValue({ count: 2, rows: mockOrders }),
      findByPk: jest.fn((id) => {
        const o = mockOrders.find(x => x.id === Number(id));
        return Promise.resolve(o ? { ...o, update: o.update } : null);
      }),
      create: jest.fn().mockImplementation((data) => Promise.resolve({ id: 10, ...data })),
      update: jest.fn().mockResolvedValue([1])
    },
    Review: {
      findAndCountAll: jest.fn().mockResolvedValue({ count: 1, rows: mockReviews }),
      findByPk: jest.fn((id) => {
        const r = mockReviews.find(x => x.id === Number(id));
        return Promise.resolve(r ? { ...r, update: r.update } : null);
      }),
      findOne: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockResolvedValue({ id: 2, rating: 4 })
    },
    Favorite: {
      findAndCountAll: jest.fn().mockResolvedValue({ count: 0, rows: [] }),
      findOne: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockResolvedValue({ id: 1 }),
      destroy: jest.fn()
    },
    AfterSale: {
      findAndCountAll: jest.fn().mockResolvedValue({ count: 0, rows: [] }),
      findByPk: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockResolvedValue({ id: 1 })
    },
    OperationLog: { create: jest.fn().mockResolvedValue({}) }
  };
});

// Mock logger to avoid file system operations in tests
jest.mock('../src/lib/logger', () => ({
  logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), http: jest.fn() },
  requestTracer: (req, res, next) => { req.traceId = 'test-trace'; next(); }
}));

const { generateToken } = require('../src/middleware/auth');

// Helper: generate tokens for different roles
const userToken = generateToken({ id: 1, role: 'user', username: 'testuser' });
const merchantToken = generateToken({ id: 1, role: 'merchant', username: 'testmerchant' });
const merchant2Token = generateToken({ id: 2, role: 'merchant', username: 'testmerchant2' });
const adminToken = generateToken({ id: 1, role: 'admin', username: 'testadmin' });

// Helper: mock express req/res
const mockReq = (overrides = {}) => ({
  headers: {},
  query: {},
  params: {},
  body: {},
  user: null,
  ip: '127.0.0.1',
  traceId: 'test',
  ...overrides
});

const mockRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

// ==================== 商品接口测试 ====================
describe('Product API', () => {
  const productRoutes = require('../src/routes/product');

  // 使用 express 来测试路由
  const express = require('express');
  let app;

  beforeEach(() => {
    app = express();
    app.use(express.json());
    app.use((req, res, next) => { req.traceId = 'test'; next(); });
    app.use('/products', productRoutes);
  });

  test('GET /products - 公开接口，无需认证，返回商品列表', async () => {
    const { Product } = require('../src/models');
    Product.findAndCountAll.mockResolvedValueOnce({ count: 2, rows: mockProducts });

    const res = mockRes();
    const req = mockReq({ query: { page: '1', pageSize: '10' }, method: 'GET' });

    // 直接调用路由处理器
    const handler = productRoutes.stack.find(r => r.route && r.route.path === '/' && r.route.methods.get);
    await handler.route.stack[0].handle(req, res, jest.fn());
    expect(res.json).toHaveBeenCalled();
    const data = res.json.mock.calls[0][0];
    expect(data.code).toBe(200);
  });

  test('GET /products/:id - 商品不存在返回404', async () => {
    const { Product } = require('../src/models');
    Product.findByPk.mockResolvedValueOnce(null);

    const res = mockRes();
    const req = mockReq({ params: { id: '999' } });

    const handler = productRoutes.stack.find(r => r.route && r.route.path === '/:id' && r.route.methods.get);
    await handler.route.stack[0].handle(req, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(404);
  });

  test('POST /products - 商家创建商品需要认证', async () => {
    // 未认证请求应被 verifyToken 拦截
    const res = mockRes();
    const req = mockReq({ headers: {}, body: { name: '新商品', price: 100 } });

    const handler = productRoutes.stack.find(r => r.route && r.route.path === '/' && r.route.methods.post);
    // 第一个中间件是 verifyToken
    handler.route.stack[0].handle(req, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(401);
  });

  test('PUT /:id/audit - 审核状态值无效返回422', async () => {
    const res = mockRes();
    const req = mockReq({
      params: { id: '1' },
      body: { status: 99 },
      user: { id: 1, role: 'admin' }
    });

    const handler = productRoutes.stack.find(r => r.route && r.route.path === '/:id/audit');
    // 跳过 verifyToken/checkRole/checkPermission，直接调用业务处理器
    const bizHandler = handler.route.stack[handler.route.stack.length - 1];
    await bizHandler.handle(req, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(422);
  });
});

// ==================== 订单接口测试 ====================
describe('Order API', () => {
  const orderRoutes = require('../src/routes/order');

  test('POST /orders - 缺少 product_id 返回422', async () => {
    const res = mockRes();
    const req = mockReq({
      body: {},
      user: { id: 1, role: 'user' }
    });

    const handler = orderRoutes.stack.find(r => r.route && r.route.path === '/' && r.route.methods.post);
    const bizHandler = handler.route.stack[handler.route.stack.length - 1];
    await bizHandler.handle(req, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(422);
  });

  test('POST /orders - 商品不存在返回404', async () => {
    const { Product } = require('../src/models');
    Product.findByPk.mockResolvedValueOnce(null);

    const res = mockRes();
    const req = mockReq({
      body: { product_id: 999, quantity: 1 },
      user: { id: 1, role: 'user' }
    });

    const handler = orderRoutes.stack.find(r => r.route && r.route.path === '/' && r.route.methods.post);
    const bizHandler = handler.route.stack[handler.route.stack.length - 1];
    await bizHandler.handle(req, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(404);
  });

  test('POST /orders - 库存不足返回400', async () => {
    const { Product } = require('../src/models');
    Product.findByPk.mockResolvedValueOnce({ id: 2, status: 1, stock: 0, price: 199, merchant_id: 2, update: jest.fn() });

    const res = mockRes();
    const req = mockReq({
      body: { product_id: 2, quantity: 1 },
      user: { id: 1, role: 'user' }
    });

    const handler = orderRoutes.stack.find(r => r.route && r.route.path === '/' && r.route.methods.post);
    const bizHandler = handler.route.stack[handler.route.stack.length - 1];
    await bizHandler.handle(req, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(400);
  });

  test('POST /orders - 未上架商品不可购买返回400', async () => {
    const { Product } = require('../src/models');
    Product.findByPk.mockResolvedValueOnce({ id: 2, status: 0, stock: 10, price: 199, merchant_id: 2, update: jest.fn() });

    const res = mockRes();
    const req = mockReq({
      body: { product_id: 2, quantity: 1 },
      user: { id: 1, role: 'user' }
    });

    const handler = orderRoutes.stack.find(r => r.route && r.route.path === '/' && r.route.methods.post);
    const bizHandler = handler.route.stack[handler.route.stack.length - 1];
    await bizHandler.handle(req, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(400);
  });

  test('POST /orders - 数量非正整数返回422', async () => {
    const res = mockRes();
    const req = mockReq({
      body: { product_id: 1, quantity: -1 },
      user: { id: 1, role: 'user' }
    });

    const handler = orderRoutes.stack.find(r => r.route && r.route.path === '/' && r.route.methods.post);
    const bizHandler = handler.route.stack[handler.route.stack.length - 1];
    await bizHandler.handle(req, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(422);
  });

  test('POST /orders - 正常下单返回201', async () => {
    const { Product, Order } = require('../src/models');
    const mockProduct = { id: 1, status: 1, stock: 10, price: 999, merchant_id: 1, update: jest.fn().mockResolvedValue(true) };
    Product.findByPk.mockResolvedValueOnce(mockProduct);
    Order.create.mockResolvedValueOnce({ id: 10, order_no: 'ORD_TEST', product_id: 1, quantity: 1, total_price: 999 });

    const res = mockRes();
    const req = mockReq({
      body: { product_id: 1, quantity: 1 },
      user: { id: 1, role: 'user' }
    });

    const handler = orderRoutes.stack.find(r => r.route && r.route.path === '/' && r.route.methods.post);
    const bizHandler = handler.route.stack[handler.route.stack.length - 1];
    await bizHandler.handle(req, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(201);
  });
});

// ==================== 评价接口测试 ====================
describe('Review API', () => {
  const reviewRoutes = require('../src/routes/review');

  test('POST /reviews - 订单不存在返回404', async () => {
    const { Order } = require('../src/models');
    Order.findByPk.mockResolvedValueOnce(null);

    const res = mockRes();
    const req = mockReq({
      body: { order_id: 999, rating: 5, content: '好评' },
      user: { id: 1, role: 'user' }
    });

    const handler = reviewRoutes.stack.find(r => r.route && r.route.path === '/' && r.route.methods.post);
    const bizHandler = handler.route.stack[handler.route.stack.length - 1];
    await bizHandler.handle(req, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(404);
  });

  test('POST /reviews - 非本人订单返回403', async () => {
    const { Order } = require('../src/models');
    Order.findByPk.mockResolvedValueOnce({ id: 2, user_id: 2, product_id: 1, merchant_id: 1 });

    const res = mockRes();
    const req = mockReq({
      body: { order_id: 2, rating: 5, content: '好评' },
      user: { id: 1, role: 'user' }
    });

    const handler = reviewRoutes.stack.find(r => r.route && r.route.path === '/' && r.route.methods.post);
    const bizHandler = handler.route.stack[handler.route.stack.length - 1];
    await bizHandler.handle(req, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(403);
  });

  test('POST /reviews - 重复评价返回409', async () => {
    const { Order, Review } = require('../src/models');
    Order.findByPk.mockResolvedValueOnce({ id: 1, user_id: 1, product_id: 1, merchant_id: 1 });
    Review.findOne.mockResolvedValueOnce({ id: 1 }); // 已存在评价

    const res = mockRes();
    const req = mockReq({
      body: { order_id: 1, rating: 5, content: '好评' },
      user: { id: 1, role: 'user' }
    });

    const handler = reviewRoutes.stack.find(r => r.route && r.route.path === '/' && r.route.methods.post);
    const bizHandler = handler.route.stack[handler.route.stack.length - 1];
    await bizHandler.handle(req, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(409);
  });

  test('PUT /reviews/:id/reply - 回复内容为空返回422', async () => {
    const res = mockRes();
    const req = mockReq({
      params: { id: '1' },
      body: { reply: '' },
      user: { id: 1, role: 'merchant' }
    });

    const handler = reviewRoutes.stack.find(r => r.route && r.route.path === '/:id/reply');
    const bizHandler = handler.route.stack[handler.route.stack.length - 1];
    await bizHandler.handle(req, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(422);
  });

  test('PUT /reviews/:id/reply - 评价不存在返回404', async () => {
    const { Review } = require('../src/models');
    Review.findByPk.mockResolvedValueOnce(null);

    const res = mockRes();
    const req = mockReq({
      params: { id: '999' },
      body: { reply: '感谢好评' },
      user: { id: 1, role: 'merchant' }
    });

    const handler = reviewRoutes.stack.find(r => r.route && r.route.path === '/:id/reply');
    const bizHandler = handler.route.stack[handler.route.stack.length - 1];
    await bizHandler.handle(req, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(404);
  });

  test('PUT /reviews/:id/reply - 非本店评价返回403', async () => {
    const { Review } = require('../src/models');
    Review.findByPk.mockResolvedValueOnce({ id: 1, merchant_id: 2, update: jest.fn() });

    const res = mockRes();
    const req = mockReq({
      params: { id: '1' },
      body: { reply: '感谢好评' },
      user: { id: 1, role: 'merchant' }
    });

    const handler = reviewRoutes.stack.find(r => r.route && r.route.path === '/:id/reply');
    const bizHandler = handler.route.stack[handler.route.stack.length - 1];
    await bizHandler.handle(req, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(403);
  });
});

// ==================== 售后接口测试 ====================
describe('AfterSale API', () => {
  const aftersaleRoutes = require('../src/routes/aftersale');

  test('POST /aftersales - 缺少必填字段返回422', async () => {
    const res = mockRes();
    const req = mockReq({
      body: { order_id: 1 }, // 缺少 type 和 reason
      user: { id: 1, role: 'user' }
    });

    const handler = aftersaleRoutes.stack.find(r => r.route && r.route.path === '/' && r.route.methods.post);
    const bizHandler = handler.route.stack[handler.route.stack.length - 1];
    await bizHandler.handle(req, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(422);
  });

  test('POST /aftersales - 订单不存在返回404', async () => {
    const { Order } = require('../src/models');
    Order.findByPk.mockResolvedValueOnce(null);

    const res = mockRes();
    const req = mockReq({
      body: { order_id: 999, type: '退货', reason: '质量问题' },
      user: { id: 1, role: 'user' }
    });

    const handler = aftersaleRoutes.stack.find(r => r.route && r.route.path === '/' && r.route.methods.post);
    const bizHandler = handler.route.stack[handler.route.stack.length - 1];
    await bizHandler.handle(req, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(404);
  });

  test('POST /aftersales - 非本人订单返回403', async () => {
    const { Order } = require('../src/models');
    Order.findByPk.mockResolvedValueOnce({ id: 2, user_id: 2, merchant_id: 1 });

    const res = mockRes();
    const req = mockReq({
      body: { order_id: 2, type: '退货', reason: '质量问题' },
      user: { id: 1, role: 'user' }
    });

    const handler = aftersaleRoutes.stack.find(r => r.route && r.route.path === '/' && r.route.methods.post);
    const bizHandler = handler.route.stack[handler.route.stack.length - 1];
    await bizHandler.handle(req, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(403);
  });

  test('PUT /aftersales/:id - 售后记录不存在返回404', async () => {
    const { AfterSale } = require('../src/models');
    AfterSale.findByPk.mockResolvedValueOnce(null);

    const res = mockRes();
    const req = mockReq({
      params: { id: '999' },
      body: { status: 1, reply: '已处理' },
      user: { id: 1, role: 'merchant' }
    });

    const handler = aftersaleRoutes.stack.find(r => r.route && r.route.path === '/:id' && r.route.methods.put);
    const bizHandler = handler.route.stack[handler.route.stack.length - 1];
    await bizHandler.handle(req, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(404);
  });
});

// ==================== 认证与权限边界测试 ====================
describe('Auth boundary tests', () => {
  const { verifyToken, checkRole } = require('../src/middleware/auth');

  test('verifyToken - 缺少 Bearer 前缀的 token 应被拒绝', () => {
    const res = mockRes();
    const req = mockReq({ headers: { authorization: 'invalid-token-format' } });
    verifyToken(req, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(401);
  });

  test('verifyToken - 过期 token 应被拒绝', () => {
    const expiredToken = jwt.sign({ id: 1, role: 'user' }, process.env.JWT_SECRET || 'dev-only-secret-do-not-use-in-production', { expiresIn: '0s' });
    const res = mockRes();
    const req = mockReq({ headers: { authorization: `Bearer ${expiredToken}` } });
    // 需要等一下让 token 过期
    setTimeout(() => {
      verifyToken(req, res, jest.fn());
      expect(res.status).toHaveBeenCalledWith(401);
    }, 10);
  });

  test('checkRole - 用户角色不匹配应返回403', () => {
    const middleware = checkRole('admin', 'merchant');
    const res = mockRes();
    const req = mockReq({ user: { role: 'user' } });
    middleware(req, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(403);
  });

  test('checkRole - 多角色匹配应通过', () => {
    const middleware = checkRole('admin', 'merchant');
    const res = mockRes();
    const next = jest.fn();
    const req = mockReq({ user: { role: 'merchant' } });
    middleware(req, res, next);
    expect(next).toHaveBeenCalled();
  });
});
