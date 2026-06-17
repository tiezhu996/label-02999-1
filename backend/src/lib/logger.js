/**
 * 结构化日志模块
 * 基于 winston 提供分级日志、traceId 关联、JSON 格式输出
 */
const winston = require('winston');
const crypto = require('crypto');

// 日志级别：error > warn > info > http > debug
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss.SSS' }),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'product-backend' },
  transports: [
    new winston.transports.Console({
      format: process.env.NODE_ENV === 'production'
        ? winston.format.json()
        : winston.format.combine(
            winston.format.colorize(),
            winston.format.printf(({ timestamp, level, message, traceId, ...meta }) => {
              const trace = traceId ? ` [${traceId}]` : '';
              const extra = Object.keys(meta).length > 1 ? ` ${JSON.stringify(meta)}` : '';
              return `${timestamp} ${level}${trace}: ${message}${extra}`;
            })
          )
    })
  ]
});

// 生产环境额外输出到文件（带轮转）
if (process.env.NODE_ENV === 'production') {
  logger.add(new winston.transports.File({
    filename: 'logs/error.log', level: 'error', maxsize: 10 * 1024 * 1024, maxFiles: 5
  }));
  logger.add(new winston.transports.File({
    filename: 'logs/combined.log', maxsize: 10 * 1024 * 1024, maxFiles: 10
  }));
}

/**
 * 请求追踪中间件 - 为每个请求生成 traceId 并注入日志上下文
 */
const requestTracer = (req, res, next) => {
  req.traceId = req.headers['x-trace-id'] || crypto.randomUUID().slice(0, 8);
  res.setHeader('X-Trace-Id', req.traceId);

  const start = Date.now();
  const originalEnd = res.end;
  res.end = function (...args) {
    const duration = Date.now() - start;
    logger.http('request completed', {
      traceId: req.traceId,
      method: req.method,
      url: req.originalUrl,
      status: res.statusCode,
      duration: `${duration}ms`,
      ip: req.ip
    });
    originalEnd.apply(res, args);
  };

  next();
};

module.exports = { logger, requestTracer };
