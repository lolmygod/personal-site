/**
 * 个人网站构建脚本（Rust 工具链）
 * 源码：_build/src/（永不压缩，直接可读可改）
 * 工具：oxlint（Rust 静态检查） -> SWC（Rust JS 压缩） -> LightningCSS（Rust CSS 压缩）
 * 注意：content.js 永远不压缩；子进程调用统一用异步 spawn（本机 spawnSync 会 EBUSY）。
 */
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const root = path.resolve(__dirname, '..') + path.sep;
const srcDir = __dirname + path.sep + 'src' + path.sep;
const toolsDir = 'C:/Users/123/AppData/Local/Temp/rust-tools/node_modules';
const swc = require(path.join(toolsDir, '@swc/core'));
const { transform: cssTransform } = require(path.join(toolsDir, 'lightningcss'));
const oxlintCandidates = [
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
  fs.writeFileSync(root + 'index.html', html);

  const kb = n => (n / 1024).toFixed(1) + ' KB';
  console.log('[build] done in ' + (Date.now() - tStart) + 'ms, version=' + V);
  console.log('  app.js     :', kb(Buffer.byteLength(appSrc)), '->', kb(Buffer.byteLength(appOut)));
  console.log('  effects.js :', kb(Buffer.byteLength(effSrc)), '->', kb(Buffer.byteLength(effOut)));
  console.log('  style.css  :', kb(Buffer.byteLength(cssSrc)), '->', kb(Buffer.byteLength(cssOut)));
})().catch(e => { console.error('BUILD FAILED:', e); process.exit(1); });
