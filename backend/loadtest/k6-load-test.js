/**
 * k6 性能压测脚本
 *
 * 安装 k6: https://k6.io/docs/get-started/installation/
 *
 * 运行方式:
 *   k6 run backend/loadtest/k6-load-test.js
 *   k6 run --vus 100 --duration 60s backend/loadtest/k6-load-test.js
 *
 * 自定义参数:
 *   k6 run -e BASE_URL=http://localhost:3000 backend/loadtest/k6-load-test.js
 */
import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Rate, Trend } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';

// 自定义指标
const errorRate = new Rate('errors');
const loginDuration = new Trend('login_duration');
const productListDuration = new Trend('product_list_duration');
const productDetailDuration = new Trend('product_detail_duration');
const orderCreateDuration = new Trend('order_create_duration');

// 压测场景配置（通过 -e SCENARIO=xxx 切换）
const SCENARIO = __ENV.SCENARIO || 'full';

const scenarios = {
  // 快速冒烟测试
  smoke: {
    stages: [
      { duration: '10s', target: 10 },
      { duration: '30s', target: 10 },
      { duration: '5s', target: 0 },
    ]
  },
  // 标准压测（500 VU）
  standard: {
    stages: [
      { duration: '10s', target: 50 },
      { duration: '30s', target: 200 },
      { duration: '60s', target: 200 },
      { duration: '30s', target: 500 },
      { duration: '30s', target: 500 },
      { duration: '20s', target: 0 },
    ]
  },
  // 完整压测（1000 VU，验证并发≥1000）
  full: {
    stages: [
      { duration: '15s', target: 100 },    // 预热：15秒爬升到100
      { duration: '30s', target: 500 },    // 加压：30秒爬升到500
      { duration: '30s', target: 1000 },   // 加压：30秒爬升到1000
      { duration: '60s', target: 1000 },   // 稳态：维持1000并发60秒
      { duration: '30s', target: 1000 },   // 持续维持
      { duration: '15s', target: 0 },      // 冷却
    ]
  }
};

export const options = {
  stages: scenarios[SCENARIO] ? scenarios[SCENARIO].stages : scenarios.full.stages,
  thresholds: {
    http_req_duration: ['p(95)<3000'],   // 95%请求 < 3秒
    http_req_failed: ['rate<0.05'],      // 错误率 < 5%
    errors: ['rate<0.05'],
    login_duration: ['p(95)<2000'],
    product_list_duration: ['p(95)<2000'],
    product_detail_duration: ['p(95)<1000'],
  },
};

export default function () {
  let token = '';

  group('健康检查', () => {
    const res = http.get(`${BASE_URL}/health`);
    check(res, { 'health 200': (r) => r.status === 200 }) || errorRate.add(1);
  });

  group('用户登录', () => {
    const payload = JSON.stringify({ username: 'user', password: 'user123' });
    const params = { headers: { 'Content-Type': 'application/json' } };
    const res = http.post(`${BASE_URL}/api/user/login`, payload, params);
    loginDuration.add(res.timings.duration);
    const ok = check(res, { 'login 200': (r) => r.status === 200 });
    if (ok) {
      token = JSON.parse(res.body).data.token;
    } else {
      errorRate.add(1);
    }
  });

  group('商品列表（分页）', () => {
    const page = Math.floor(Math.random() * 3) + 1;
    const res = http.get(`${BASE_URL}/api/products?page=${page}&pageSize=10`);
    productListDuration.add(res.timings.duration);
    check(res, { 'product list 200': (r) => r.status === 200 }) || errorRate.add(1);
  });

  group('商品搜索（关键词）', () => {
    const keywords = ['手机', '耳机', '笔记本', '连衣裙', '跑步鞋'];
    const kw = keywords[Math.floor(Math.random() * keywords.length)];
    const res = http.get(`${BASE_URL}/api/products?keyword=${encodeURIComponent(kw)}`);
    check(res, { 'search 200': (r) => r.status === 200 }) || errorRate.add(1);
  });

  group('商品详情', () => {
    const id = Math.floor(Math.random() * 10) + 1;
    const res = http.get(`${BASE_URL}/api/products/${id}`);
    productDetailDuration.add(res.timings.duration);
    check(res, { 'detail 200 or 404': (r) => r.status === 200 || r.status === 404 }) || errorRate.add(1);
  });

  group('用户下单', () => {
    if (!token) return;
    const payload = JSON.stringify({ product_id: Math.floor(Math.random() * 10) + 1, quantity: 1 });
    const params = { headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` } };
    const res = http.post(`${BASE_URL}/api/orders`, payload, params);
    orderCreateDuration.add(res.timings.duration);
    check(res, { 'order created': (r) => [200, 201, 400].includes(r.status) }) || errorRate.add(1);
  });

  group('收藏列表', () => {
    if (!token) return;
    const params = { headers: { Authorization: `Bearer ${token}` } };
    const res = http.get(`${BASE_URL}/api/favorites`, params);
    check(res, { 'favorites 200': (r) => r.status === 200 }) || errorRate.add(1);
  });

  sleep(0.5);
}

export function handleSummary(data) {
  const p95 = data.metrics.http_req_duration.values['p(95)'];
  const p99 = data.metrics.http_req_duration.values['p(99)'];
  const avg = data.metrics.http_req_duration.values['avg'];
  const maxVUs = data.metrics.vus_max ? data.metrics.vus_max.values.max : 'N/A';
  const totalReqs = data.metrics.http_reqs.values.count;
  const rps = data.metrics.http_reqs.values.rate;
  const failRate = data.metrics.http_req_failed.values.rate;

  const summary = `
========================================
  商品管理系统 - 性能压测报告
========================================
总请求数:    ${totalReqs}
吞吐量:      ${rps.toFixed(1)} req/s
最大并发VU:  ${maxVUs}
平均响应:    ${avg.toFixed(0)} ms
P95 响应:    ${p95.toFixed(0)} ms
P99 响应:    ${p99.toFixed(0)} ms
失败率:      ${(failRate * 100).toFixed(2)}%
========================================
阈值检查:
  P95 < 3000ms: ${p95 < 3000 ? '✅ PASS' : '❌ FAIL'} (${p95.toFixed(0)}ms)
  错误率 < 5%:  ${failRate < 0.05 ? '✅ PASS' : '❌ FAIL'} (${(failRate * 100).toFixed(2)}%)
========================================
`;
  console.log(summary);
  return { stdout: summary };
}
