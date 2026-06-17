const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const { sequelize, Admin, Merchant, User, Category, Role, Product, Order, Review, Favorite, Complaint, AfterSale, OperationLog } = require('./models');
const routes = require('./routes');
const { logger, requestTracer } = require('./lib/logger');

const app = express();
const PORT = process.env.PORT || 3000;

if (!fs.existsSync('uploads')) fs.mkdirSync('uploads');
if (!fs.existsSync('logs')) fs.mkdirSync('logs');

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(requestTracer);
app.use('/uploads', express.static('uploads'));

app.use('/api', routes);

const pjson = require('../package.json');

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    version: process.env.APP_VERSION || pjson.version || 'unknown',
    timestamp: new Date().toISOString()
  });
});

app.use((err, req, res, next) => {
  logger.error('Unhandled error', { traceId: req.traceId, error: err.message, stack: err.stack });
  res.status(500).json({ code: 500, message: '服务器内部错误' });
});

const initDefaultData = async () => {
  try {
    const pw = (p) => bcrypt.hashSync(p, 10);

    // ===== Admins =====
    let admin = await Admin.findOne({ where: { username: 'admin' } });
    if (!admin) {
      admin = await Admin.create({ username: 'admin', password: pw('admin123'), name: '系统管理员', phone: '13800000000' });
    } else {
      await admin.update({ password: pw('admin123') });
    }

    // ===== Merchants =====
    let m1 = await Merchant.findOne({ where: { username: 'merchant' } });
    if (!m1) {
      m1 = await Merchant.create({
        username: 'merchant', password: pw('merchant123'),
        shop_name: '华强数码旗舰店', category: '电子产品',
        phone: '13912345678', address: '北京市朝阳区建国路88号SOHO现代城A座', license: 'BJ20260101001'
      });
    } else {
      await m1.update({ password: pw('merchant123') });
    }
    let m2 = await Merchant.findOne({ where: { username: 'merchant2' } });
    if (!m2) {
      m2 = await Merchant.create({
        username: 'merchant2', password: pw('merchant123'),
        shop_name: '锦绣时尚生活馆', category: '服装鞋帽',
        phone: '13887654321', address: '上海市浦东新区陆家嘴环路1000号恒生银行大厦', license: 'SH20260215002'
      });
    } else {
      await m2.update({ password: pw('merchant123') });
    }
    let m3 = await Merchant.findOne({ where: { username: 'merchant3' } });
    if (!m3) {
      m3 = await Merchant.create({
        username: 'merchant3', password: pw('merchant123'),
        shop_name: '味道工坊食品店', category: '食品饮料',
        phone: '13766889900', address: '广州市天河区体育西路103号维多利广场', license: 'GZ20260301003'
      });
    } else {
      await m3.update({ password: pw('merchant123') });
    }

    // ===== Users =====
    const seedUser = async (username, password, data) => {
      let user = await User.findOne({ where: { username } });
      if (!user) { user = await User.create({ username, password: pw(password), ...data }); }
      else { await user.update({ password: pw(password) }); }
      return user;
    };
    let u1 = await seedUser('user', 'user123', { name: '张伟', phone: '13611223344', gender: 1, email: 'zhangwei@163.com' });
    let u2 = await seedUser('user2', 'user123', { name: '李娜', phone: '13722334455', gender: 2, email: 'lina_2026@qq.com' });
    let u3 = await seedUser('user3', 'user123', { name: '王磊', phone: '13533446677', gender: 1, email: 'wanglei@gmail.com' });
    let u4 = await seedUser('user4', 'user123', { name: '陈晓雯', phone: '13644557788', gender: 2, email: 'chenxiaowen@126.com' });
    let u5 = await seedUser('user5', 'user123', { name: '赵子轩', phone: '13955667788', gender: 1, email: 'zhaozixuan@outlook.com' });
    let u6 = await seedUser('user6', 'user123', { name: '刘梦琪', phone: '13866778899', gender: 2, email: 'liumengqi@163.com' });

    // ===== Categories =====
    const categoryCount = await Category.count();
    if (categoryCount === 0) {
      const cats = await Category.bulkCreate([
        { name: '电子产品', parent_id: 0, sort_order: 1 },
        { name: '服装鞋帽', parent_id: 0, sort_order: 2 },
        { name: '食品饮料', parent_id: 0, sort_order: 3 },
        { name: '家居用品', parent_id: 0, sort_order: 4 },
        { name: '美妆个护', parent_id: 0, sort_order: 5 }
      ]);
      await Category.bulkCreate([
        { name: '手机', parent_id: cats[0].id, sort_order: 1 },
        { name: '笔记本电脑', parent_id: cats[0].id, sort_order: 2 },
        { name: '耳机', parent_id: cats[0].id, sort_order: 3 },
        { name: '平板电脑', parent_id: cats[0].id, sort_order: 4 },
        { name: '智能手表', parent_id: cats[0].id, sort_order: 5 },
        { name: '男装', parent_id: cats[1].id, sort_order: 1 },
        { name: '女装', parent_id: cats[1].id, sort_order: 2 },
        { name: '运动鞋', parent_id: cats[1].id, sort_order: 3 },
        { name: '零食', parent_id: cats[2].id, sort_order: 1 },
        { name: '饮料', parent_id: cats[2].id, sort_order: 2 },
        { name: '家具', parent_id: cats[3].id, sort_order: 1 },
        { name: '厨具', parent_id: cats[3].id, sort_order: 2 },
        { name: '护肤', parent_id: cats[4].id, sort_order: 1 },
        { name: '彩妆', parent_id: cats[4].id, sort_order: 2 }
      ]);
    }

    // ===== Roles =====
    const roleCount = await Role.count();
    if (roleCount === 0) {
      await Role.bulkCreate([
        { name: '超级管理员', permissions: '["all"]' },
        { name: '普通管理员', permissions: '["user_manage","merchant_manage","product_audit","complaint_manage","review_manage","aftersale_manage","category_manage"]' },
        { name: '审核员', permissions: '["product_audit","complaint_manage","review_manage","aftersale_manage"]' }
      ]);
    }

    // ===== Products & all related data =====
    const productCount = await Product.count();
    if (productCount > 0) return;

      const allCategories = await Category.findAll();
      const catMap = {};
      allCategories.forEach(c => { catMap[c.name] = c.id; });

    // --- Products: m1 has 8, m2 has 5, m3 has 4 = 17 products total ---
      const products = await Product.bulkCreate([
      // m1 products [0-7]
      { merchant_id: m1.id, category_id: catMap['手机'], name: 'Pro Max 智能手机 256GB',
        description: '6.7英寸超视网膜XDR显示屏，A17 Pro仿生芯片，4800万像素三摄系统，钛金属边框设计，支持卫星SOS紧急联络',
        price: 8999.00, stock: 150, status: 1, color: '深空黑', shape: '直板', features: '5G通信,面部识别,无线充电,防水防尘',
        image: 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=400&h=400&fit=crop' },
      { merchant_id: m1.id, category_id: catMap['手机'], name: '轻薄折叠屏手机 Ultra',
        description: '创新水滴铰链设计，展开7.6英寸2K+AMOLED大屏，折叠后仅15.8mm，搭载旗舰处理器',
        price: 12999.00, stock: 80, status: 1, color: '冰蓝', shape: '折叠', features: '折叠屏,5G通信,多任务分屏,快速充电',
        image: 'https://images.unsplash.com/photo-1676573409967-986dcf64d35a?w=400&h=400&fit=crop' },
      { merchant_id: m1.id, category_id: catMap['笔记本电脑'], name: '超薄商务笔记本 Pro 14',
        description: '14英寸2.8K OLED触控屏幕，Intel Core Ultra 7处理器，32GB LPDDR5X内存，1TB固态硬盘',
        price: 7599.00, stock: 200, status: 1, color: '皓月银', shape: '轻薄本', features: '高性能,14小时续航,指纹识别,雷电4接口',
        image: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=400&h=400&fit=crop' },
      { merchant_id: m1.id, category_id: catMap['耳机'], name: 'Studio 降噪无线耳机',
        description: '自适应主动降噪技术，40小时超长续航，Hi-Res无线音质认证，空间音频支持',
        price: 1899.00, stock: 500, status: 1, color: '星光白', shape: '头戴式', features: '自适应降噪,蓝牙5.3,40h续航,空间音频',
        image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=400&fit=crop' },
      { merchant_id: m1.id, category_id: catMap['平板电脑'], name: '创意绘画平板 Pro 12.9',
        description: '12.9英寸mini-LED XDR显示屏，M2芯片，支持第二代Pencil，ProMotion 120Hz刷新率',
        price: 8999.00, stock: 120, status: 1, color: '深空灰', shape: '平板', features: '手写笔支持,ProMotion,专业绘画,多任务处理',
        image: 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=400&h=400&fit=crop' },
      { merchant_id: m1.id, category_id: catMap['智能手表'], name: '运动健康智能手表 Ultra',
        description: '1.92英寸AMOLED常亮屏，钛合金表壳，100米防水，精准双频GPS，血氧监测，14天续航',
        price: 2499.00, stock: 220, status: 1, color: '钛金灰', shape: '圆形表盘', features: '钛合金,100m防水,双频GPS,血氧监测,14天续航',
        image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&h=400&fit=crop' },
      { merchant_id: m1.id, category_id: catMap['笔记本电脑'], name: '游戏本 RTX4070 16英寸',
        description: '16英寸240Hz高刷屏，i9-14900HX处理器，RTX 4070显卡，32GB DDR5，1TB SSD',
        price: 10999.00, stock: 60, status: 1, color: '暗夜黑', shape: '游戏本', features: '240Hz高刷,RTX4070,i9处理器,RGB键盘',
        image: 'https://images.unsplash.com/photo-1603302576837-37561b2e2302?w=400&h=400&fit=crop' },

      // m2 products [8-12]
      { merchant_id: m2.id, category_id: catMap['男装'], name: '高端商务休闲西装外套',
        description: '意大利进口美利奴羊毛混纺面料，半衬里修身剪裁，手工缝制扣眼，适合商务会议及日常出行',
        price: 1299.00, stock: 180, status: 1, color: '藏青', shape: '修身', features: '免烫工艺,四季穿着,透气衬里,商务休闲两用',
        image: 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=400&h=400&fit=crop' },
      { merchant_id: m2.id, category_id: catMap['女装'], name: '法式优雅印花连衣裙',
        description: '法国设计师联名款，桑蚕丝混纺雪纺面料，浪漫水彩印花，腰部收褶显瘦设计',
        price: 659.00, stock: 250, status: 1, color: '薄荷绿', shape: 'A字裙', features: '真丝混纺,优雅设计,春夏新款,显瘦收腰',
        image: 'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?w=400&h=400&fit=crop' },
      { merchant_id: m2.id, category_id: catMap['运动鞋'], name: '全掌气垫专业跑步鞋',
        description: 'ZOOM AIR全掌气垫缓震，Flyknit飞织透气鞋面，碳板推进系统，竞速马拉松级别',
        price: 899.00, stock: 400, status: 1, color: '荧光绿/黑', shape: '跑鞋', features: '全掌气垫,碳板推进,飞织鞋面,透气速干',
        image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&h=400&fit=crop' },
      { merchant_id: m2.id, category_id: catMap['家具'], name: '北欧白橡木实木书桌 120cm',
        description: '进口FAS级白橡木原木，日式极简设计，配双抽屉收纳，环保木蜡油涂装，承重120kg',
        price: 2399.00, stock: 35, status: 1, color: '原木色', shape: '长方形', features: '白橡实木,环保涂装,双抽收纳,承重120kg',
        image: 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=400&h=400&fit=crop' },
      { merchant_id: m2.id, category_id: catMap['厨具'], name: '德国工艺不锈钢刀具7件套',
        description: '德国1.4116钼钒钢锻造，一体成型全钢柄，含中式菜刀、三德刀、水果刀、剪刀等',
        price: 599.00, stock: 160, status: 1, color: '银色/胡桃木', shape: '套装', features: '德国钢材,一体锻造,7件全套,胡桃木刀座',
        image: 'https://images.unsplash.com/photo-1593618998160-e34014e67546?w=400&h=400&fit=crop' },

      // m3 products [13-16]
      { merchant_id: m3.id, category_id: catMap['饮料'], name: '云南普洱茶饼 357g 熟茶',
        description: '2020年勐海古树春茶料，传统渥堆发酵工艺，陈香馥郁，汤色红浓透亮，口感醇厚回甘',
        price: 268.00, stock: 300, status: 1, color: '深褐', shape: '饼形', features: '古树原料,传统工艺,陈香浓郁,收藏送礼',
        image: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=400&h=400&fit=crop' },
      { merchant_id: m3.id, category_id: catMap['零食'], name: '手工牛轧糖礼盒 500g',
        description: '新西兰进口奶粉，美国大杏仁，手工拉扯工艺，奶香浓郁不粘牙，多口味混合装',
        price: 88.00, stock: 600, status: 1, color: '混合', shape: '礼盒装', features: '手工制作,进口奶粉,不粘牙,多口味',
        image: 'https://images.unsplash.com/photo-1548848221-0c2e497ed557?w=400&h=400&fit=crop' },
      { merchant_id: m3.id, category_id: catMap['饮料'], name: '冷萃即溶咖啡 30条装',
        description: '哥伦比亚慧兰产区精品豆，冷萃冻干工艺，3秒速溶，黑咖啡0糖0脂，保留花果香气',
        price: 139.00, stock: 450, status: 1, color: '深棕', shape: '条装', features: '精品豆,冷萃冻干,0糖0脂,花果香',
        image: 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=400&h=400&fit=crop' },
      { merchant_id: m3.id, category_id: catMap['护肤'], name: '玻尿酸补水面膜 20片装',
        description: '三重玻尿酸分子精华，日本进口蚕丝膜布，深层补水锁水，敏感肌适用',
        price: 129.00, stock: 700, status: 1, color: '蓝色', shape: '片装', features: '三重玻尿酸,蚕丝膜布,敏感肌适用,深层补水',
        image: 'https://images.unsplash.com/photo-1596755389378-c31d21fd1273?w=400&h=400&fit=crop' },
    ]);
    console.log('Test products created: ' + products.length);

    /*
     * Orders matrix — every user buys from every merchant, every merchant has orders from every user
     * status: 1=待付款 2=已付款 3=已发货 4=已完成 5=已取消 6=售后中
     */
    const orders = await Order.bulkCreate([
      // u1 orders: m1, m2, m3
      { order_no: 'ORD20260110001', user_id: u1.id, product_id: products[0].id,  merchant_id: m1.id, quantity: 1, total_price: 8999.00, status: 4 },
      { order_no: 'ORD20260112002', user_id: u1.id, product_id: products[3].id,  merchant_id: m1.id, quantity: 1, total_price: 1899.00, status: 4 },
      { order_no: 'ORD20260115003', user_id: u1.id, product_id: products[8].id,  merchant_id: m2.id, quantity: 1, total_price: 1299.00, status: 3 },
      { order_no: 'ORD20260118004', user_id: u1.id, product_id: products[10].id, merchant_id: m2.id, quantity: 1, total_price: 899.00,  status: 4 },
      { order_no: 'ORD20260120005', user_id: u1.id, product_id: products[14].id, merchant_id: m3.id, quantity: 2, total_price: 176.00,  status: 4 },
      { order_no: 'ORD20260122006', user_id: u1.id, product_id: products[13].id, merchant_id: m3.id, quantity: 1, total_price: 268.00,  status: 1 },

      // u2 orders: m1, m2, m3
      { order_no: 'ORD20260125007', user_id: u2.id, product_id: products[1].id,  merchant_id: m1.id, quantity: 1, total_price: 12999.00, status: 4 },
      { order_no: 'ORD20260127008', user_id: u2.id, product_id: products[4].id,  merchant_id: m1.id, quantity: 1, total_price: 8999.00,  status: 3 },
      { order_no: 'ORD20260130009', user_id: u2.id, product_id: products[9].id,  merchant_id: m2.id, quantity: 1, total_price: 659.00,   status: 4 },
      { order_no: 'ORD20260201010', user_id: u2.id, product_id: products[11].id, merchant_id: m2.id, quantity: 1, total_price: 2399.00,  status: 3 },
      { order_no: 'ORD20260203011', user_id: u2.id, product_id: products[14].id, merchant_id: m3.id, quantity: 3, total_price: 264.00,   status: 4 },
      { order_no: 'ORD20260205012', user_id: u2.id, product_id: products[15].id, merchant_id: m3.id, quantity: 1, total_price: 139.00,   status: 4 },

      // u3 orders: m1, m2, m3
      { order_no: 'ORD20260207013', user_id: u3.id, product_id: products[2].id,  merchant_id: m1.id, quantity: 1, total_price: 7599.00,  status: 4 },
      { order_no: 'ORD20260209014', user_id: u3.id, product_id: products[5].id,  merchant_id: m1.id, quantity: 1, total_price: 2499.00,  status: 4 },
      { order_no: 'ORD20260211015', user_id: u3.id, product_id: products[12].id, merchant_id: m2.id, quantity: 1, total_price: 599.00,   status: 4 },
      { order_no: 'ORD20260213016', user_id: u3.id, product_id: products[8].id,  merchant_id: m2.id, quantity: 1, total_price: 1299.00,  status: 5 },
      { order_no: 'ORD20260215017', user_id: u3.id, product_id: products[15].id, merchant_id: m3.id, quantity: 2, total_price: 278.00,   status: 4 },
      { order_no: 'ORD20260217018', user_id: u3.id, product_id: products[16].id, merchant_id: m3.id, quantity: 1, total_price: 129.00,   status: 6 },

      // u4 orders: m1, m2, m3
      { order_no: 'ORD20260219019', user_id: u4.id, product_id: products[6].id,  merchant_id: m1.id, quantity: 1, total_price: 1299.00,  status: 4 },
      { order_no: 'ORD20260221020', user_id: u4.id, product_id: products[7].id,  merchant_id: m1.id, quantity: 1, total_price: 10999.00, status: 4 },
      { order_no: 'ORD20260223021', user_id: u4.id, product_id: products[12].id, merchant_id: m2.id, quantity: 1, total_price: 599.00,   status: 4 },
      { order_no: 'ORD20260225022', user_id: u4.id, product_id: products[10].id, merchant_id: m2.id, quantity: 1, total_price: 899.00,   status: 6 },
      { order_no: 'ORD20260227023', user_id: u4.id, product_id: products[13].id, merchant_id: m3.id, quantity: 2, total_price: 536.00,   status: 4 },
      { order_no: 'ORD20260228024', user_id: u4.id, product_id: products[15].id, merchant_id: m3.id, quantity: 1, total_price: 139.00,   status: 2 },

      // u5 orders: m1, m2, m3
      { order_no: 'ORD20260301025', user_id: u5.id, product_id: products[0].id,  merchant_id: m1.id, quantity: 1, total_price: 8999.00,  status: 4 },
      { order_no: 'ORD20260301026', user_id: u5.id, product_id: products[2].id,  merchant_id: m1.id, quantity: 1, total_price: 7599.00,  status: 3 },
      { order_no: 'ORD20260301027', user_id: u5.id, product_id: products[8].id,  merchant_id: m2.id, quantity: 1, total_price: 1299.00,  status: 4 },
      { order_no: 'ORD20260301028', user_id: u5.id, product_id: products[11].id, merchant_id: m2.id, quantity: 1, total_price: 2399.00,  status: 4 },
      { order_no: 'ORD20260301029', user_id: u5.id, product_id: products[13].id, merchant_id: m3.id, quantity: 1, total_price: 268.00,   status: 4 },
      { order_no: 'ORD20260301030', user_id: u5.id, product_id: products[14].id, merchant_id: m3.id, quantity: 2, total_price: 176.00,   status: 4 },

      // u6 orders: m1, m2, m3
      { order_no: 'ORD20260301031', user_id: u6.id, product_id: products[1].id,  merchant_id: m1.id, quantity: 1, total_price: 12999.00, status: 4 },
      { order_no: 'ORD20260301032', user_id: u6.id, product_id: products[5].id,  merchant_id: m1.id, quantity: 1, total_price: 2499.00,  status: 4 },
      { order_no: 'ORD20260301033', user_id: u6.id, product_id: products[9].id,  merchant_id: m2.id, quantity: 1, total_price: 659.00,   status: 4 },
      { order_no: 'ORD20260301034', user_id: u6.id, product_id: products[11].id, merchant_id: m2.id, quantity: 1, total_price: 2399.00,  status: 4 },
      { order_no: 'ORD20260301035', user_id: u6.id, product_id: products[14].id, merchant_id: m3.id, quantity: 2, total_price: 176.00,   status: 4 },
      { order_no: 'ORD20260301036', user_id: u6.id, product_id: products[15].id, merchant_id: m3.id, quantity: 2, total_price: 278.00,   status: 4 },
    ]);
    console.log('Test orders created: ' + orders.length);

    /*
     * Reviews — only for status=4 orders
     * Spread across all merchants so every merchant sees reviews
     */
      await Review.bulkCreate([
      // m1 reviews
      { user_id: u1.id, product_id: products[0].id, order_id: orders[0].id, merchant_id: m1.id, rating: 5,
        content: '手机拍照效果超出预期！夜景模式下噪点控制很好，A17芯片运行大型游戏毫无压力，续航一天绰绰有余。钛金属边框质感一流。',
        reply: '感谢您的认可！我们店铺全系产品均为正品行货，后续有任何问题随时联系客服～' },
      { user_id: u1.id, product_id: products[3].id, order_id: orders[1].id, merchant_id: m1.id, rating: 4,
        content: '降噪效果确实出色，地铁上基本听不到环境噪音。音质温暖有层次感，40小时续航名副其实。唯一不足是长时间佩戴有点闷热。' },
      { user_id: u2.id, product_id: products[1].id, order_id: orders[6].id, merchant_id: m1.id, rating: 5,
        content: '等了好久终于入手折叠屏！展开状态看视频、分屏办公体验极佳，铰链工艺明显进步，几乎看不到折痕。',
        reply: '谢谢支持！折叠屏是我们的明星产品，有使用技巧欢迎咨询我们的专属客服～' },
      { user_id: u3.id, product_id: products[2].id, order_id: orders[12].id, merchant_id: m1.id, rating: 5,
        content: 'OLED屏幕色彩太惊艳了，看文档眼睛不累。i7处理器编译飞快，32G内存多开IDE毫无压力。出差背着很轻松。' },
      { user_id: u3.id, product_id: products[5].id, order_id: orders[13].id, merchant_id: m1.id, rating: 4,
        content: '钛合金表壳质感很好，不容易刮花。GPS定位很准，跑步轨迹清晰。血氧监测实用。就是表带稍硬，需适应几天。' },
      { user_id: u4.id, product_id: products[6].id, order_id: orders[18].id, merchant_id: m1.id, rating: 4,
        content: '音质不错，降噪效果在通勤路上够用了。入耳设计比头戴式舒服，跑步也不会掉。充电盒支持无线充电很方便。',
        reply: '感谢好评！建议试试空间音频功能看电影，沉浸感非常棒～' },
      { user_id: u4.id, product_id: products[7].id, order_id: orders[19].id, merchant_id: m1.id, rating: 5,
        content: '游戏体验非常好！RTX4070跑3A大作全高画质流畅，240Hz屏幕在FPS游戏中优势明显。散热控制得也不错。' },
      { user_id: u5.id, product_id: products[0].id, order_id: orders[24].id, merchant_id: m1.id, rating: 5,
        content: '用了一个月了，系统流畅度和拍照能力都非常出色。尤其是人像模式，虚化效果自然。' },
      { user_id: u6.id, product_id: products[1].id, order_id: orders[30].id, merchant_id: m1.id, rating: 4,
        content: '折叠屏设计很惊艳，展开后看视频效果一流。就是价格偏高，希望后续能降价。' },
      { user_id: u6.id, product_id: products[5].id, order_id: orders[31].id, merchant_id: m1.id, rating: 5,
        content: '手表颜值很高，功能齐全，运动数据记录准确。14天续航真实，不用频繁充电很方便。' },

      // m2 reviews
      { user_id: u1.id, product_id: products[10].id, order_id: orders[3].id, merchant_id: m2.id, rating: 5,
        content: '穿着跑了个半马，全掌气垫缓震真的太舒服了，碳板回弹感明显。飞织鞋面透气性好，强烈推荐给跑友们！' },
      { user_id: u2.id, product_id: products[9].id, order_id: orders[8].id, merchant_id: m2.id, rating: 4,
        content: '连衣裙面料很舒服，印花很漂亮。不过M码对我来说偏小一点，建议买大一码。设计感很棒，穿出去很多人问在哪买的。',
        reply: '感谢评价！我们的码数确实偏小半码，已在商品页面添加了尺码建议，给您造成不便非常抱歉～' },
      { user_id: u3.id, product_id: products[12].id, order_id: orders[14].id, merchant_id: m2.id, rating: 5,
        content: '刀具质量非常好！菜刀锋利顺手，三德刀切肉片薄如蝉翼。胡桃木刀座放在厨房很有档次，全家都很满意。' },
      { user_id: u4.id, product_id: products[12].id, order_id: orders[20].id, merchant_id: m2.id, rating: 5,
        content: '刀具质量超预期！菜刀切菜轻松流畅，三德刀切肉片薄如蝉翼。胡桃木刀座很有档次。',
        reply: '感谢认可！德国钢材品质有保障，日常使用后磨刀棒轻划几下即可保持锋利～' },
      { user_id: u5.id, product_id: products[8].id, order_id: orders[26].id, merchant_id: m2.id, rating: 4,
        content: '西装做工精细，面料手感不错。修身版型穿着很挺括，商务休闲都能穿。就是扣子有点松，需要加固。' },
      { user_id: u5.id, product_id: products[11].id, order_id: orders[27].id, merchant_id: m2.id, rating: 5,
        content: '书桌白橡木质感很好，设计简洁大方。两个抽屉收纳足够，桌面也够大。组装不复杂，半小时搞定。' },
      { user_id: u6.id, product_id: products[9].id, order_id: orders[32].id, merchant_id: m2.id, rating: 5,
        content: '裙子太好看了！面料垂感好，印花颜色鲜艳不掉色。腰部收褶设计显瘦效果明显，同事都夸好看。' },
      { user_id: u6.id, product_id: products[11].id, order_id: orders[33].id, merchant_id: m2.id, rating: 4,
        content: '书桌做工扎实，白橡木纹理清晰自然。桌面空间很大，放显示器和笔记本绰绰有余，双抽屉收纳方便。' },

      // m3 reviews
      { user_id: u1.id, product_id: products[14].id, order_id: orders[4].id, merchant_id: m3.id, rating: 4,
        content: '牛轧糖奶香浓郁，杏仁颗粒很大，不粘牙这点很赞。买了两盒送朋友，大家都说好吃。就是甜度稍高了些。' },
      { user_id: u2.id, product_id: products[14].id, order_id: orders[10].id, merchant_id: m3.id, rating: 5,
        content: '牛轧糖好吃不粘牙！奶香浓郁，杏仁颗粒很大，口感丰富。买来送同事人人都夸，已经回购第三次了。',
        reply: '感谢一直以来的支持！我们的牛轧糖坚持手工制作，用料实在～' },
      { user_id: u2.id, product_id: products[15].id, order_id: orders[11].id, merchant_id: m3.id, rating: 5,
        content: '冷萃咖啡太方便了！3秒溶解无残渣，味道很正，有明显的花果香气。0糖0脂对减脂期的我来说太友好了。' },
      { user_id: u3.id, product_id: products[15].id, order_id: orders[16].id, merchant_id: m3.id, rating: 4,
        content: '冷萃咖啡口感细腻，花果香气明显。泡一杯提神效果好，0糖0脂很健康。就是每条的量稍微少了一点。' },
      { user_id: u4.id, product_id: products[13].id, order_id: orders[22].id, merchant_id: m3.id, rating: 5,
        content: '普洱茶饼品质很好，拆开陈香扑鼻。泡出来汤色红浓透亮，口感醇厚回甘。作为口粮茶性价比很高。' },
      { user_id: u5.id, product_id: products[13].id, order_id: orders[28].id, merchant_id: m3.id, rating: 5,
        content: '普洱茶饼陈香浓郁，汤色红亮。泡了几泡后口感愈发醇厚，回甘明显。包装也很用心，适合收藏。' },
      { user_id: u5.id, product_id: products[14].id, order_id: orders[29].id, merchant_id: m3.id, rating: 4,
        content: '牛轧糖口味丰富，奶香十足。送礼很有面子，礼盒设计精美。就是一盒吃完有点快哈哈。' },
      { user_id: u6.id, product_id: products[14].id, order_id: orders[34].id, merchant_id: m3.id, rating: 5,
        content: '牛轧糖真的太好吃了，停不下来！奶味浓郁不甜腻，坚果大颗有嚼劲。已经加购了3盒准备送朋友。' },
      { user_id: u6.id, product_id: products[15].id, order_id: orders[35].id, merchant_id: m3.id, rating: 4,
        content: '咖啡确实方便，上班泡一条就够了。口感比普通速溶好很多，有精品咖啡的感觉。' },
      ]);
      console.log('Test reviews created');

    // ===== Favorites — every user has favorites across multiple merchants =====
      await Favorite.bulkCreate([
      { user_id: u1.id, product_id: products[1].id }, { user_id: u1.id, product_id: products[4].id },
      { user_id: u1.id, product_id: products[9].id }, { user_id: u1.id, product_id: products[11].id },
      { user_id: u1.id, product_id: products[14].id },
      { user_id: u2.id, product_id: products[0].id }, { user_id: u2.id, product_id: products[6].id },
      { user_id: u2.id, product_id: products[8].id }, { user_id: u2.id, product_id: products[13].id },
      { user_id: u2.id, product_id: products[15].id },
      { user_id: u3.id, product_id: products[3].id }, { user_id: u3.id, product_id: products[7].id },
      { user_id: u3.id, product_id: products[10].id }, { user_id: u3.id, product_id: products[13].id },
      { user_id: u3.id, product_id: products[16].id },
      { user_id: u4.id, product_id: products[2].id }, { user_id: u4.id, product_id: products[5].id },
      { user_id: u4.id, product_id: products[9].id }, { user_id: u4.id, product_id: products[15].id },
      { user_id: u4.id, product_id: products[13].id },
      { user_id: u5.id, product_id: products[1].id }, { user_id: u5.id, product_id: products[7].id },
      { user_id: u5.id, product_id: products[12].id }, { user_id: u5.id, product_id: products[16].id },
      { user_id: u6.id, product_id: products[0].id }, { user_id: u6.id, product_id: products[4].id },
      { user_id: u6.id, product_id: products[10].id }, { user_id: u6.id, product_id: products[14].id },
      ]);
      console.log('Test favorites created');

    /*
     * Complaints — spread across users and merchants
     * Every merchant has complaints against them
     */
    await Complaint.bulkCreate([
      { user_id: u1.id, merchant_id: m2.id, order_id: orders[2].id, type: '物流问题',
        content: '订单已经下单5天了，物流信息一直显示在揽收中没有更新，联系快递公司说查不到单号。',
        status: 2, reply: '非常抱歉！经核实是仓库发货时快递单号录入错误，已重新安排顺丰发货并补偿10元优惠券。' },
      { user_id: u2.id, merchant_id: m1.id, order_id: orders[7].id, type: '商品问题',
        content: '收到的平板电脑屏幕右下角有一个亮点，在深色背景下非常明显，影响使用体验。',
        status: 1, reply: '已收到反馈，正在与售后部门确认换货流程，预计1-2个工作日内回复。' },
      { user_id: u3.id, merchant_id: m2.id, order_id: orders[15].id, type: '服务态度',
        content: '咨询客服关于西装尺码问题，等了20分钟才回复，而且回复内容很敷衍。', status: 0 },
      { user_id: u4.id, merchant_id: m3.id, order_id: orders[22].id, type: '商品问题',
        content: '普洱茶饼拆开后发现有霉斑，怀疑存储环境有问题，严重影响饮用安全。',
        status: 2, reply: '非常抱歉！已安排补发全新产品，并额外赠送新品试饮装作为补偿。' },
      { user_id: u5.id, merchant_id: m1.id, order_id: orders[25].id, type: '物流问题',
        content: '笔记本电脑物流显示已签收但我没有收到，快递员没有联系我就放在了门口。',
        status: 1, reply: '已联系快递公司核实，会要求快递员亲自联系您确认收件。' },
      { user_id: u6.id, merchant_id: m3.id, order_id: orders[35].id, type: '其他',
        content: '咖啡到货后发现外包装箱被压变形，里面好几条咖啡被挤破了，希望能补发。', status: 0 },
      { user_id: u1.id, merchant_id: m1.id, order_id: orders[5].id, type: '其他',
        content: '下单后发现选错了商品数量，但订单状态显示待付款无法修改，希望能帮忙取消重新下单。', status: 0 },
    ]);
    console.log('Test complaints created');

    /*
     * AfterSales — every merchant has after-sale records
     * type: 1=退款 2=退货 3=换货
     */
    await AfterSale.bulkCreate([
      { order_id: orders[22].id, user_id: u4.id, merchant_id: m3.id, type: 1,
        reason: '收到的普洱茶饼包装破损，茶饼碎裂严重，无法正常冲泡，申请部分退款。',
        status: 2, reply: '已确认问题属实，退款80元已原路返回，预计3-5个工作日到账。' },
      { order_id: orders[8].id, user_id: u2.id, merchant_id: m2.id, type: 3,
        reason: '连衣裙M码穿着偏紧，希望换成L码。衣服吊牌完好未剪，仅试穿过一次。',
        status: 1, reply: '换货申请已通过，请将商品寄回，收到后48小时内寄出L码。' },
      { order_id: orders[12].id, user_id: u3.id, merchant_id: m1.id, type: 2,
        reason: '笔记本电脑使用两周后出现键盘"E"键不灵敏，需要用力按压才有反应，申请退货退款。', status: 0 },
      { order_id: orders[18].id, user_id: u4.id, merchant_id: m1.id, type: 1,
        reason: '耳机左耳偶尔出现断连问题，已尝试重置和重新配对仍然存在，怀疑是硬件问题。', status: 0 },
      { order_id: orders[21].id, user_id: u4.id, merchant_id: m2.id, type: 1,
        reason: '跑鞋穿了一周左脚鞋底开始脱胶，质量有问题，要求退款。',
        status: 2, reply: '已确认质量问题，全额退款899元已处理，旧鞋无需寄回。' },
      { order_id: orders[17].id, user_id: u3.id, merchant_id: m3.id, type: 3,
        reason: '收到的面膜有一片包装破损，精华液已漏出，希望能换一盒新的。',
        status: 1, reply: '非常抱歉，已安排换货，新产品今天发出。' },
      { order_id: orders[30].id, user_id: u6.id, merchant_id: m1.id, type: 2,
        reason: '折叠屏手机使用一个月后铰链处出现轻微异响，影响使用体验，申请退货。', status: 0 },
      { order_id: orders[33].id, user_id: u6.id, merchant_id: m2.id, type: 3,
        reason: '书桌收到后发现桌面有一道明显划痕，影响美观，希望能换一张全新的。', status: 0 },
    ]);
    console.log('Test aftersales created');

    /*
     * Operation Logs — every role has logs
     */
    await OperationLog.bulkCreate([
      { user_type: 'admin', user_id: admin.id, action: '登录', detail: '管理员登录系统', ip: '192.168.1.100' },
      { user_type: 'admin', user_id: admin.id, action: '审核商品', detail: '批量审核通过15件商品上架', ip: '192.168.1.100' },
      { user_type: 'admin', user_id: admin.id, action: '处理投诉', detail: '处理用户张伟的物流投诉，已联系商家', ip: '192.168.1.100' },
      { user_type: 'admin', user_id: admin.id, action: '修改用户', detail: '修改用户王磊的手机号信息', ip: '192.168.1.100' },
      { user_type: 'admin', user_id: admin.id, action: '处理投诉', detail: '处理用户陈晓雯的商品质量投诉，已回复', ip: '192.168.1.100' },
      { user_type: 'admin', user_id: admin.id, action: '审核商品', detail: '审核通过味道工坊食品店5件新商品', ip: '192.168.1.100' },
      { user_type: 'admin', user_id: admin.id, action: '管理商家', detail: '审核通过商家味道工坊食品店入驻申请', ip: '192.168.1.100' },
      { user_type: 'admin', user_id: admin.id, action: '修改分类', detail: '新增子分类：护肤、彩妆', ip: '192.168.1.100' },

      { user_type: 'merchant', user_id: m1.id, action: '登录', detail: '商家华强数码旗舰店登录系统', ip: '10.0.0.55' },
      { user_type: 'merchant', user_id: m1.id, action: '创建商品', detail: '创建商品: Pro Max 智能手机 256GB', ip: '10.0.0.55' },
      { user_type: 'merchant', user_id: m1.id, action: '创建商品', detail: '创建商品: 轻薄折叠屏手机 Ultra', ip: '10.0.0.55' },
      { user_type: 'merchant', user_id: m1.id, action: '创建商品', detail: '创建商品: 游戏本 RTX4070 16英寸', ip: '10.0.0.55' },
      { user_type: 'merchant', user_id: m1.id, action: '回复评价', detail: '回复用户张伟对Pro Max手机的好评', ip: '10.0.0.55' },
      { user_type: 'merchant', user_id: m1.id, action: '回复评价', detail: '回复用户李娜对折叠屏手机的评价', ip: '10.0.0.55' },
      { user_type: 'merchant', user_id: m1.id, action: '处理售后', detail: '处理用户陈晓雯耳机断连问题的退款申请', ip: '10.0.0.55' },
      { user_type: 'merchant', user_id: m1.id, action: '修改商品', detail: '更新Pro Max智能手机库存数量', ip: '10.0.0.55' },

      { user_type: 'merchant', user_id: m2.id, action: '登录', detail: '商家锦绣时尚生活馆登录系统', ip: '172.16.0.22' },
      { user_type: 'merchant', user_id: m2.id, action: '创建商品', detail: '创建商品: 高端商务休闲西装外套', ip: '172.16.0.22' },
      { user_type: 'merchant', user_id: m2.id, action: '创建商品', detail: '创建商品: 全掌气垫专业跑步鞋', ip: '172.16.0.22' },
      { user_type: 'merchant', user_id: m2.id, action: '处理售后', detail: '同意用户李娜连衣裙换货申请', ip: '172.16.0.22' },
      { user_type: 'merchant', user_id: m2.id, action: '回复评价', detail: '回复用户李娜对连衣裙的评价', ip: '172.16.0.22' },
      { user_type: 'merchant', user_id: m2.id, action: '处理售后', detail: '处理用户陈晓雯跑鞋脱胶退款，已同意全额退款', ip: '172.16.0.22' },
      { user_type: 'merchant', user_id: m2.id, action: '修改商品', detail: '更新德国工艺不锈钢刀具库存信息', ip: '172.16.0.22' },

      { user_type: 'merchant', user_id: m3.id, action: '登录', detail: '商家味道工坊食品店登录系统', ip: '192.168.0.88' },
      { user_type: 'merchant', user_id: m3.id, action: '创建商品', detail: '创建商品: 云南普洱茶饼 357g 熟茶', ip: '192.168.0.88' },
      { user_type: 'merchant', user_id: m3.id, action: '创建商品', detail: '创建商品: 冷萃即溶咖啡 30条装', ip: '192.168.0.88' },
      { user_type: 'merchant', user_id: m3.id, action: '创建商品', detail: '创建商品: 玻尿酸补水面膜 20片装', ip: '192.168.0.88' },
      { user_type: 'merchant', user_id: m3.id, action: '处理售后', detail: '处理用户陈晓雯坚果受潮退款申请，已退款68元', ip: '192.168.0.88' },
      { user_type: 'merchant', user_id: m3.id, action: '回复评价', detail: '回复用户李娜对牛轧糖的好评', ip: '192.168.0.88' },
      { user_type: 'merchant', user_id: m3.id, action: '处理售后', detail: '同意用户王磊坚果换货申请，新批次今日发出', ip: '192.168.0.88' },
      { user_type: 'merchant', user_id: m3.id, action: '修改商品', detail: '更新普洱茶饼商品描述和库存', ip: '192.168.0.88' },
    ]);
    console.log('Test operation logs created');

  } catch (error) {
    console.error('Error initializing default data:', error);
  }
};

// Start server
const startServer = async () => {
  try {
    await sequelize.authenticate();
    logger.info('Database connected successfully');
    await sequelize.sync({ alter: true });
    logger.info('Database synced');
    await initDefaultData();
    
    app.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`, { env: process.env.NODE_ENV || 'development' });
    });
  } catch (error) {
    logger.error('Unable to start server', { error: error.message });
    setTimeout(startServer, 5000);
  }
};

startServer();
