/**
 * 个人网站构建脚本（Rust 工具链）
 * 源码：_build/src/（永不压缩，直接可读可改）
 * 工具：oxlint（Rust 静态检查） -> SWC（Rust JS 压缩） -> LightningCSS（Rust CSS 压缩）
 * 注意：content.js 永远不压缩；子进程调用统一用异步 spawn（本机 spawnSync 会 EBUSY）。
 */
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const vm = require('vm');

const root = path.resolve(__dirname, '..') + path.sep;
const srcDir = __dirname + path.sep + 'src' + path.sep;
// 优先用本地 node_modules（devDependencies，可在任意机器复现构建），找不到再回退到本机 Temp 工具目录
const toolsDir = 'C:/Users/123/AppData/Local/Temp/rust-tools/node_modules';
function loadTool(name, resolveSub) {
  try {
    const localPath = path.resolve(root, 'node_modules', name, resolveSub || '');
    if (fs.existsSync(localPath)) return require(localPath);
    return require(name + (resolveSub ? '/' + resolveSub : ''));
  } catch (e) {
    return require(path.join(toolsDir, name, resolveSub || ''));
  }
}
const swc = loadTool('@swc/core');
const { transform: cssTransform } = loadTool('lightningcss');
const oxlintCandidates = [
  path.resolve(root, 'node_modules', 'oxlint', 'bin', 'oxlint'),
  'C:/Users/123/AppData/Local/Temp/rust-tools/node_modules/oxlint/bin/oxlint',
  'C:/Users/123/AppData/Local/Temp/oxlint-pkg/main/package/bin/oxlint'
];
const oxlintBin = oxlintCandidates.find(p => fs.existsSync(p));
if (!oxlintBin) throw new Error('oxlint binary not found');

function runOxlint() {
  return new Promise((resolve, reject) => {
    const args = [
      oxlintBin,
      '-c', path.join(srcDir, '.oxlintrc.json'),
      '-D', 'no-undef', '-D', 'no-redeclare', '-D', 'no-const-assign',
      '-A', 'no-unused-vars', '-A', 'no-unused-expressions',
      path.join(srcDir, 'app.js'), path.join(srcDir, 'effects.js')
    ];
    const t0 = Date.now();
    const p = spawn(process.execPath, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    p.stdout.on('data', d => out += d);
    p.stderr.on('data', d => out += d);
    p.on('error', reject);
    p.on('close', code => {
      console.log('[oxlint] exit=' + code + ' in ' + (Date.now() - t0) + 'ms');
      if (code !== 0) { console.error(out); reject(new Error('oxlint failed')); }
      else console.log(out.trim().split('\n').slice(-2).join('\n'));
      resolve();
    });
  });
}

(async () => {
  const tStart = Date.now();
  await runOxlint();

  const jsOpts = { compress: { passes: 2 }, mangle: true, module: false };
  const appSrc = fs.readFileSync(srcDir + 'app.js', 'utf8');
  const effSrc = fs.readFileSync(srcDir + 'effects.js', 'utf8');
  const appOut = (await swc.minify(appSrc, jsOpts)).code;
  const effOut = (await swc.minify(effSrc, jsOpts)).code;
  fs.writeFileSync(root + 'app.js', appOut);
  fs.writeFileSync(root + 'effects.js', effOut);

  const cssSrc = fs.readFileSync(srcDir + 'style.css', 'utf8');
  const cssOut = cssTransform({ filename: 'style.css', code: Buffer.from(cssSrc), minify: true, targets: { chrome: 110 << 16 } }).code;
  fs.writeFileSync(root + 'style.css', cssOut);

  // HTML：保留可读结构，只统一刷新 ?v= 缓存版本号
  let html = fs.readFileSync(srcDir + 'index.html', 'utf8');
  const V = 'v' + Date.now().toString().slice(-8);
  html = html.replace(/(src|href)="(app\.js|effects\.js|style\.css|content\.js)(?:\?v=[A-Za-z0-9]+)?"/g, function(_, attr, file) {
    return attr + '="' + file + '?v=' + V + '"';
  });
  if (!html.includes('content.js?v=' + V)) throw new Error('content.js version stamp failed');

  // 静态 meta 从 content.js 生成：社交爬虫与搜索引擎不跑 JS，必须在 HTML 里就给正确值
  const metaSandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(root + 'content.js', 'utf8'), metaSandbox, { filename: 'content.js', timeout: 1000 });
  const SITE = (metaSandbox.window && metaSandbox.window.SITE_CONTENT) || {};
  const escAttr = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const siteName = String(SITE.name || '').trim() || '你的名字';
  const pageTitle = siteName + ' · 个人主页';
  const pageDesc = String(SITE.intro || SITE.statement || '个人主页：简介、作品与联系。').trim().slice(0, 160);
  const replaceOrThrow = (input, re, value, label) => {
    if (!re.test(input)) throw new Error('meta 注入锚点缺失: ' + label);
    return input.replace(re, () => value);
  };
  html = replaceOrThrow(html, /<title>[\s\S]*?<\/title>/, '<title>' + escAttr(pageTitle) + '</title>', 'title');
  html = replaceOrThrow(html, /<meta name="description" content="[^"]*">/, '<meta name="description" content="' + escAttr(pageDesc) + '">', 'description');
  html = replaceOrThrow(html, /<meta property="og:title" content="[^"]*">/, '<meta property="og:title" content="' + escAttr(pageTitle) + '">', 'og:title');
  html = replaceOrThrow(html, /<meta property="og:description" content="[^"]*">/, '<meta property="og:description" content="' + escAttr(pageDesc) + '">', 'og:description');
  if (SITE.ogImage && String(SITE.ogImage).trim()) {
    const ogImg = '<meta property="og:image" content="' + escAttr(SITE.ogImage) + '">';
    if (/\<meta property="og:image"/.test(html)) {
      html = replaceOrThrow(html, /<meta property="og:image" content="[^"]*">/, ogImg, 'og:image');
    } else {
      html = replaceOrThrow(html, /<meta property="og:description"/, ogImg + '\n<meta property="og:description"', 'og:image insert');
    }
  }
  fs.writeFileSync(root + 'index.html', html);

  const kb = n => (n / 1024).toFixed(1) + ' KB';
  console.log('[build] done in ' + (Date.now() - tStart) + 'ms, version=' + V);
  console.log('  app.js     :', kb(Buffer.byteLength(appSrc)), '->', kb(Buffer.byteLength(appOut)));
  console.log('  effects.js :', kb(Buffer.byteLength(effSrc)), '->', kb(Buffer.byteLength(effOut)));
  console.log('  style.css  :', kb(Buffer.byteLength(cssSrc)), '->', kb(Buffer.byteLength(cssOut)));
})().catch(e => { console.error('BUILD FAILED:', e); process.exit(1); });
