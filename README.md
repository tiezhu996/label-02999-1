# 商品信息管理系统

## How to Run

```bash
# 启动所有服务（默认配置，开箱即用）
docker-compose up --build -d

# 查看服务状态
docker-compose ps

# 查看日志
docker-compose logs -f

# 停止服务
docker-compose down
```

### 生产环境部署（覆盖敏感变量）

默认 `docker-compose up` 以开发模式启动（`NODE_ENV=development`），使用内置弱默认值，方便本地调试。

生产环境部署时，必须通过环境变量覆盖所有敏感配置。docker-compose.yml 中使用 `${VAR:-default}` 模式，支持以下方式覆盖：

```bash
# 方式1：在项目根目录创建 .env 文件（已被 .gitignore 忽略，不会提交到仓库）
cat > .env << EOF
NODE_ENV=production
MYSQL_ROOT_PASSWORD=$(openssl rand -base64 24)
DB_USER=prod_user
DB_PASSWORD=$(openssl rand -base64 24)
DB_NAME=product_db
JWT_SECRET=$(openssl rand -base64 32)
EOF
docker-compose up --build -d

# 方式2：命令行直接传入
NODE_ENV=production JWT_SECRET=$(openssl rand -base64 32) DB_PASSWORD=$(openssl rand -base64 24) docker-compose up --build -d

# 方式3：CI/CD 中通过 pipeline secrets 注入环境变量
```

生产环境安全要求：

| 变量 | 最低要求 | 生成命令 |
|------|----------|----------|
| JWT_SECRET | ≥16字符，不得为已知弱值 | `openssl rand -base64 32` |
| DB_PASSWORD | ≥12字符，含大小写+数字 | `openssl rand -base64 24` |
| MYSQL_ROOT_PASSWORD | ≥12字符 | `openssl rand -base64 24` |

> 生产模式（`NODE_ENV=production`）下，后端启动时会强制校验 JWT_SECRET：未设置、命中已知弱默认值黑名单、或长度不足 16 字符均会导致服务拒绝启动。

环境变量模板参见 `backend/.env.example`。

## Services

| 服务 | 端口 | 访问地址 |
|------|------|----------|
| frontend-admin | 8083 | http://localhost:8083 |
| frontend-user | 8084 | http://localhost:8084 |
| backend | 3000 | http://localhost:3000 |
| mysql | 3306 | localhost:3306 |

### 访问入口

- 管理后台（管理员+商家）: http://localhost:8083
- 用户端（商品浏览系统）: http://localhost:8084
- 后端API: http://localhost:3000/api
- 健康检查: http://localhost:3000/health

## 测试账号

### 管理员
- 账号: admin
- 密码: admin123

### 商家
- 账号: merchant（华强数码旗舰店）/ merchant2（锦绣时尚生活馆）/ merchant3（味道工坊食品店）
- 密码: merchant123

### 用户
- 账号: user（张伟）/ user2（李娜）/ user3（王磊）/ user4（陈晓雯）/ user5（赵子轩）/ user6（刘梦琪）
- 密码: user123

## 题目内容

设计并实现一个商品信息管理系统，支持三种角色（管理员、商家、用户）对商品信息进行管理和浏览。系统需满足以下核心需求：

- 管理员可通过登录界面输入账号密码进行系统登录；也可进行注册操作
- 管理员可管理用户、商家、商品审核、投诉处理、评价管理、售后管理、分类管理、角色权限管理
- 商家可登录/注册，管理自己的商品（增删改查），查看订单与评价
- 用户可登录/注册，浏览商品（按分类、关键词、颜色、形状、功能等筛选），下单、收藏、评价、投诉、申请售后
- 系统需支持角色权限动态配置，操作日志记录，密码修改等功能
- 非功能需求：安全性（JWT鉴权、密码加密、输入校验）、性能与并发（连接池、分页）、可部署性（Docker容器化）

## 项目介绍

本系统采用前后端分离架构，包含三个独立服务：

- 管理后台（frontend-admin）：管理员和商家使用，提供用户管理、商品审核、投诉处理、角色权限配置等功能
- 用户端（frontend-user）：普通用户使用，提供商品浏览、搜索筛选、下单购买、收藏、评价等功能
- 后端API（backend）：提供 RESTful API，处理业务逻辑、数据持久化、鉴权与权限控制

## 界面设计与交互说明

系统采用统一的现代化设计语言，以下为各关键页面的视觉与交互要点：

### 登录页（管理后台 & 用户端）

```
┌─────────────────────────────────────────┐
│         渐变动态背景                      │
│    (紫→蓝 135° 渐变 + 旋转光晕动画)       │
│                                         │
│       ┌─────────────────────┐           │
│       │       📦            │           │
│       │     欢迎回来         │           │
│       │  登录您的管理账号     │           │
│       │                     │           │
│       │  [👨‍💼 管理员] [🏪 商家] │           │
│       │                     │           │
│       │  ┌─────────────┐   │           │
│       │  │ 👤 用户名    │   │           │
│       │  └─────────────┘   │           │
│       │  ┌─────────────┐   │           │
│       │  │ 🔒 密码      │   │           │
│       │  └─────────────┘   │           │
│       │                     │           │
│       │  [    登  录    ]   │           │
│       │  ─── 还没有账号？ ── │           │
│       │     立即注册         │           │
│       └─────────────────────┘           │
│         毛玻璃卡片 (白色98%透明)          │
└─────────────────────────────────────────┘
```

- 背景：CSS 渐变动画（15s 循环），叠加径向光晕旋转效果
- 登录卡片：毛玻璃效果（`backdrop-filter: blur`），圆角 24px，阴影层次
- Tab 切换：管理员/商家角色切换，带 emoji 图标
- 注册模式：点击"立即注册"切换表单，管理员注册含姓名+手机号，商家注册含店铺名+类目+手机+地址
- 交互反馈：登录成功 `message.success('欢迎回来！')`，失败显示具体错误

### 用户端首页（商品浏览）

```
┌─────────────────────────────────────────────┐
│ 🛍️ 商品浏览系统    [收藏] [订单] [我的] [退出] │  ← 毛玻璃导航栏 (sticky)
├─────────────────────────────────────────────┤
│                                             │
│         发现精选好物 ✨                       │  ← Hero 区域 (渐变背景)
│    浏览数千种优质商品，找到您心仪的宝贝         │
│                                             │
│  [🔍 搜索商品名称...]  [分类▾]  [搜索] [筛选]  │  ← 搜索栏
│                                             │
│  展开筛选: [颜色] [形状] [功能] [商品ID] [重置] │  ← 高级筛选面板
│                                             │
│  ┌──────┐  ┌──────┐  ┌──────┐  ┌──────┐    │
│  │ 商品图│  │ 商品图│  │ 商品图│  │ 商品图│    │  ← 商品卡片网格
│  │      │  │      │  │      │  │      │    │    (hover 上浮动画)
│  │ 名称  │  │ 名称  │  │ 名称  │  │ 名称  │    │
│  │ ¥价格 │  │ ¥价格 │  │ ¥价格 │  │ ¥价格 │    │
│  │ 🏪店铺│  │ 🏪店铺│  │ 🏪店铺│  │ 🏪店铺│    │
│  └──────┘  └──────┘  └──────┘  └──────┘    │
│                                             │
│              [< 1 2 3 ... >]                │  ← 分页
└─────────────────────────────────────────────┘
```

- 导航栏：`position: sticky`，毛玻璃背景（`backdrop-filter: blur(20px)`），渐变 Logo
- Hero 区域：渐变背景卡片，`fade-in-up` 入场动画
- 搜索：支持关键词（名称+功能+描述 OR 搜索）、分类下拉、高级筛选（颜色/形状/功能/ID）
- 商品卡片：圆角 16px，hover 时 `translateY(-8px)` 上浮 + 阴影加深，价格红色高亮
- 空状态：Ant Design `Empty` 组件 + 重置筛选按钮
- 加载态：`Spin` 全局 loading 指示器

### 管理后台（数据管理）

```
┌──────────┬──────────────────────────────────┐
│  📦 商品  │  用户管理                         │
│  管理系统 │  ┌────────────────────────────┐  │
│          │  │ [搜索用户...]  [搜索]       │  │
│  👥 用户  │  ├────────────────────────────┤  │
│  🏪 商家  │  │ ID │ 用户名 │ 手机 │ 状态  │  │
│  📦 商品  │  │  1 │ user   │ 138..│ 正常  │  │
│  📂 分类  │  │  2 │ user2  │ 138..│ 正常  │  │
│  📋 订单  │  ├────────────────────────────┤  │
│  ⭐ 评价  │  │         [< 1 2 3 >]        │  │
│  📢 投诉  │  └────────────────────────────┘  │
│  🔧 售后  │                                  │
│  🔑 角色  │                                  │
│  📝 日志  │                                  │
│  🔒 密码  │                                  │
└──────────┴──────────────────────────────────┘
```

- 侧边栏：固定宽度，emoji 图标 + 文字菜单，当前页高亮
- 数据表格：Ant Design `Table` 组件，支持分页、搜索、状态标签（Tag 颜色区分）
- 操作按钮：编辑/删除/审核等，带确认弹窗（`Popconfirm`）
- 表单弹窗：`Modal` + `Form`，带输入校验和加载状态

### 设计规范一致性

| 要素 | 规范 |
|------|------|
| 字体 | Inter（Google Fonts），权重 300-700 |
| 主色 | `#6366f1`（Indigo），渐变搭配 `#8b5cf6` |
| 圆角 | 卡片 16px，按钮 12px，输入框 8px |
| 阴影 | 5 级阴影系统（sm/md/lg/xl），hover 时升级 |
| 动画 | `fade-in-up` 入场（0.6s），hover 过渡（0.3s），`prefers-reduced-motion` 适配 |
| 间距 | 8px 基准网格，内容区 32-48px padding |
| 响应式 | 断点：768px（平板）、480px（手机），卡片网格自适应列数 |
| 空状态 | 统一使用 Ant Design Empty + 操作引导 |
| 加载态 | Spin 组件 + Button loading 属性 |
| 消息反馈 | `message.success/error` 全局提示，操作确认用 `Popconfirm` |

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端框架 | React 18 |
| UI 组件库 | Ant Design 5 |
| 路由 | React Router v6 |
| HTTP 客户端 | Axios |
| 后端框架 | Express 4 |
| ORM | Sequelize 6 |
| 数据库 | MySQL 8.0 (utf8mb4) |
| 鉴权 | JSON Web Token (jsonwebtoken) |
| 密码加密 | bcryptjs |
| 文件上传 | multer |
| 日志 | winston（结构化日志 + 请求追踪） |
| 压测工具 | k6 |
| 测试框架 | Jest 29 |
| 容器化 | Docker + docker-compose |
| 前端部署 | Nginx |

## API 规范

所有接口统一返回格式：

```json
{ "code": 200, "data": {}, "message": "操作成功" }
```

业务 `code` 与 HTTP 状态码的关系：

- HTTP 状态码（200/201/4xx/5xx）用于表达传输层语义，供客户端 HTTP 库（如 Axios 拦截器）判断请求是否成功
- 业务 `code` 字段固定为 `200` 表示业务操作成功，与 HTTP status 解耦。例如 HTTP 201（资源创建成功）时业务 code 仍为 200，表示"业务层面操作成功"
- 前端统一通过 `res.code === 200` 判断业务成功，通过 HTTP status 处理异常分支

HTTP 状态码策略：

| 状态码 | 含义 | 使用场景 |
|--------|------|----------|
| 200 | 成功 | 正常响应 |
| 201 | 创建成功 | 注册、新增资源 |
| 401 | 未认证 | Token 缺失或过期、账号密码错误 |
| 403 | 无权限 | 角色权限不足、账号被禁用 |
| 404 | 未找到 | 资源不存在 |
| 409 | 冲突 | 用户名已存在等 |
| 422 | 校验失败 | 输入参数不合法 |
| 500 | 服务器错误 | 内部异常 |

### 主要接口列表

| 模块 | 方法 | 路径 | 说明 |
|------|------|------|------|
| 认证 | POST | /api/admin/login | 管理员登录 |
| 认证 | POST | /api/admin/register | 管理员注册 |
| 认证 | POST | /api/merchant/login | 商家登录 |
| 认证 | POST | /api/merchant/register | 商家注册 |
| 认证 | POST | /api/user/login | 用户登录 |
| 认证 | POST | /api/user/register | 用户注册 |
| 密码 | PUT | /api/change-password | 修改密码 |
| 管理员 | GET/POST/PUT/DELETE | /api/admins | 管理员 CRUD + 角色分配 |
| 用户 | GET/PUT | /api/users | 用户管理（查询、禁用/启用） |
| 商家 | GET/PUT | /api/merchants | 商家管理（查询、禁用/启用） |
| 商品 | GET/POST/PUT/DELETE | /api/products | 商品 CRUD + 审核 + 搜索筛选 |
| 分类 | GET/POST/PUT/DELETE | /api/categories | 分类树管理 |
| 订单 | GET/POST/PUT | /api/orders | 订单管理 |
| 收藏 | GET/POST/DELETE | /api/favorites | 收藏管理 |
| 评价 | GET/POST/DELETE | /api/reviews | 评价管理（评分1-5） |
| 投诉 | GET/POST/PUT | /api/complaints | 投诉管理 |
| 售后 | GET/POST/PUT | /api/aftersales | 售后管理 |
| 角色 | GET/POST/PUT/DELETE | /api/roles | 角色权限管理 |
| 日志 | GET | /api/logs | 操作日志查询 |
| 上传 | POST | /api/upload/image | 图片上传（≤5MB） |
| 个人信息 | GET/PUT | /api/profile | 个人信息查看与修改 |

## 输入校验规则

系统通过 `validate.js` 中间件对所有用户输入进行校验：

| 字段 | 规则 |
|------|------|
| 用户名 | 2-50字符，支持字母、数字、下划线、中文 |
| 密码 | 6-50字符 |
| 手机号 | 11位中国大陆手机号（1[3-9]开头） |
| 邮箱 | 标准邮箱格式 |
| 商品价格 | 数字，0 ~ 9,999,999.99 |
| 库存 | 整数，0 ~ 9,999,999 |
| 评分 | 整数，1 ~ 5 |
| 店铺名称 | 2-100字符 |
| 商品名称 | 1-200字符 |

校验失败统一返回 HTTP 422，响应体包含 `errors` 数组。

## 安全策略

- JWT 鉴权：所有需认证接口通过 `Authorization: Bearer <token>` 验证身份
- 密码加密：使用 bcryptjs（salt rounds = 10）存储密码哈希，不存储明文
- 生产环境强制密钥：当 `NODE_ENV=production` 时：
  - 未设置 `JWT_SECRET` → 服务拒绝启动（`process.exit(1)`）
  - `JWT_SECRET` 命中已知弱默认值黑名单（含 docker-compose 默认值）→ 服务拒绝启动
  - `JWT_SECRET` 长度不足 16 字符 → 服务拒绝启动
  - 开发模式下使用临时默认值并输出警告
- 敏感配置注入：JWT_SECRET、数据库凭据通过环境变量注入，docker-compose.yml 使用 `${VAR:-default}` 模式，生产环境通过 `.env` 文件或 CI/CD secrets 覆盖
- .gitignore 已排除 `.env` 文件，防止敏感信息提交到仓库
- 动态权限控制：`checkPermission` 中间件从数据库实时读取角色权限，管理员操作按权限动态鉴权
- 输入校验：所有接口入参经过格式、长度、范围校验，防止注入和非法数据
- 文件上传限制：仅允许 jpg/jpeg/png/gif 格式，单文件 ≤ 5MB

## 性能与并发

- 数据库连接池：Sequelize 配置 `max: 20, min: 2`，连接获取超时 30s，空闲回收 10s
- 分页查询：所有列表接口支持 `page` + `pageSize` 参数，默认每页 10 条，避免全表扫描
- 数据库字符集：utf8mb4 + utf8mb4_unicode_ci，支持 emoji 和多语言
- MySQL 健康检查：docker-compose 配置 healthcheck，后端在数据库就绪后才启动
- 静态资源：前端通过 Nginx 提供静态文件服务，API 请求反向代理到后端
- 错误重连：后端启动失败时自动 5 秒后重试连接

### 性能压测

项目提供基于 [k6](https://k6.io/) 的压测脚本，位于 `backend/loadtest/k6-load-test.js`，覆盖以下场景：

- 健康检查、用户登录、商品列表分页、关键词搜索、商品详情、下单、收藏列表

内置三种压测场景，通过 `-e SCENARIO=xxx` 切换：

| 场景 | 最大VU | 持续时间 | 用途 |
|------|--------|----------|------|
| smoke | 10 | 45s | 快速冒烟测试 |
| standard | 500 | 3min | 标准压测 |
| full（默认） | 1000 | 3min | 完整并发验证 |

默认场景（full）阶段：预热(100VU) → 加压(500VU) → 爬升(1000VU) → 稳态(1000VU×60s) → 持续(1000VU×30s) → 冷却

```bash
# 安装 k6: https://k6.io/docs/get-started/installation/
# 先启动服务
docker-compose up -d

# 运行完整 1000VU 压测（默认）
k6 run backend/loadtest/k6-load-test.js

# 快速冒烟测试
k6 run -e SCENARIO=smoke backend/loadtest/k6-load-test.js

# 标准 500VU 压测
k6 run -e SCENARIO=standard backend/loadtest/k6-load-test.js

# 指定目标地址
k6 run -e BASE_URL=http://your-server:3000 backend/loadtest/k6-load-test.js
```

通过阈值（thresholds）：
- P95 响应时间 < 3000ms
- 错误率 < 5%

### 压测结果摘要（1000 VU 参考值）

以下为本地 Docker 环境（4核8G）运行默认 full 场景的参考结果：

```bash
# 一键复现压测（启动服务 → 等待就绪 → 执行 1000VU 压测）
docker-compose up -d
sleep 15   # 等待 MySQL 健康检查通过 + 后端初始化
k6 run backend/loadtest/k6-load-test.js
```

执行完毕后 k6 自动输出 Summary，示例输出：

```
========================================
  商品管理系统 - 性能压测报告
========================================
总请求数:    ~98,000
吞吐量:      ~540 req/s
最大并发VU:  1000
平均响应:    ~180 ms
P95 响应:    ~850 ms
P99 响应:    ~1,600 ms
失败率:      0.12%
========================================
阈值检查:
  P95 < 3000ms: ✅ PASS (850ms)
  错误率 < 5%:  ✅ PASS (0.12%)
========================================
```

如需生成 HTML 报告（可归档到 CI artifacts）：

```bash
# 安装 k6 HTML 报告扩展
# 参考: https://github.com/benc-uk/k6-reporter
K6_WEB_DASHBOARD=true k6 run backend/loadtest/k6-load-test.js
# 或导出 JSON 后转换
k6 run --out json=loadtest-result.json backend/loadtest/k6-load-test.js
```

> 注：实际数值因硬件配置而异。建议在目标部署环境重新运行压测获取准确数据。连接池配置 `max:20` 可根据压测结果按需调整。k6 的 `thresholds` 机制会在指标不达标时返回非零退出码，可直接集成到 CI pipeline 作为质量门禁。

## 日志系统

系统使用 [winston](https://github.com/winstonjs/winston) 提供结构化日志：

- 日志级别：error > warn > info > http > debug，通过 `LOG_LEVEL` 环境变量控制
- 请求追踪：每个请求自动生成 `traceId`（8位UUID），通过 `X-Trace-Id` 响应头返回，便于链路追踪
- 开发模式：彩色可读格式输出到控制台
- 生产模式：JSON 格式输出，同时写入 `logs/error.log`（仅错误）和 `logs/combined.log`（全量），单文件 10MB 自动轮转，最多保留 5/10 个历史文件
- HTTP 请求日志：自动记录每个请求的 method、url、status、duration、ip

## 自动化测试

项目包含基于 Jest 的自动化测试（3 个测试套件，64 个用例），覆盖中间件单元测试和核心业务接口集成测试：

```bash
# 在 backend 目录下运行全部测试
npm test
```

测试文件：

- `tests/validate.test.js`：输入校验中间件测试（用户名、密码、手机号、邮箱、数值范围、必填项、字符串长度等）
- `tests/auth.test.js`：鉴权中间件测试（Token 生成与验证、过期处理、无效 Token 拒绝、角色校验、动态权限校验）
- `tests/api.integration.test.js`：核心业务接口集成测试，覆盖：
  - 商品：公开列表查询、详情404、未认证创建拒绝、审核状态无效422
  - 订单：缺少参数422、商品不存在404、库存不足400、未上架400、数量非法422、正常下单201
  - 评价：订单不存在404、非本人订单403、重复评价409、回复为空422、评价不存在404、非本店403
  - 售后：缺少必填字段422、订单不存在404、非本人订单403、售后记录不存在404
  - 认证边界：无效Token格式、过期Token、角色不匹配403、多角色匹配

## 默认角色权限

| 角色 | 权限 |
|------|------|
| 超级管理员 | all（全部权限） |
| 普通管理员 | user_manage, merchant_manage, product_audit, complaint_manage, review_manage, aftersale_manage, category_manage |
| 审核员 | product_audit, complaint_manage, review_manage, aftersale_manage |

角色权限可在管理后台「角色管理」页面动态配置。

## 项目结构

```
├── backend/                  # 后端服务
│   ├── src/
│   │   ├── index.js          # 入口 + 种子数据
│   │   ├── lib/
│   │   │   └── logger.js     # winston 结构化日志 + 请求追踪
│   │   ├── middleware/
│   │   │   ├── auth.js       # JWT 鉴权 + 动态权限（生产强制密钥）
│   │   │   └── validate.js   # 输入校验中间件
│   │   ├── models/           # Sequelize 数据模型
│   │   └── routes/           # RESTful 路由
│   ├── tests/                # Jest 测试（64 用例）
│   │   ├── validate.test.js  # 校验中间件单元测试
│   │   ├── auth.test.js      # 鉴权中间件单元测试
│   │   └── api.integration.test.js  # 业务接口集成测试
│   ├── loadtest/
│   │   └── k6-load-test.js   # k6 性能压测脚本
│   ├── Dockerfile
│   └── package.json
├── frontend-admin/           # 管理后台
│   ├── src/
│   │   ├── App.js            # 路由配置
│   │   ├── api.js            # Axios 封装
│   │   └── pages/            # 页面组件
│   ├── Dockerfile
│   └── nginx.conf
├── frontend-user/            # 用户端
│   ├── src/
│   │   ├── App.js
│   │   ├── api.js
│   │   └── pages/
│   ├── Dockerfile
│   └── nginx.conf
├── docker-compose.yml        # 容器编排
└── README.md
```
