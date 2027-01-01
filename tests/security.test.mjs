import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { Store } from '../server/store.mjs';
import { createApp } from '../server/app.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'ps-sec-test-'));
const DB = path.join(TMP, 'site.db');
let store;
let server;
let origin;

async function start() {
  store = await Store.open(DB);
  const app = await createApp({ store, rootDir: ROOT, quiet: true });
  server = app.listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  origin = `http://127.0.0.1:${server.address().port}`;
}
async function stop() {
  if (server) {
    const s = server;
    server = null;
    await new Promise((r) => s.close(() => r()));
  }
}

const MUT = { 'x-requested-with': 'ps-admin' };
async function call(method, p, { body, cookie, headers } = {}) {
  const h = { ...(headers || {}) };
  if (cookie) h.cookie = cookie;
  let payload;
  if (body !== undefined) {
    payload = typeof body === 'string' ? body : JSON.stringify(body);
    if (!h['content-type']) h['content-type'] = 'application/json';
  }
  return fetch(origin + p, { method, headers: h, body: payload, redirect: 'manual' });
}
function cookiesFrom(res) {
  return res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
}
function parseContentJs(text) {
  const sandbox = { window: {} };
  vm.runInNewContext(text, sandbox, { timeout: 1000 });
  return JSON.parse(JSON.stringify(sandbox.window.SITE_CONTENT));
}
async function adminCookie(password = '123456') {
  const r = await call('POST', '/api/auth/login', { body: { username: 'admin', password }, headers: { ...MUT, origin } });
  assert.equal(r.status, 200);
  return cookiesFrom(r);
}

before(async () => { await start(); });
after(async () => { await stop(); try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (e) {} });

test('静态白名单：编码反斜杠 / 穿越 / 双斜杠等 30 种变体全部 404，公开资源正常', async () => {
  const evil = [
    '/server/app.mjs', '/server%2fapp.mjs', '/server%5capp.mjs', '/server\\app.mjs', '//server/app.mjs', '//server//app.mjs',
    '/./server/app.mjs', '/%73erver/app.mjs', '/SERVER/APP.MJS', '/foo/%2e%2e/server/app.mjs', '/%2e%2e/package.json',
    '/..%2fpackage.json', '/_build%5cbuild.js', '/_build%5csrc%5capp.js', '/_backup%5cv22-before-auth%5ccontent.js',
    '/node_modules%5cexpress/package.json', '/data%5c..%5cpackage.json', '/data/site.db', '/tests%5cserver.test.mjs',
    '/package.json', '/package-lock.json', '/README.md', '/readme%2emd', '/.git/config', '/backup.bat', '/restore.bat',
    '/backup%2ebat', '/backup.bat.', '/server%252fapp.mjs', '/%2e%2e%5cpackage.json', '/docs/auth-login-light.png',
    '/node_modules/.bin/express', '/_build/src/index.html', '/.gitignore', '/index.html.map', '/app.js.map',
  ];
  for (const p of evil) {
    const r = await call('GET', p);
    assert.equal(r.status, 404, `${p} 应为 404，实际 ${r.status}`);
  }
  for (const p of ['/', '/?sharecode=ODFCXCOQDR', '/index.html', '/style.css?v=1', '/app.js', '/effects.js', '/content.js?v=1']) {
    const r = await call('GET', p);
    assert.equal(r.status, 200, `${p} 应为 200，实际 ${r.status}`);
  }
  const head = await call('HEAD', '/');
  assert.equal(head.status, 200);
});

test('未登录请求不能耗尽管理员的改密限流额度', async () => {
  const xff = { 'x-forwarded-for': '203.0.113.200' };
  for (let i = 0; i < 15; i++) {
    const r = await call('POST', '/api/auth/password', {
      body: { username: 'admin', currentPassword: 'x', newPassword: 'abcdef1' },
      headers: { ...MUT, origin, ...xff },
    });
    assert.equal(r.status, 401, `第 ${i + 1} 次未登录请求应为 401，实际 ${r.status}`);
  }
  // 同一 IP 站主登录后仍能正常改密（不被上面的 15 次刷接口影响）
  const login = await call('POST', '/api/auth/login', {
    body: { username: 'admin', password: '123456' },
    headers: { ...MUT, origin, ...xff },
  });
  assert.equal(login.status, 200);
  const cookie = cookiesFrom(login);
  const pw = await call('POST', '/api/auth/password', {
    body: { username: 'admin', currentPassword: '123456', newPassword: 'SecTest#2027' },
    headers: { ...MUT, origin, ...xff },
    cookie,
  });
  assert.equal(pw.status, 200, `改密不应被未登录请求限流，实际 ${pw.status} ${await pw.text()}`);
  // 改回 123456 供后续用例使用
  const re = await call('POST', '/api/auth/password', {
    body: { username: 'admin', currentPassword: 'SecTest#2027', newPassword: '123456' },
    headers: { ...MUT, origin },
    cookie: cookiesFrom(pw),
  });
  assert.equal(re.status, 200);
});

test('Cookie 安全属性、HTTPS 代理下 Secure、伪造/篡改签名拒绝', async () => {
  const httpLogin = await call('POST', '/api/auth/login', { body: { username: 'admin', password: '123456' }, headers: { ...MUT, origin } });
  const httpSet = httpLogin.headers.getSetCookie().join('\n');
  assert.match(httpSet, /httponly/);
  assert.match(httpSet, /samesite=lax/);
  assert.ok(!/;\s*secure\b/i.test(httpSet), '纯 HTTP 本地连接不应加 Secure');

  const httpsLogin = await call('POST', '/api/auth/login', {
    body: { username: 'admin', password: '123456' },
    headers: { ...MUT, origin: 'https://site.example', 'x-forwarded-proto': 'https', 'x-forwarded-host': 'site.example' },
  });
  assert.equal(httpsLogin.status, 200);
  const httpsSet = httpsLogin.headers.getSetCookie().join('\n');
  assert.equal((httpsSet.match(/;\s*secure\b/gi) || []).length, 2, 'HTTPS 下主 cookie 与签名 cookie 都要带 Secure');
  const httpsCookie = cookiesFrom(httpsLogin);
  const authed = await call('GET', '/api/auth/session', { cookie: httpsCookie });
  assert.equal((await authed.json()).authenticated, true);

  // 反代改写 X-Forwarded-Host 为内部域名时，只要 Origin 命中 Host 或转发链任一域名就应放行；外地域名仍拒绝
  const rewritten = await call('POST', '/api/auth/login', {
    body: { username: 'admin', password: '123456' },
    headers: { ...MUT, origin: 'https://internal.sandbox.local', 'x-forwarded-host': 'internal.sandbox.local', 'x-forwarded-proto': 'https' },
  });
  assert.equal(rewritten.status, 200);
  const evilOrigin = await call('POST', '/api/auth/login', {
    body: { username: 'admin', password: '123456' },
    headers: { ...MUT, origin: 'https://evil.example', 'x-forwarded-host': 'internal.sandbox.local', 'x-forwarded-proto': 'https' },
  });
  assert.equal(evilOrigin.status, 403);

  // 模拟 WorkBuddy 网关：Host 被改写为 127.0.0.1、无 X-Forwarded-Host、X-Forwarded-Proto=https，配置 SITE_PUBLIC_HOST 后仅放行该域名
  const proxyApp = await createApp({ store, rootDir: ROOT, quiet: true, publicOrigins: ['my-personal-site-91364.app.workbuddy.host'] });
  const proxySrv = proxyApp.listen(0, '127.0.0.1');
  await new Promise((r) => proxySrv.once('listening', r));
  const proxyBase = 'http://127.0.0.1:' + proxySrv.address().port;
  try {
    const proxyLogin = await fetch(proxyBase + '/api/auth/login', {
      method: 'POST',
      headers: { ...MUT, 'content-type': 'application/json', origin: 'https://my-personal-site-91364.app.workbuddy.host', 'x-forwarded-proto': 'https' },
      body: JSON.stringify({ username: 'admin', password: '123456' }),
    });
    assert.equal(proxyLogin.status, 200);
    const proxyEvil = await fetch(proxyBase + '/api/auth/login', {
      method: 'POST',
      headers: { ...MUT, 'content-type': 'application/json', origin: 'https://evil.example', 'x-forwarded-proto': 'https' },
      body: JSON.stringify({ username: 'admin', password: '123456' }),
    });
    assert.equal(proxyEvil.status, 403);
  } finally {
    proxySrv.closeAllConnections();
    await new Promise((r) => proxySrv.close(() => r()));
  }

  // 篡改 payload 保留旧签名 → 拒绝
  const rawPair = httpLogin.headers.getSetCookie().find((s) => s.startsWith('ps_session=')).split(';')[0];
  const [name, val] = rawPair.split('=');
  const payload = JSON.parse(Buffer.from(val, 'base64').toString('utf8'));
  const forgedVal = Buffer.from(JSON.stringify({ uid: payload.uid, epoch: payload.epoch + 1 })).toString('base64');
  const sigPart = httpLogin.headers.getSetCookie().find((s) => s.startsWith('ps_session.sig=')).split(';')[0];
  const forged = `${name}=${forgedVal}; ${sigPart}`;
  assert.equal((await call('GET', '/api/auth/session', { cookie: forged })).status, 200);
  assert.equal((await (await call('GET', '/api/auth/session', { cookie: forged })).json()).authenticated, false);

  // 缺签名 cookie → 拒绝
  assert.equal((await (await call('GET', '/api/auth/session', { cookie: rawPair })).json()).authenticated, false);

  // 账号枚举防护：错账号与错密码响应体一致
  const badUser = await call('POST', '/api/auth/login', { body: { username: 'nobody', password: '123456' }, headers: { ...MUT, origin } });
  const badPass = await call('POST', '/api/auth/login', { body: { username: 'admin', password: 'wrong-pass' }, headers: { ...MUT, origin } });
  assert.equal(badUser.status, badPass.status);
  assert.deepEqual(await badUser.json(), await badPass.json());
});

test('CORS 预检不放行跨域凭据写入', async () => {
  const pre = await call('OPTIONS', '/api/content', {
    headers: { Origin: 'https://evil.example', 'Access-Control-Request-Method': 'PUT', 'Access-Control-Request-Headers': 'x-requested-with,content-type' },
  });
  assert.equal(pre.headers.get('access-control-allow-origin'), null);
  assert.equal(pre.headers.get('access-control-allow-credentials'), null);
  assert.equal(pre.headers.get('access-control-allow-headers'), null);
});

test('原型链污染、畸形 JSON、异常字符与 ogImage 保留', async () => {
  const cookie = await adminCookie();
  const base = parseContentJs(await (await call('GET', '/content.js')).text());

  const polluted = JSON.parse(JSON.stringify(base));
  polluted.name = '原型测试';
  polluted.__proto__ = { polluted: 'yes' };
  let r = await call('PUT', '/api/content', { body: polluted, cookie, headers: { ...MUT, origin } });
  assert.equal(r.status, 200);
  assert.equal({}.polluted, undefined, 'Object.prototype 不能被污染');
  const after = parseContentJs(await (await call('GET', '/content.js')).text());
  assert.equal('__proto__' in Object(after) && Object.prototype.hasOwnProperty.call(after, '__proto__'), false);

  const badEmail = JSON.parse(JSON.stringify(after));
  badEmail.email = 'a@b<script>';
  r = await call('PUT', '/api/content', { body: badEmail, cookie, headers: { ...MUT, origin } });
  assert.equal(r.status, 400);

  const spaceUrl = JSON.parse(JSON.stringify(after));
  spaceUrl.works[0].link = 'https://example.com/\npath';
  r = await call('PUT', '/api/content', { body: spaceUrl, cookie, headers: { ...MUT, origin } });
  assert.equal(r.status, 400);

  // 先存 ogImage，再保存普通编辑内容（编辑器不带 ogImage）→ 应保留
  const withOg = JSON.parse(JSON.stringify(after));
  withOg.ogImage = 'images/og-test.png';
  assert.equal((await call('PUT', '/api/content', { body: withOg, cookie, headers: { ...MUT, origin } })).status, 200);
  const normalEdit = JSON.parse(JSON.stringify(after));
  normalEdit.name = '保留分享图测试';
  assert.equal((await call('PUT', '/api/content', { body: normalEdit, cookie, headers: { ...MUT, origin } })).status, 200);
  const finalC = parseContentJs(await (await call('GET', '/content.js')).text());
  assert.equal(finalC.name, '保留分享图测试');
  assert.equal(finalC.ogImage, 'images/og-test.png');
});

test('并发读写不损坏数据；重启后会话 Cookie 仍有效，改密使其全部失效', async () => {
  const cookie = await adminCookie();
  const base = parseContentJs(await (await call('GET', '/content.js')).text());

  // 12 个并发 PUT 交替写不同 title + 同时 40 个并发 GET content.js
  const writes = Array.from({ length: 12 }, (_, i) => {
    const c = JSON.parse(JSON.stringify(base));
    c.works[0].title = '并发标题-' + i;
    return call('PUT', '/api/content', { body: c, cookie, headers: { ...MUT, origin } }).then((r) => assert.equal(r.status, 200));
  });
  const reads = Array.from({ length: 40 }, async () => {
    const r = await call('GET', '/content.js');
    assert.equal(r.status, 200);
    parseContentJs(await r.text());
  });
  await Promise.all([...writes, ...reads]);
  const latest = parseContentJs(await (await call('GET', '/content.js')).text());
  assert.match(latest.works[0].title, /^并发标题-\d+$/);

  // 重启进程内应用（同一 DB 文件与密钥）→ 旧会话 Cookie 仍然有效（会话密钥持久化在 DB）
  await stop();
  await start();
  const afterRestart = await call('GET', '/api/auth/session', { cookie });
  assert.equal((await afterRestart.json()).authenticated, true);
  const persisted = parseContentJs(await (await call('GET', '/content.js')).text());
  assert.equal(persisted.works[0].title, latest.works[0].title);

  // 改密后该 Cookie 失效
  const pw = await call('POST', '/api/auth/password', {
    body: { username: 'admin', currentPassword: '123456', newPassword: 'Restart#123' },
    cookie, headers: { ...MUT, origin },
  });
  assert.equal(pw.status, 200);
  const afterChangeSession = await (await call('GET', '/api/auth/session', { cookie })).json();
  assert.equal(afterChangeSession.authenticated, false);
  await call('POST', '/api/auth/password', {
    body: { username: 'admin', currentPassword: 'Restart#123', newPassword: '123456' },
    cookie: cookiesFrom(pw), headers: { ...MUT, origin },
  });
});
