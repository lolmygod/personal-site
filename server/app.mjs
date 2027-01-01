import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import express from 'express';
import helmet from 'helmet';
import cookieSession from 'cookie-session';
import { rateLimit } from 'express-rate-limit';
import { hashPassword, verifyPassword } from './auth.mjs';
import { contentSchema, loginSchema, passwordSchema, formatIssue } from './schema.mjs';

export const DEFAULT_USERNAME = 'admin';
export const DEFAULT_PASSWORD = '123456';
export const MIN_PASSWORD_LEN = 6;
export const SESSION_COOKIE = 'ps_session';
export const CSRF_HEADER = 'x-requested-with';
export const CSRF_VALUE = 'ps-admin';

/** 从仓库里的 content.js 读取种子内容（只读本地可信文件，带超时）。 */
export function loadSeedContent(rootDir) {
  try {
    const code = fs.readFileSync(path.join(rootDir, 'content.js'), 'utf8');
    const sandbox = { window: {} };
    vm.runInNewContext(code, sandbox, { filename: 'content.js', timeout: 1000 });
    const data = sandbox.window && sandbox.window.SITE_CONTENT;
    return data && typeof data === 'object' ? JSON.parse(JSON.stringify(data)) : null;
  } catch (err) {
    console.error('[seed] 读取 content.js 失败：' + err.message);
    return null;
  }
}

/** 生成前端直接执行的 content.js；转义 < 防止内容里出现 </script> 一类注入。 */
export function renderContentJs(content, updatedAt) {
  const json = JSON.stringify(content)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
  const stamp = String(updatedAt || '').replace(/\*\//g, '');
  return '/* 由站主后台发布' + (stamp ? ' · 更新于 ' + stamp : '') + ' */\nwindow.SITE_CONTENT = ' + json + ';\n';
}

// 静态资源改为「白名单放行」：Windows 下反斜杠等价于 /，黑名单很容易漏掉 %5c、穿越或编码变体。
const PUBLIC_FILES = new Set(['/index.html', '/style.css', '/app.js', '/effects.js', '/favicon.ico', '/robots.txt', '/sitemap.xml']);
const PUBLIC_DIRS = ['/images/', '/assets/', '/media/'];

/** 只允许站点真正需要的公开文件与素材目录；其余路径（含反斜杠、隐藏文件、上级目录）一律 404。 */
export function isAllowedStaticPath(rawPath) {
  const decoded = safeDecode(String(rawPath || ''));
  if (decoded == null || !decoded.startsWith('/')) return false;
  if (decoded.includes('\\') || decoded.includes('\0') || decoded.includes('//')) return false;
  if (decoded === '/') return true;
  const segments = decoded.split('/').filter(Boolean);
  if (segments.some((s) => s === '.' || s === '..' || s.startsWith('.'))) return false;
  if (PUBLIC_FILES.has(decoded)) return true;
  return PUBLIC_DIRS.some((dir) => decoded.startsWith(dir) && decoded.length > dir.length);
}

function safeDecode(p) {
  try {
    return decodeURIComponent(p);
  } catch (err) {
    return null;
  }
}

export async function createApp({ store, rootDir, quiet = false, publicOrigins } = {}) {
  const log = quiet ? () => {} : (...args) => console.log(...args);
  // 反代把 Host 改写成 127.0.0.1 且不传 X-Forwarded-Host 时，用 SITE_PUBLIC_HOST / SITE_PUBLIC_ORIGINS 显式声明对外域名
  const originInput = Array.isArray(publicOrigins)
    ? publicOrigins.join(',')
    : publicOrigins || process.env.SITE_PUBLIC_ORIGINS || process.env.SITE_PUBLIC_HOST || '';
  const configuredOrigins = originInput
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => (/^https?:\/\//i.test(s) ? s.replace(/\/+$/, '') : 'https://' + s.replace(/\/+$/, '')));
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // ---- 首次启动：创建 admin 账号、会话密钥，并把 content.js 灌入数据库 ----
  if (!store.getAdmin()) {
    const hash = await hashPassword(DEFAULT_PASSWORD);
    store.createAdmin(DEFAULT_USERNAME, hash, Date.now());
    log(`[init] 已创建管理员账号 ${DEFAULT_USERNAME}（初始密码 ${DEFAULT_PASSWORD}，登录后请重置）`);
  }
  let secret = store.getSetting('session_secret');
  if (!secret || secret.length < 32) {
    secret = crypto.randomBytes(32).toString('hex');
    store.setSetting('session_secret', secret);
  }
  let seedFallback = null;
  if (!store.getContent()) {
    const seed = loadSeedContent(rootDir);
    const parsed = seed ? contentSchema.safeParse(seed) : null;
    if (parsed && parsed.success) {
      seedFallback = parsed.data;
      store.setContent(parsed.data, new Date().toISOString());
      log('[init] 已用 content.js 初始化站点内容');
    } else if (parsed) {
      console.warn('[init] content.js 未通过校验，跳过种子：' + formatIssue(parsed.error.issues[0]));
    }
  }
  const dummyHash = await hashPassword(crypto.randomBytes(24).toString('hex'));

  // ---- 基础安全响应头（CSP 只放行本站、jsdelivr CDN 与首屏内联主题脚本哈希；禁插件与 base 劫持）----
  const themeScriptHash = (() => {
    try {
      const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
      const m = html.match(/<script>([\s\S]*?)<\/script>/);
      return m ? "'sha256-" + crypto.createHash('sha256').update(m[1], 'utf8').digest('base64') + "'" : null;
    } catch (err) {
      return null;
    }
  })();
  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: false,
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", ...(themeScriptHash ? [themeScriptHash] : []), 'https://cdn.jsdelivr.net'],
          styleSrc: ["'self'", "'unsafe-inline'"], // GSAP / Lenis 需要设置行内 style
          imgSrc: ["'self'", 'data:', 'https:'],
          fontSrc: ["'self'", 'data:'],
          connectSrc: ["'self'", 'https:'], // 放行 WorkBuddy analytics 上报
          workerSrc: ["'self'", 'blob:'],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
          frameAncestors: ["'self'"],
          upgradeInsecureRequests: null, // 不在本地 HTTP 下强升子资源到 HTTPS
        },
      },
      crossOriginEmbedderPolicy: false,
      strictTransportSecurity: { maxAge: 15552000, includeSubDomains: false },
    })
  );

  // ---- API 公共中间件 ----
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  // 跨站请求防护：自定义头（跨站必触发预检）+ Origin 同源校验 + 仅接受 JSON
  app.use('/api', (req, res, next) => {
    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') return next();
    if (req.get(CSRF_HEADER) !== CSRF_VALUE) {
      return res.status(403).json({ error: '请求来源校验失败', code: 'CSRF_BLOCKED' });
    }
    const origin = req.get('origin');
    if (origin) {
      let ok = false;
      try {
        const u = new URL(origin);
        // 反代可能改写 Host / X-Forwarded-Host / X-Forwarded-Proto（如 WorkBuddy 网关）；
        // 同源判据允许与 Host 或 X-Forwarded-Host 任一匹配，协议按转发链判断。
        const hosts = [req.get('host'), req.get('x-forwarded-host')]
          .filter(Boolean)
          .flatMap((h) => String(h).split(','))
          .map((h) => h.trim());
        const protos = [req.protocol, req.get('x-forwarded-proto')]
          .filter(Boolean)
          .flatMap((p) => String(p).split(','))
          .map((p) => p.trim());
        ok =
          (u.protocol === 'https:' || u.protocol === 'http:') &&
          (configuredOrigins.includes(u.origin) ||
            (hosts.includes(u.host) && protos.includes(u.protocol.slice(0, -1))) ||
            // 未显式配置对外域名、但网关将 Host 改写成回环地址并转发 HTTPS 时的兜底
            (configuredOrigins.length === 0 &&
              protos.includes('https') &&
              u.protocol === 'https:' &&
              hosts.length > 0 &&
              hosts.every((h) => /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(h))));
      } catch (err) {
        ok = false;
      }
      if (!ok) return res.status(403).json({ error: '请求来源校验失败', code: 'CSRF_BLOCKED' });
    }
    const hasBody = Number(req.get('content-length') || 0) > 0 || !!req.get('transfer-encoding');
    if (hasBody && !/^application\/json\b/i.test(req.get('content-type') || '')) {
      return res.status(415).json({ error: '请求需为 JSON', code: 'UNSUPPORTED_MEDIA_TYPE' });
    }
    next();
  });

  app.use('/api', express.json({ limit: '128kb', type: 'application/json' }));

  // 签名 Cookie 会话（只存 uid + 密码纪元，密码一改旧会话自动失效）
  const sessionCore = cookieSession({
    name: SESSION_COOKIE,
    keys: [secret],
    maxAge: 7 * 24 * 60 * 60 * 1000,
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    overwrite: true,
  });
  app.use('/api', (req, res, next) => {
    sessionCore(req, res, (err) => {
      if (err) return next(err);
      if (req.sessionOptions) req.sessionOptions.secure = !!req.secure; // 仅在 HTTPS（含反代 X-Forwarded-Proto）下加 Secure
      next();
    });
  });

  // ---- 登录限流：10 分钟内失败 8 次（登录）/ 6 次（重置密码）即 429 ----
  const limiterBase = {
    windowMs: 10 * 60 * 1000,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    handler: (req, res) =>
      res.status(429).json({ error: '尝试次数过多，请 10 分钟后再试', code: 'RATE_LIMITED' }),
  };
  const loginLimiter = rateLimit({ ...limiterBase, limit: 8 });
  const passwordLimiter = rateLimit({ ...limiterBase, limit: 6 });

  function requireAdmin(req, res, next) {
    const s = req.session;
    const admin = store.getAdmin();
    if (!s || !s.uid || !admin || s.uid !== admin.id) {
      return res.status(401).json({ error: '请先登录管理员账号', code: 'UNAUTHENTICATED' });
    }
    if (s.epoch !== admin.password_changed_at) {
      req.session = null;
      return res.status(401).json({ error: '登录已失效，请重新登录', code: 'SESSION_EXPIRED' });
    }
    req.admin = admin;
    next();
  }

  const api = express.Router();
  api.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  api.get('/health', (req, res) => res.json({ ok: true }));

  api.get('/auth/session', (req, res) => {
    const admin = store.getAdmin();
    const s = req.session;
    const authed = !!(s && s.uid && admin && s.uid === admin.id && s.epoch === admin.password_changed_at);
    if (!authed) {
      if (s && s.uid) req.session = null;
      return res.json({ authenticated: false, role: 'visitor' });
    }
    res.json({ authenticated: true, role: 'admin', username: admin.username, defaultPassword: admin.is_default });
  });

  api.post('/auth/login', loginLimiter, async (req, res, next) => {
    try {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: formatIssue(parsed.error.issues[0]), code: 'INVALID_INPUT' });
      }
      const { username, password } = parsed.data;
      const admin = store.getAdmin();
      if (!admin) return res.status(503).json({ error: '管理员账号尚未初始化', code: 'NOT_READY' });
      const hash = admin.username === username ? admin.password_hash : dummyHash;
      const valid = await verifyPassword(hash, password);
      if (!valid || admin.username !== username) {
        return res.status(401).json({ error: '账号或密码不正确', code: 'INVALID_CREDENTIALS' });
      }
      req.session = { uid: admin.id, epoch: admin.password_changed_at };
      res.json({ authenticated: true, role: 'admin', username: admin.username, defaultPassword: admin.is_default });
    } catch (err) {
      next(err);
    }
  });

  api.post('/auth/logout', (req, res) => {
    req.session = null;
    res.status(204).end();
  });

  // 先校验登录再进限流：避免未登录脚本刷接口耗尽真正站主的改密额度
  api.post('/auth/password', requireAdmin, passwordLimiter, async (req, res, next) => {
    try {
      const parsed = passwordSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: formatIssue(parsed.error.issues[0]), code: 'INVALID_INPUT' });
      }
      const { username, currentPassword, newPassword } = parsed.data;
      const admin = req.admin;
      const hash = admin.username === username ? admin.password_hash : dummyHash;
      const valid = await verifyPassword(hash, currentPassword);
      if (!valid || admin.username !== username) {
        return res.status(401).json({ error: '当前账号或密码不正确', code: 'INVALID_CREDENTIALS' });
      }
      if (newPassword.length < MIN_PASSWORD_LEN) {
        return res.status(400).json({ error: `新密码至少 ${MIN_PASSWORD_LEN} 位`, code: 'WEAK_PASSWORD' });
      }
      if (newPassword === currentPassword) {
        return res.status(400).json({ error: '新密码不能与当前密码相同', code: 'SAME_PASSWORD' });
      }
      const newHash = await hashPassword(newPassword);
      const changedAt = Math.max(Date.now(), admin.password_changed_at + 1);
      store.setAdminPassword(newHash, changedAt);
      req.session = { uid: admin.id, epoch: changedAt };
      res.json({ ok: true, changedAt });
    } catch (err) {
      next(err);
    }
  });

  api.put('/content', requireAdmin, (req, res) => {
    const parsed = contentSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: '内容校验失败 · ' + formatIssue(parsed.error.issues[0]), code: 'INVALID_CONTENT' });
    }
    const nextContent = parsed.data;
    const prev = store.getContent();
    // 编辑器不暴露 ogImage：保存时保留已有值
    if (!nextContent.ogImage && prev && prev.content && prev.content.ogImage) {
      nextContent.ogImage = prev.content.ogImage;
    }
    const updatedAt = new Date().toISOString();
    store.setContent(nextContent, updatedAt);
    res.json({ ok: true, updatedAt });
  });

  app.use('/api', api);

  // ---- 内容脚本：始终从数据库现取，访客与管理员看到同一份已发布内容 ----
  app.get('/content.js', (req, res) => {
    const saved = store.getContent();
    const content = saved ? saved.content : seedFallback || {};
    res.set('Cache-Control', 'no-store, max-age=0');
    res.type('application/javascript; charset=utf-8');
    res.send(renderContentJs(content, saved && saved.updatedAt));
  });

  // ---- 静态站点：/api 交给后面的 JSON 404，非 GET/HEAD 交给后续处理，其余先过白名单 ----
  app.use((req, res, next) => {
    if (req.path === '/api' || req.path.startsWith('/api/')) return next();
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    const p = safeDecode(req.path);
    if (p == null) return res.status(400).type('text/plain; charset=utf-8').send('Bad Request');
    if (!isAllowedStaticPath(p)) return res.status(404).type('text/plain; charset=utf-8').send('Not Found');
    next();
  });

  app.use(
    express.static(rootDir, {
      index: 'index.html',
      dotfiles: 'ignore',
      setHeaders(res, filePath) {
        const rel = path.relative(rootDir, filePath).replace(/\\/g, '/');
        if (rel.endsWith('.html')) res.setHeader('Cache-Control', 'no-cache');
        else res.setHeader('Cache-Control', 'public, max-age=3600, must-revalidate');
      },
    })
  );

  app.use((req, res) => {
    if (req.path.startsWith('/api/')) return res.status(404).json({ error: '接口不存在', code: 'NOT_FOUND' });
    res.status(404).type('text/plain; charset=utf-8').send('Not Found');
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    if (err && err.type === 'entity.too.large') {
      return res.status(413).json({ error: '内容过大（上限 128 KB）', code: 'PAYLOAD_TOO_LARGE' });
    }
    if (err && (err.type === 'entity.parse.failed' || err instanceof SyntaxError)) {
      return res.status(400).json({ error: '请求内容不是合法的 JSON', code: 'BAD_JSON' });
    }
    console.error('[error]', req.method, req.originalUrl, (err && err.stack) || err);
    if (req.path.startsWith('/api/')) return res.status(500).json({ error: '服务器内部错误', code: 'INTERNAL' });
    res.status(500).type('text/plain; charset=utf-8').send('Internal Server Error');
  });

  return app;
}
