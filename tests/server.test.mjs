import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'ps-auth-test-'));
const DB = path.join(TMP, 'site.db');
const NEW_PASSWORD = 'n3w-Pass-2027';

let child = null;
let origin = '';

function freePort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.on('error', reject);
    s.listen(0, '127.0.0.1', () => {
      const p = s.address().port;
      s.close(() => resolve(p));
    });
  });
}

async function startServer() {
  const port = await freePort();
  origin = `http://127.0.0.1:${port}`;
  child = spawn(process.execPath, ['server/index.mjs'], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', SITE_DB: DB },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let out = '';
  child.stdout.on('data', (d) => (out += d));
  child.stderr.on('data', (d) => (out += d));
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    if (/listening on/.test(out)) return;
    if (child.exitCode !== null) throw new Error('server exited early: ' + out);
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error('server start timeout: ' + out);
}

async function stopServer() {
  if (!child) return;
  const c = child;
  child = null;
  await new Promise((resolve) => {
    c.once('exit', resolve);
    c.kill();
    setTimeout(() => {
      try {
        c.kill('SIGKILL');
      } catch (err) {
        /* already gone */
      }
      resolve();
    }, 2000).unref();
  });
}

async function call(method, pathname, { body, cookie, headers } = {}) {
  const h = { ...(headers || {}) };
  if (cookie) h.cookie = cookie;
  let payload;
  if (body !== undefined) {
    payload = typeof body === 'string' ? body : JSON.stringify(body);
    if (!h['content-type']) h['content-type'] = 'application/json';
  }
  return fetch(origin + pathname, { method, headers: h, body: payload, redirect: 'manual' });
}

function cookiesFrom(res) {
  const list = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
  return list.map((c) => c.split(';')[0]).join('; ');
}

function parseContentJs(text) {
  const sandbox = { window: {} };
  vm.runInNewContext(text, sandbox, { timeout: 1000 });
  return JSON.parse(JSON.stringify(sandbox.window.SITE_CONTENT));
}

const MUT = { 'x-requested-with': 'ps-admin' };

async function login(username, password, extraHeaders = {}) {
  return call('POST', '/api/auth/login', {
    body: { username, password },
    headers: { ...MUT, origin, ...extraHeaders },
  });
}

before(async () => {
  await startServer();
});

after(async () => {
  await stopServer();
  try {
    fs.rmSync(TMP, { recursive: true, force: true });
  } catch (err) {
    /* temp cleanup best effort */
  }
});

test('访客只读：首页、content.js 与静态资源边界', async () => {
  const home = await call('GET', '/');
  assert.equal(home.status, 200);
  const html = await home.text();
  assert.match(html, /id="roleBtn"/);
  assert.ok(!html.includes('id="editBtn"'), '编辑入口不应再默认出现在 HTML 里');
  assert.match(html, /id="roleDialog"/);

  const cjs = await call('GET', '/content.js?v=test');
  assert.equal(cjs.status, 200);
  assert.match(cjs.headers.get('content-type'), /javascript/);
  assert.match(cjs.headers.get('cache-control'), /no-store/);
  const content = parseContentJs(await cjs.text());
  assert.equal(content.name, '你的名字');
  assert.equal(content.works.length, 3);

  for (const p of ['/package.json', '/package-lock.json', '/server/index.mjs', '/server/app.mjs', '/tests/server.test.mjs', '/README.md', '/data/site.db', '/backup.bat', '/.git/config', '/node_modules/express/package.json', '/_build/build.js']) {
    const r = await call('GET', p);
    assert.equal(r.status, 404, `${p} 应被挡掉，实际 ${r.status}`);
  }

  const unknownApi = await call('GET', '/api/nope');
  assert.equal(unknownApi.status, 404);
  assert.equal((await unknownApi.json()).code, 'NOT_FOUND');

  const s = await call('GET', '/api/auth/session');
  assert.deepEqual(await s.json(), { authenticated: false, role: 'visitor' });
  assert.match(s.headers.get('cache-control'), /no-store/);
  assert.equal(s.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(s.headers.get('x-frame-options'), 'SAMEORIGIN');
});

test('未登录写保护 + CSRF / Origin / Content-Type', async () => {
  const before = parseContentJs(await (await call('GET', '/content.js')).text());

  const noCookie = await call('PUT', '/api/content', { body: before, headers: { ...MUT, origin } });
  assert.equal(noCookie.status, 401);
  assert.equal((await noCookie.json()).code, 'UNAUTHENTICATED');

  const loginRes = await login('admin', '123456');
  assert.equal(loginRes.status, 200);
  assert.deepEqual(await loginRes.json(), { authenticated: true, role: 'admin', username: 'admin', defaultPassword: true });
  const adminCookie = cookiesFrom(loginRes);
  assert.match(adminCookie, /ps_session=/);

  // 会话可读
  const sess = await call('GET', '/api/auth/session', { cookie: adminCookie });
  assert.deepEqual(await sess.json(), { authenticated: true, role: 'admin', username: 'admin', defaultPassword: true });

  // 缺自定义头
  let r = await call('PUT', '/api/content', { body: before, cookie: adminCookie });
  assert.equal(r.status, 403);
  assert.equal((await r.json()).code, 'CSRF_BLOCKED');

  // 跨站 Origin
  r = await call('PUT', '/api/content', { body: before, cookie: adminCookie, headers: { ...MUT, origin: 'https://evil.example' } });
  assert.equal(r.status, 403);
  assert.equal((await r.json()).code, 'CSRF_BLOCKED');

  // 同站 Origin 但协议不符（降级/伪造）
  r = await call('PUT', '/api/content', { body: before, cookie: adminCookie, headers: { ...MUT, origin: origin.replace('http:', 'https:') } });
  assert.equal(r.status, 403);

  // 非 JSON Content-Type
  r = await call('PUT', '/api/content', { body: JSON.stringify(before), cookie: adminCookie, headers: { ...MUT, origin, 'content-type': 'text/plain' } });
  assert.equal(r.status, 415);

  // 非法 JSON
  r = await call('PUT', '/api/content', { body: '{bad json', cookie: adminCookie, headers: { ...MUT, origin } });
  assert.equal(r.status, 400);
  assert.equal((await r.json()).code, 'BAD_JSON');

  // 内容没被改动
  const after = parseContentJs(await (await call('GET', '/content.js')).text());
  assert.deepEqual(after, before);
});

test('管理员保存 → 访客立即可见，且危险字符被安全转义', async () => {
  const loginRes = await login('admin', '123456');
  const adminCookie = cookiesFrom(loginRes);
  const base = parseContentJs(await (await call('GET', '/content.js')).text());

  const modified = JSON.parse(JSON.stringify(base));
  modified.name = '林砚';
  modified.statement = '把复杂的事做清楚，把清楚的事做耐用。';
  modified.highlight = '做清楚';
  modified.works[0].title = '新的作品标题';
  modified.works[0].detail = '包含危险片段 </script><script>alert(1)</script> 以及 \u2028 行分隔符';
  modified.stats[0] = { value: '9', suffix: '年', label: '深耕' };
  modified.extraEvil = '<img src=x onerror=alert(1)>';

  const put = await call('PUT', '/api/content', { body: modified, cookie: adminCookie, headers: { ...MUT, origin } });
  assert.equal(put.status, 200);
  const putJson = await put.json();
  assert.equal(putJson.ok, true);
  assert.ok(!Number.isNaN(Date.parse(putJson.updatedAt)));

  // 访客（不带 cookie）看到的 content.js 已是新内容
  const visitorCjs = await (await call('GET', '/content.js')).text();
  assert.ok(!visitorCjs.includes('</script>'), 'content.js 中不能出现未转义的 </script>');
  assert.ok(!visitorCjs.includes('extraEvil'), '未知字段应被剥掉');
  const seen = parseContentJs(visitorCjs);
  assert.equal(seen.name, '林砚');
  assert.equal(seen.works[0].title, '新的作品标题');
  assert.equal(seen.works[0].detail, '包含危险片段 </script><script>alert(1)</script> 以及 \u2028 行分隔符');
  assert.equal(seen.stats[0].value, '9');
  assert.deepEqual(seen.links, base.links);
  assert.ok(!('extraEvil' in seen));

  // 管理员会话不因保存而掉线
  const sess = await call('GET', '/api/auth/session', { cookie: adminCookie });
  assert.equal((await sess.json()).authenticated, true);
});

test('服务端内容校验：危险链接 / 超长 / 超量 / 超大请求体', async () => {
  const adminCookie = cookiesFrom(await login('admin', '123456'));
  const base = parseContentJs(await (await call('GET', '/content.js')).text());

  const save = (obj) => call('PUT', '/api/content', { body: obj, cookie: adminCookie, headers: { ...MUT, origin } });

  const badLink = JSON.parse(JSON.stringify(base));
  badLink.works[0].link = 'javascript:alert(1)';
  let r = await save(badLink);
  assert.equal(r.status, 400);
  let j = await r.json();
  assert.equal(j.code, 'INVALID_CONTENT');
  assert.match(j.error, /作品 1 项目网址/);

  const badImage = JSON.parse(JSON.stringify(base));
  badImage.works[1].image = 'data:image/svg+xml,<svg onload=alert(1)>';
  r = await save(badImage);
  assert.equal(r.status, 400);
  assert.match((await r.json()).error, /作品 2 截图地址/);

  const badExt = JSON.parse(JSON.stringify(base));
  badExt.links[0].url = '//evil.example/phish';
  r = await save(badExt);
  assert.equal(r.status, 400);
  assert.match((await r.json()).error, /外链 1 网址/);

  const longName = JSON.parse(JSON.stringify(base));
  longName.name = 'x'.repeat(61);
  r = await save(longName);
  assert.equal(r.status, 400);
  assert.match((await r.json()).error, /名字/);

  const tooManyWorks = JSON.parse(JSON.stringify(base));
  tooManyWorks.works = Array.from({ length: 13 }, () => ({ title: 'a' }));
  r = await save(tooManyWorks);
  assert.equal(r.status, 400);
  assert.match((await r.json()).error, /作品最多 12 个/);

  const badEmail = JSON.parse(JSON.stringify(base));
  badEmail.email = 'not an email';
  r = await save(badEmail);
  assert.equal(r.status, 400);
  assert.match((await r.json()).error, /邮箱/);

  const huge = JSON.parse(JSON.stringify(base));
  huge.about = 'x'.repeat(140 * 1024);
  r = await save(huge);
  assert.equal(r.status, 413);
  assert.equal((await r.json()).code, 'PAYLOAD_TOO_LARGE');

  // 以上失败均未污染已保存内容
  const now = parseContentJs(await (await call('GET', '/content.js')).text());
  assert.equal(now.name, '林砚');
  assert.equal(now.works[0].link, '');
  assert.equal(now.email, base.email);
});

test('重置密码：必须验证当前账号密码，改后旧会话全部失效', async () => {
  const oldCookie = cookiesFrom(await login('admin', '123456'));
  const pw = (body, cookie = oldCookie) => call('POST', '/api/auth/password', { body, cookie, headers: { ...MUT, origin } });

  let r = await pw({ username: 'admin', currentPassword: '123456', newPassword: '123' });
  assert.equal(r.status, 400);
  assert.equal((await r.json()).code, 'WEAK_PASSWORD');

  r = await pw({ username: 'admin', currentPassword: '123456', newPassword: '123456' });
  assert.equal(r.status, 400);
  assert.equal((await r.json()).code, 'SAME_PASSWORD');

  r = await pw({ username: 'admin', currentPassword: 'wrong-pass', newPassword: NEW_PASSWORD });
  assert.equal(r.status, 401);
  assert.equal((await r.json()).code, 'INVALID_CREDENTIALS');

  r = await pw({ username: 'root', currentPassword: '123456', newPassword: NEW_PASSWORD });
  assert.equal(r.status, 401);

  r = await pw({ username: 'admin', currentPassword: '123456', newPassword: NEW_PASSWORD });
  assert.equal(r.status, 200);
  const okJson = await r.json();
  assert.equal(okJson.ok, true);
  const freshCookie = cookiesFrom(r);
  assert.match(freshCookie, /ps_session=/);

  // 发起重置的那个会话拿到新 cookie，仍可用
  r = await call('GET', '/api/auth/session', { cookie: freshCookie });
  const sess = await r.json();
  assert.equal(sess.authenticated, true);
  assert.equal(sess.defaultPassword, false);

  // 旧 cookie（改密前签发的）立即失效
  r = await call('PUT', '/api/content', { body: parseContentJs(await (await call('GET', '/content.js')).text()), cookie: oldCookie, headers: { ...MUT, origin } });
  assert.equal(r.status, 401);
  assert.equal((await r.json()).code, 'SESSION_EXPIRED');

  // 旧密码登不上，新密码可以
  r = await login('admin', '123456');
  assert.equal(r.status, 401);
  r = await login('admin', NEW_PASSWORD);
  assert.equal(r.status, 200);
  assert.equal((await r.json()).defaultPassword, false);
});

test('登录限流：连续失败 8 次后第 9 次返回 429', async () => {
  const xff = { 'x-forwarded-for': '203.0.113.77' };
  for (let i = 0; i < 8; i++) {
    const r = await login('admin', 'definitely-wrong', xff);
    assert.equal(r.status, 401, `第 ${i + 1} 次失败应为 401`);
  }
  const blocked = await login('admin', NEW_PASSWORD, xff);
  assert.equal(blocked.status, 429);
  assert.equal((await blocked.json()).code, 'RATE_LIMITED');

  // 其他 IP 不受影响
  const other = await login('admin', NEW_PASSWORD, { 'x-forwarded-for': '203.0.113.78' });
  assert.equal(other.status, 200);
});

test('登出、重启持久化与旧密码不再有效', async () => {
  const loginRes = await login('admin', NEW_PASSWORD);
  const cookie = cookiesFrom(loginRes);
  const out = await call('POST', '/api/auth/logout', { cookie, headers: { ...MUT, origin } });
  assert.equal(out.status, 204);
  const cleared = out.headers.getSetCookie().join('\n');
  assert.match(cleared, /ps_session=;|ps_session=;/);

  // 重启服务：内容、密码、会话密钥都应保留
  await stopServer();
  assert.ok(fs.existsSync(DB), '数据库文件应已落盘');
  await startServer();

  assert.equal((await login('admin', '123456')).status, 401);
  const relogin = await login('admin', NEW_PASSWORD);
  assert.equal(relogin.status, 200);
  const again = parseContentJs(await (await call('GET', '/content.js')).text());
  assert.equal(again.name, '林砚');
  assert.equal(again.works[0].title, '新的作品标题');
  assert.equal(again.stats[0].value, '9');
});
