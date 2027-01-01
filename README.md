# 个人主页 · Personal Site

双主题（黑金 / 白蓝）个人作品集主页：**WebGL 流动光丝背景 + Apple 毛玻璃材质 + 可拨动金属铭牌 + 横向作品钉屏展廊**，带 **访客只读 / 站主登录后编辑发布** 两种模式。零前端框架（仅通过 CDN 引入 GSAP 与 Lenis 动效库，断网时文字与布局仍完整可读）；内容服务端是一个单端口 Node 服务（Express 5 + SQLite），不依赖任何外部数据库。

**在线预览**：https://my-personal-site-91364.app.workbuddy.host/?sharecode=ODFCXCOQDR

| 登录（访客图形，访客看不到编辑入口） | 管理员面板（深色） |
|---|---|
| ![登录弹窗](docs/auth-login-light.png) | ![管理员面板](docs/auth-admin-dark.png) |

| 暗色 · 黑金狂野（暖金透入毛玻璃） | 亮色 · 白蓝沉稳（冰蓝透入毛玻璃） |
|---|---|
| ![暗色预览](docs/preview-dark.png) | ![亮色预览](docs/preview-light.png) |

## 管理员 / 访客模式（v22）

- **访客（默认）**：右上角是带访客轮廓图形的「登录」胶囊，页面里没有任何编辑按钮；内容来自服务端已发布的 `content.js`，作品弹窗、主题切换、圆盘手势等体验不变。
- **站主（管理员）**：点「登录」（弹窗内提示「管理员登录入口，访客无需登录，直接浏览即可」）输入账号密码 → 右上角变成带盾牌图形的「管理员」胶囊 → 管理员面板里有 **编辑内容 / 重置密码 / 退出登录** 三项。编辑后点「保存并发布」，写入数据库并立即对访客生效（访客刷新即可看到）。
- **默认账号**：`admin` / `123456`（首次启动自动用 Argon2id 哈希写入数据库，**不存明文**）。登录后管理员面板会提示「仍在使用初始密码」，请在「重置密码」里改掉。
- **重置密码**：在管理员面板内操作，必须验证 **当前账号 + 当前密码**（初始即 `admin` / `123456`）再设新密码（至少 6 位、不能与当前密码相同）。改密后**其他设备/浏览器上的旧登录立即失效**（会话里带密码纪元，改密即作废）。
- **服务端才是判据**：访客即使绕过界面直接调 `PUT /api/content`、`POST /api/auth/password`，未登录一律 `401`；不是靠隐藏按钮做安全。

### 接口与安全

| 方法与路径 | 权限 | 说明 |
|---|---|---|
| `GET /content.js` | 公开 | 从数据库现取已发布内容（`Cache-Control: no-store`，`<` 转义为 `\u003c` 防脚本注入） |
| `GET /api/auth/session` | 公开 | `{ authenticated, role, username?, defaultPassword? }` |
| `POST /api/auth/login` | 公开（限流） | `{ username, password }` → 成功后下发签名 Cookie 会话（`HttpOnly`、`SameSite=Lax`、HTTPS 下自动加 `Secure`） |
| `POST /api/auth/logout` | 公开 | 清除会话 Cookie（204） |
| `POST /api/auth/password` | 管理员（限流） | `{ username, currentPassword, newPassword }`，验证当前凭据并更新密码纪元 |
| `PUT /api/content` | 管理员 | 保存整份站点内容，经 Zod 白名单校验后入库 |

- **密码学**：校验用 `@node-rs/argon2`（Argon2id，19 MiB / 2 轮 / 1 并行度）；会话用 `cookie-session` 签名 Cookie（HMAC，密钥首次启动随机生成并存库），只保存 `{ uid, 密码纪元 }`。
- **跨站请求防护**：所有写接口必须带自定义头 `X-Requested-With: ps-admin`（跨站会触发预检而被拦）、`Origin` 存在时必须与 `Host` 同源、请求体必须为 `application/json`；叠加 `SameSite=Lax` Cookie。
- **暴力破解**：`express-rate-limit`，同一 IP 10 分钟内登录失败 8 次 / **已登录后**重置密码失败 6 次即 `429`（成功请求不计数；未登录请求在进入限流前就被 `401` 拦掉，不会消耗站主的改密额度）。
- **内容校验**（`server/schema.mjs`）：只收白名单字段，未知字段剥掉；字符串逐项限长；外链只允许 `http(s)://`、`mailto:` 或 `/`、`./`、`../` 站内路径；作品截图只允许 `http(s)` 或相对路径（挡掉 `javascript:`、`data:`、`//host`）；整包上限 128 KB。
- **静态资源白名单（不是黑名单）**：只放行 `/`、`/index.html`、`/style.css`、`/app.js`、`/effects.js`、`/favicon.ico`、`/robots.txt`、`/sitemap.xml` 以及 `/images/`、`/assets/`、`/media/` 三个素材目录；`/content.js` 只走数据库动态路由。其余路径一律 404（Windows 下反斜杠 `%5c` 绕过黑名单的实测问题已用白名单根治）。未知 `/api/*` 返回 JSON `404 NOT_FOUND`。
- **安全响应头**：`helmet`，**已启用 CSP**——`script-src` 仅放行 `'self'`、`https://cdn.jsdelivr.net` 和首屏内联主题脚本的 `sha256` 哈希（不含 `unsafe-eval`/`unsafe-inline`）；`object-src 'none'`、`frame-ancestors 'self'`、`base-uri 'self'`、`form-action 'self'`；`style-src` 放行 `'unsafe-inline'`（GSAP / Lenis 的行内样式需要），`connect-src 'self' https:`（analytics 上报需要）；另有 `nosniff`、`X-Frame-Options: SAMEORIGIN`、HSTS 等。

## 特点

- **双主题反差**：暗色纯黑底 + 亮金流丝与亮金按钮；亮色暖白底 + 冰蓝丝绸与苹果蓝 `#0071E3` 按钮。
- **Apple 设计规范**：
  - 材质：毛玻璃面板与胶囊按钮（`backdrop-filter: blur(28px)`），按下即时 `scale(.97)` 反馈；
  - 手势：首屏铭牌支持直接拨动（1:1 跟手 + 惯性投射 + 临界阻尼弹簧停靠，可随时再抓打断）；
  - 过渡：展廊光带以临界阻尼弹簧和横向展开平滑流入，不突跳；
  - 可访问性：支持 `prefers-reduced-motion` 与 `prefers-contrast: more`；`?solid=1` 可手动切换实底模式。
- **横向作品钉屏展廊**：桌面端下滚时作品区钉住并横向推进，点击进入详情弹窗（`←` `→` 切换）；手机端自动退化为原生横滑卡片流。
- **点火火箭「回到顶部」**：毛玻璃胶囊按钮 + 圆头小火箭，点击火箭点火升空并平滑回到页首。
- **管理员 / 访客双模式**：访客只读无编辑入口；站主登录后（`admin` / `123456`，可重置）在管理员面板里编辑并发布，服务端鉴权、限流、内容校验、SQLite 持久化。

## 快速开始

```bash
npm install
npm start          # → http://127.0.0.1:3000
```

- 第一次启动会自动创建 `data/site.db`（SQLite 单文件）、写入管理员 `admin / 123456`，并用根目录的 `content.js` 作为初始内容。可用环境变量 `PORT`、`HOST`、`SITE_DB` 覆盖端口 / 监听地址 / 数据库位置。
- 直接双击 `index.html` 仍可离线预览，但只能浏览（访客模式）：没有服务端就没有登录与保存，右上角登录入口会隐藏。
- 线上发布：本目录是一个单端口 Node 服务（`package.json` 的 `start` 脚本），`data/` 与 `node_modules/` 不进仓库；首次上线后内容以线上数据库为准，`content.js` 只在数据库为空时当种子。

### 修改内容（管理员模式）

1. 打开站点 → 右上角「**登录**」→ 输入 `admin` / `123456`；
2. 在「管理员模式」面板点「**编辑内容**」，改完点「**保存并发布**」→ 页面自动刷新，访客刷新即可看到；
3. 在管理员面板点「**重置密码**」，填当前账号、当前密码（初始 `admin` / `123456`）+ 新密码 → 确认重置；之后旧密码与其它设备上的登录立即失效；
4. 「**退出登录**」回到访客视图（右上角恢复「登录」）。

> 也可以直接改 `content.js`（它仍是仓库里的种子内容，永不压缩），但只对「数据库为空的新环境」生效；线上内容以管理员后台保存进数据库的版本为准。

### 一键备份与还原（Windows 本地可选，旧版静态工具）

`backup.bat` / `restore.bat` 只覆盖 5 个静态站点文件（`index.html`、`style.css`、`app.js`、`effects.js`、`content.js`），不包含 `server/` 与 `data/site.db`。服务端代码请用 git 备份；线上内容建议定期在管理员后台核对或手动复制 `data/site.db`。备份脚本不参与网页运行。

## 开发与构建（可选）

只有想改动画、样式或前端结构时才需要构建。干净可读的源码在 `_build/src/`，根目录的 `app.js`、`effects.js`、`style.css` 是构建产物；服务端源码在 `server/`（直接运行，无需构建）。

- 构建链全部使用 **Rust 原生工具**：**oxlint**（静态查错：`no-undef` / `no-redeclare` / `no-const-assign`）、**SWC**（压缩 JS）、**LightningCSS**（压缩 CSS）。
- 构建命令：

  ```bash
  node _build/build.js
  ```

  脚本会自动运行 oxlint（报错即中止）、压缩 JS/CSS 并刷新资源版本号 `?v=` 防缓存。`content.js` 永不压缩。构建工具（`oxlint`、`@swc/core`、`lightningcss`）已列入 `devDependencies`，干净环境执行 `npm ci` 后 `npm run build` 即可复现构建（`build.js` 优先本地 `node_modules`，找不到再回退到本机 Temp 工具目录）。
- 服务端接口测试（真实启动进程 + 临时数据库，不影响 `data/site.db`）：

  ```bash
  npm test
  ```

## 目录结构

```text
├─ index.html          页面结构与语义 HTML（含登录 / 管理员面板 / 编辑器弹窗）
├─ style.css           构建后的压缩样式
├─ app.js              内容渲染 + 管理员/访客模式（登录、管理员面板、编辑器保存、重置密码）
├─ effects.js          WebGL 光丝背景、GSAP 滚动叙事、铭牌手势、火箭按钮等动效
├─ content.js          ★ 种子内容（数据库为空时用它初始化；之后以数据库为准）
├─ server/             ★ 服务端（Node 单端口 HTTP 服务，直接运行）
│  ├─ index.mjs        启动入口：读 PORT / HOST / SITE_DB，监听 0.0.0.0
│  ├─ app.mjs          Express 应用：安全头、CSRF/Origin、会话、限流、API、动态 content.js、静态白名单
│  ├─ store.mjs        SQLite 存储（sql.js，写入后原子落盘）：设置 / 内容 / 管理员
│  ├─ schema.mjs       Zod 内容白名单与字段校验
│  └─ auth.mjs         Argon2id 哈希与校验
├─ tests/
│  ├─ server.test.mjs   接口与认证/校验/限流测试（7 组用例）
│  └─ security.test.mjs 安全边界与并发/重启测试（6 组用例，共 13 组 `npm test`）
├─ package.json / package-lock.json
├─ data/               运行时生成（已 gitignore）：site.db
├─ docs/               预览与登录/管理员面板截图
├─ _build/
│  ├─ build.js         Rust 工具链构建脚本
│  └─ src/             未压缩可读前端源码（HTML / CSS / app.js / effects.js）
└─ _backup/            各版本存档
```

## 2027-01-01 管理员 / 访客模式（v22）

**为什么不是 Rust 服务端**：需求首选 Rust，但 WorkBuddy 发布沙箱只原生构建 Node.js / Python / Go / static（单端口、无外部数据库）；Rust 只能交叉编译 Linux 二进制塞进 Node 壳里绕过支持范围，既无法本地跑真（Linux 二进制），也押注沙箱架构/glibc，交付风险高于收益。因此采用发布环境原生支持的 **Node 20+**，认证与存储全部用成熟轮子而非手写：`express` 5、`zod` 4、`@node-rs/argon2`（**Rust 实现的 Argon2id**）、`cookie-session`、`express-rate-limit`、`helmet`、`sql.js`（SQLite WASM，免原生编译）、`write-file-atomic`。

- **存储**：`data/site.db` 三张表——`settings`（会话签名密钥）、`content`（单行 JSON + 更新时间）、`admin`（用户名、Argon2id 哈希、密码纪元、是否仍是初始密码）。每次写入全库导出后原子替换文件。
- **会话**：`ps_session` 签名 Cookie，`HttpOnly` + `SameSite=Lax` + `path=/`，HTTPS 下自动带 `Secure`；内容 `{ uid, epoch }`，管理员每次请求对照数据库的 `password_changed_at`，改密即令所有旧 Cookie 失效；有效期 7 天。
- **前端**：`_build/src/app.js` 新增 `api()`、`refreshSession()`、管理员面板（登录 / 三面板切换 / 重置密码 / 退出）、编辑器改为 `PUT /api/content` 保存并刷新；`index.html` 新增 `#roleDialog` 与 `#toast`，移除旧的「下载配置」；示例提示条按角色切换文案；登录弹窗面板提高不透明度（亮 88% / 暗 92%）保证正文与错误提示可读。
- **视觉**：新增 `role-btn`（管理员态着色 + 状态点）、管理员面板列表按钮、初始密码警告条、状态提示 toast，全部沿用既有毛玻璃变量与按压反馈（按钮 `scale(.97)`、列表 `scale(.985)`，`prefers-reduced-motion` 下全局关闭动画）。

### 验证记录（2027-01-01，全部本机实测）

- **构建**：oxlint `0 warnings / 0 errors`；`app.js` 34.3 KB → 20.9 KB，`style.css` 38.4 KB → 30.6 KB。
- **接口测试** `npm test`：7/7 通过（真实子进程 + 临时 DB）——
  1. 访客只读：首页 / `content.js` 200，`/package.json`、`/server/*`、`/data/*`、`/tests/*`、`README.md`、`backup.bat`、`/.git/config` 均 404，未知接口 JSON 404；
  2. 未登录 `PUT /api/content` → 401；缺自定义头 / 跨站 Origin / 协议不符 → 403；`text/plain` → 415；坏 JSON → 400；
  3. 管理员保存后访客（无 Cookie）`content.js` 立即是新内容，`</script>` 在输出中变为 `\u003c/script>`，未知字段被剥掉，管理员会话不掉线；
  4. 危险链接（`javascript:` / `data:` / `//host`）、超长字段、超量作品、非法邮箱 → 400 且内容不被污染；140 KB 请求体 → 413；
  5. 重置密码：过短 / 与当前相同 → 400，错当前密码或错账号 → 401；成功后改密前签发的旧 Cookie 调用写入 → 401 `SESSION_EXPIRED`，旧密码登录 401，新密码登录 200 且 `defaultPassword=false`；
  6. 同一 IP 连续 8 次错误登录后第 9 次 → 429，其他 IP 不受影响；
  7. 退出 204 并清 Cookie；杀掉进程重启后 SQLite 里的新密码、新内容、会话密钥都保留。
- **无头 Edge（CDP，1440×960 桌面 + 390×844 触屏）**：36 项断言全部通过，0 未捕获异常、0 `console.error`——
  - 访客初始：`data-role=visitor`、无 `#editBtn`、提示条为「站主登录后可编辑并发布」、无横向溢出；
  - 登录：错密码内联提示「账号或密码不正确」不关窗；`admin/123456` → 管理员面板、初始密码提醒可见、右上角变金色/蓝色「管理员」胶囊；
  - 编辑器回填 3 作品 / 3 指标，按钮为「保存并发布」；改名字 + 标题 + 强调词保存后自动刷新，新名字立刻出现在首屏，提示条消失，toast「已保存并发布 · 访客刷新即可看到」；
  - 重置密码：两次新密码不一致、少于 6 位在前端拦截；当前密码错误被服务端拒绝；成功后初始密码提醒消失；
  - 退出后浏览器无 `ps_session` Cookie；访客刷新看到已发布内容；页面内直接 `fetch PUT /api/content` → 401 `UNAUTHENTICATED` 且内容未变；旧密码 123456 登录失败，新密码成功；
  - 移动端：390 宽无横向溢出，胶囊高 44 px，登录弹窗完整落在视口内（left 20 / right 370 / bottom 625）；作品详情弹窗仍正常打开；
  - 可访问性：弹窗输入框全部有关联 label、按钮均有可读名称、有 `aria-live` 播报区。
- **离线双击 `index.html`**：`data-role=visitor`、登录按钮隐藏、3 张作品卡正常渲染、0 异常（纯静态环境无法登录，只能访客预览）。
- **新增配色对比度（WCAG 2.x，按合成后的弹窗底色计算）**：亮色 正文 15.13 / 次要说明 4.56 / 错误与退出 5.59 / 主按钮白字 4.70；暗色 正文 15.63 / 次要说明 7.19 / 错误与退出 6.75 / 主按钮 12.02——全部 ≥ AA 4.5。弹窗底色为亮 `rgba(255,255,255,.88)`、暗 `rgba(28,28,30,.92)`，避免焦玻璃面板被背景大色块冲淡。
- **已知边界**：`cookie-session` 是无状态签名 Cookie，「退出登录」只清除当前浏览器 Cookie；若担心 Cookie 被窃取，改密会让全部旧会话立即失效。站点静态 HTML 的 `<title>` / OG meta 仍是构建时从种子 `content.js` 注入的，管理员改站名后只用前端 JS 更新浏览器标题，爬虫视角的 meta 不随后台保存变化（需要的话改完种子后重新构建）。

## 2027-01-01 上线前双轮验收与安全加固（v23，尚未发布）

第 1 轮做基线审查 + 渗透式探针 + UI/axe 检查；修掉真问题后，第 2 轮在「干净上传目录 + `npm ci --omit=dev`（无 devDependencies）+ `NODE_ENV=production npm start` 跑 `$PORT`」环境里全量回归，并做强杀进程重启持久化测试。两轮全部通过，线上未动。

### 第 1 轮抓出并修掉的 9 个真问题

1. **静态黑名单被编码反斜杠绕过（严重）**：实测 `GET /_build%5cbuild.js`、`/_backup%5cv22-before-auth%5ccontent.js`、`/node_modules%5cexpress/package.json`、`/data%5c..%5cpackage.json` 在 Windows 下返回 **200**（`express.static` 把 `\` 当分隔符，黑名单按 `/` 匹配漏判）。修复：改为**静态白名单**放行，现在 35 种编码反斜杠 / 穿越 / 双斜杠 / 大小写变体全部 **404**。
2. **未登录请求耗尽管理员改密限流（中）**：向 `/api/auth/password` 连发未登录请求，第 8 次即 **429**，站主本人反而被锁 10 分钟。修复：`requireAdmin` 移到 `passwordLimiter` 之前；实测刷 15 次未登录全部 401，随后站主改密 200 成功。
3. **后台保存丢失第 3 条及以后的外链（中）**：旧编辑器只写死 2 个外链输入框。修复：改为动态外链列表（默认 2 行、「+ 添加外链」最多 6 行、清空名称或网址即不保留该行）；实测添加 3、4 条外链保存后，页面渲染出 **4** 个 `.link-pill`。
4. **未知 `/api/*` 返回纯文本 404（低）**：静态白名单中间件提前拦截了 `/api/nope`。修复：`/api` 前缀跳过静态层直接返回 JSON `{ error, code: 'NOT_FOUND' }`。
5. **编辑器保存失败只靠 4 秒消失的 toast（低）**：修 `#editStatus` 闲置问题——失败内联红字持久显示（`role="status"` aria-live），并去掉同一错误的重复 toast；加 20s 请求超时与断网中文提示；保存按钮改为包在 `.ed-actions` 容器里，移动端换行时「取消」「保存并发布」仍成组靠右。
6. **编辑器/登录弹窗面板太透（视觉）**：编辑器 `.editor` 原 40% 白玻璃在亮蓝背景上发花；`#editor` 提到亮 92% / 暗 94%，`.auth` 维持亮 88% / 暗 92%，对比度全部 ≥ AA 4.5。
7. **关闭编辑器后键盘焦点落在已关闭弹窗里的按钮（低）**：新增 `restoreFocusIfLost()`——弹窗全部关闭后若焦点在 body 或已关闭 dialog 内，还给右上角 `#roleBtn`（Esc 实测焦点 `id=roleBtn`）。
8. **弹窗内触屏按钮不足 44px（低）**：实测触控模式下 `#addLinkBtn` 高 30px、`#closeBtn` 高 32px。修复 `@media (pointer: coarse)` 下弹窗按钮 `min-height: 44px`，复测全部 **44px**。
9. **构建依赖写死本机 Temp 路径（发布可复现性）**：`build.js` 改为优先本地 `node_modules`，并把 `oxlint` / `@swc/core` / `lightningcss` 加入 `devDependencies`（`package-lock.json` 同步锁定）。另外**新增并正式开启 CSP**（先用 Report-Only 跑完全流程 0 违规才启用），为后台登录再加一层 XSS 防线。

> 关于 axe 的一条实测澄清：页面刚加载、尚未滚动时，axe 会报 `#about` 内 4 个元素的 `color-contrast`——原因是 v21 原有的 GSAP scrub 把屏外 `#about` 的 `opacity` 设为 `0.25`。实测只要 `#about` 有 5% 进入视口（bottom 方向露出一角），其 `opacity` 已达 **0.9999**，用户不可见这一起始帧；`#about` 滚入视口后单独跑 axe 为 **0 违规**，`prefers-reduced-motion` 下整页也是 **0 违规**。

### 两轮验证结果汇总

| 项目 | 第 1 轮（修复后） | 第 2 轮（干净生产环境 / 最终构建复跑） |
|---|---|---|
| 依赖安全 `npm audit` | prod 0 漏洞 | 全部（prod 89 + dev 48 等共 149）**0 漏洞** |
| 接口与安全测试 `npm test`（13 组） | **13/13 通过** | 连跑 3 次均 **13/13 通过**（每次独立临时库） |
| 基线 UI E2E（无头 Edge CDP，桌面 1440×960 + 移动 390×844） | **36/36 通过**，0 异常 / 0 `console.error` | 干净生产环境 **36/36**，最终构建再复跑 **36/36** |
| 扩展 UI/安全/无障碍 E2E（CSP、axe、键盘、离线、会话过期、多外链、双设备） | **26/26 通过** | 干净生产环境 **26/26**，最终构建再复跑 **26/26** |
| axe-core 4.10.2 | 访客亮/暗、登录、管理员、重置密码面板均 **0 违规**（`#about` 按上述实测单独确认） | 同左，**0 违规** |
| 干净环境 `npm ci` | `--omit=dev` 89 包启动 OK；`npm ci` 98 包 `npm run build` 成功 | `--omit=dev` 89 包 `npm start` 跑 `$PORT` 全量 E2E 通过 |
| 干净构建产物可复现性 | 干净副本构建的 `app.js` / `effects.js` / `style.css` 与工作区 SHA-256 **逐一相同** | — |
| 强杀进程重启持久化（默认 `data/site.db` 路径） | — | 两次硬重启：`R2Pass#2027` / `Round2#2028` 均能登录（200）、旧密码 401、新内容与新增外链保留 |
| 离线双击 `index.html` | 访客态、登录隐藏、作品正常、0 异常 | 同左，0 异常 |

**实测性能（本机回环，进程内服务）**：`GET /` 平均 0.82 ms（p95 1.46 ms，约 1214 req/s）；`GET /content.js` 平均 0.57 ms（p95 0.68 ms，约 1759 req/s）；`GET /api/auth/session` 平均 0.64 ms；Argon2id 登录校验平均 8.46 ms（p95 10.46 ms）。错密码平均耗时 6.5 ms vs 错账号 6.6 ms（dummy hash 拉平时序，账号枚举信号极弱）。

### 线上发布与真实网关验证（2027-01-01，已发布）

发布方式：`workbuddy_sites_deploy` 以 `language=node`、`PORT=3000`、`startCmd="SITE_PUBLIC_HOST=my-personal-site-91364.app.workbuddy.host npm start"` 发布到原链接，**HTTP 服务稳定运行**。

- **线上抓出并修掉的代理兼容问题**：WorkBuddy 反代把 `Host` 改写成 `127.0.0.1`、`X-Forwarded-Proto: https`，且**不传 `X-Forwarded-Host`**，导致浏览器发来的 `Origin: https://my-personal-site-91364.app.workbuddy.host` 被同源校验拦成 `CSRF_BLOCKED`。修复：`server/app.mjs` 支持 `SITE_PUBLIC_HOST` / `SITE_PUBLIC_ORIGINS` 显式声明对外域名（并保留未配置时的回环兜底）；`tests/security.test.mjs` 新增模拟该网关头的回归用例。
- **以后重新发布必须带上** `startCmd="SITE_PUBLIC_HOST=my-personal-site-91364.app.workbuddy.host npm start"`（否则会退化到回环兜底，虽然仍能用但同源白名单不再精确锁定域名）。
- **线上实测结论**：接口 + 安全 20/20（分享链接/CSP/`__wb_rsc`/静态白名单 11 路径全拦/访客态/错密码 401/`admin/123456` 登录 200/Cookie `HttpOnly+SameSite=Lax+Secure`/幂等保存 200/错当前密码 401/改密→旧 Cookie 失效→改回 123456）、真实无头 Edge UI **14/14**（访客、登录、编辑器回填与保存、重置密码前端校验、退出清 Cookie、深色主题、390 移动端、CSP 0 违规、0 异常、0 `console.error`、analytics/GSAP/Lenis 全加载）。
- **数据持久化已在线上验证**：多次重新发布之间 `data/site.db` 中保存的内容与密码均保留（复用同一沙箱）。
- 线上已完成一次改密闭环并改回 `admin / 123456`，因此「仍在使用初始密码」的提示标记已清除；**请尽快改成自己的密码**。

**仍需注意的 2 点**：
1. `cookie-session` 是无状态签名 Cookie：「退出登录」清当前浏览器 Cookie；若 Cookie 已外泄，**改密**（而非退出）才会立即吊销全部会话。
2. 页面静态 `<title>` / OG meta 仍是构建时写入的（运行时浏览器标题由 JS 更新）；爬虫 OG 要跟随最新站名时，需更新 `content.js` 后跑 `npm run build` 并重新发布。

## 2027-01-01 界面微调与最终双轮验收（图标登录 · HIG 面板 · 滚轮修复）

按站主反馈做的三项体验调整：

1. **「登录」按钮与访客/管理员图标对应**：右上角不再写「站主登录」，访客胶囊为细线条圆头人像图标 +「登录」；登录后切换为盾牌对勾图标 +「管理员」。登录弹窗标题改为「登录」，副标题明确写出 **「管理员登录入口，访客无需登录，直接浏览即可。」**；示例提示条同步改为「管理员登录后可编辑并发布」。
2. **管理员面板按苹果 HIG 重排**（用 `apple-ui-design` 规范）：原「下面窄了」的根因是底部内边距仅 4px（贴底）加上打开时自动给首行画了 2px 蓝色外框（把第一行衬宽）。改为 HIG 内嵌分组列表（单张圆角容器 + 1px 分隔线 + 32px 图标块 + 细 chevron 箭头，行高 56px），桌面左右与底部留白实测均 **25px**、移动端左右 **21px**、底部 **25px**；删除重复说明行；打开时焦点落在标题（不显示首行蓝外框，键盘 Tab 才出内描边焦点框）；默认密码提醒改为 HIG 语义橙底。
3. **弹窗内滚轮恢复滚动**：根因是 Lenis 在 `stop()` 后依然对滚轮事件 `preventDefault`（弹窗 `scrollHeight` 3729 但 `scrollTop` 恒为 0）。修复用 Lenis 原生豁免属性 `data-lenis-prevent`（加到 `editor`、`workModal`、`roleDialog`）+ `overscroll-behavior: contain` 防串滚 + 去掉弹窗容器自身的 `:focus-visible` 蓝框。

### 最终两轮验收实测（上线前，全部通过）

| 检查项 | 第 1 轮（本机全新 DB） | 第 2 轮（干净上传副本，仅 `npm ci --omit=dev` 89 生产包、无 devDependencies、全新 DB） |
|---|---|---|
| 构建（oxlint + SWC + LightningCSS） | 0 警告 0 错误 | 产物与第 1 轮一致 |
| `npm test`（接口 + 安全 13 组） | **13/13 通过** | **13/13 通过** |
| `npm audit` | 生产依赖 **0 漏洞** | — |
| 统一全流程 E2E（无头 Edge CDP：图标按钮、提示语、登录/错密码、HIG 面板间距与 axe、**真实鼠标滚轮**上下滚 + 背景锁定 + 关闭后恢复、保存与外链校验、改密恢复闭环/线上只读校验、退出清 Cookie、深色 axe、390 移动端、CSP 违规计数、0 异常/0 console.error） | **26/26 通过** | **26/26 通过** |
| 强杀进程重启持久化 | — | 重启后 `admin/123456` 登录 **200**，测试新增外链仍在库（读取到 `终验外链`） |
| 离线双击 `index.html` | 访客态、登录隐藏、0 异常 | 访客态、登录隐藏、0 异常 |

> 演示/验收截图：`docs/admin-panel-v2-{light,dark,mobile}.png`、`docs/auth-login-{light,dark}.png`、`docs/auth-button-{guest,admin}.png`。





- **主内容不等外部 CDN**：`content.js` → `app.js` 在 HTML 尾部同步执行，GSAP / ScrollTrigger / Lenis 保持 `defer` 且排在 `app.js` 之后、`effects.js` 仍在 `defer` 末尾。CDN 慢时作品卡、指标、标签先渲染；CDN 就绪后再开启钉屏展廊与滚动叙事。
- **回访深色主题不闪屏**：`<head>` 内联脚本在 CSS 与首绘前恢复 `localStorage` 里显式选过的 `site-theme`（无记录时仍默认亮色，保持原设计）。
- **弹窗彻底锁背景滚动**：打开作品/编辑弹窗时对 `<html>` 加 `.dlg-locked`（`overflow:hidden`）并 `lenis.stop()`；关闭时移除锁、`lenis.start()` 并同步回锁定时的 `scrollY`。
- **无 GSAP 时展廊可横滑**：`.h-wrap` 默认 `overflow: auto visible` + `scroll-snap`，仅 `html.h-pin-on` 时 `overflow: visible`；提示文案按实际模式在「左右滑动」与「向下滚动横向浏览」间切换并带项目数。
- **无障碍与细节**：装饰圆盘去掉 `tabindex` / `role`（不再出现 `aria-hidden` 内可聚焦项，也不再占 Tab 位）；卡片 `A+` 文字改 `#0066d6`（对比度 4.31 → 4.98）；示例提示条补 `role=region` 并把正文加深到 `#0056B3`（对比度 5.68）且移动端并排不折行错位；触屏设备按钮/链接 `min-height: 44px`（桌面不变）；作品图加 `loading=lazy`/`decoding=async` 与加载失败回退；外链仅放行 `http(s):`、`mailto:` 与相对路径。
- **构建时静态 meta**：`_build/build.js` 从 `content.js` 注入 `<title>`、`meta[name=description]`、`og:title`、`og:description`（爬虫不跑 JS 也能拿到正确描述）；可选在 `content.js` 里加 `"ogImage": "images/og.png"` 注入 `og:image`（注意：v22 起编辑器改为后台保存，服务端会自动保留已有 `ogImage` 字段，无需手动处理）。

### 本地实测记录（无头 Edge 159 + CDP，对构建产物开本地 HTTP 服务实测）
- 构建：oxlint **0 警告 0 错误**；页面 **0 JS 异常**、`window.__fxErrors` 为空。
- 慢 CDN（jsdelivr 人为延迟 4s、禁缓存）：第 **0.91s / 2.0s** 作品卡/指标/标签已 **3/3/3**（改前为 0/0），CDN 到齐后 `pinOn` 正常开启。
- 深色记忆（localStorage=dark + jsdelivr 延迟 3s、禁缓存）：**76ms 首绘即为纯黑底 `rgb(0,0,0)`**（改前同条件 780ms 先绘亮色、4130ms 才转暗）。
- 弹窗锁滚：开弹窗滚两轮 `scrollY` **886 → 886**（改前 886 → 2284），品牌横坐标 **220 → 220** 无横移；关闭后位置保持、滚轮恢复滚动、焦点归还卡片。
- CDN 全断桌面端：展廊 `overflow-x:auto`，滚到末端第 3 张卡完整可见（`left 620 / right 1160` @1600 宽）。
- axe-core 4.10.2：`aria-hidden-focus` 违规 **0**；`prefers-reduced-motion` 模式下总违规 **0**（默认模式仅剩 `#about` 未入视口时 scrub 起始 `opacity:0.25` 的瞬时值）。
- 移动端 390×844 触屏：无横向溢出（390=390），全部可见按钮/链接布局高度 ≥44px、宽度 ≥24px，圆盘不在 Tab 序列。

> 本轮未改：`content.js` 示例文案（留给站主填写）、analytics 脚本（发布规范要求保留）、WebGL 画质参数、亮色优先默认主题。改动文件均已备份在 `_backup/v21-before-final-fixes/`。

## License

MIT
