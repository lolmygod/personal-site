# 个人主页 · Personal Site

双主题（黑金 / 白蓝）个人作品集主页：**WebGL 流动光丝背景 + Apple 毛玻璃材质 + 可拨动金属铭牌 + 横向作品钉屏展廊**。零前端框架、零运行时框架依赖（仅通过 CDN 引入 GSAP 与 Lenis 动效库，断网时文字与布局仍完整可读）。

**在线预览**：https://my-personal-site-91364.app.workbuddy.host/?sharecode=ODFCXCOQDR

| 暗色 · 黑金狂野（暖金透入毛玻璃） | 亮色 · 白蓝沉稳（冰蓝透入毛玻璃） |
|---|---|
| ![暗色预览](docs/preview-dark.png) | ![亮色预览](docs/preview-light.png) |

## 特点

- **双主题反差**：暗色纯黑底 + 亮金流丝与亮金按钮；亮色暖白底 + 冰蓝丝绸与苹果蓝 `#0071E3` 按钮。
- **Apple 设计规范**：
  - 材质：毛玻璃面板与胶囊按钮（`backdrop-filter: blur(28px)`），按下即时 `scale(.97)` 反馈；
  - 手势：首屏铭牌支持直接拨动（1:1 跟手 + 惯性投射 + 临界阻尼弹簧停靠，可随时再抓打断）；
  - 过渡：展廊光带以临界阻尼弹簧和横向展开平滑流入，不突跳；
  - 可访问性：支持 `prefers-reduced-motion` 与 `prefers-contrast: more`；`?solid=1` 可手动切换实底模式。
- **横向作品钉屏展廊**：桌面端下滚时作品区钉住并横向推进，点击进入详情弹窗（`←` `→` 切换）；手机端自动退化为原生横滑卡片流。
- **点火火箭「回到顶部」**：毛玻璃胶囊按钮 + 圆头小火箭，点击火箭点火升空并平滑回到页首。

## 快速开始

无需安装任何软件：**双击 `index.html`** 即可在现代浏览器中打开。

### 修改内容

所有文字、作品、邮箱和链接都集中在 **`content.js`**（未压缩）中：

- 方式一：直接用记事本或任意编辑器打开 `content.js` 修改引号内的文字；
- 方式二：打开网页右上角「**编辑内容**」，在表单里填写后点击「下载配置」，用下载的 `content.js` 覆盖原文件。

### 一键备份与还原（Windows 本地可选）

双击 `backup.bat` 把当前全部文件备份到 `_backup\日期时间\`；双击 `restore.bat` 回到最近一次完整备份（还原前会自动另存当前版本）。备份脚本不参与网页运行。

## 开发与构建（可选）

只有想改动画、样式或结构时才需要构建。干净可读的源码在 `_build/src/`，根目录的 `app.js`、`effects.js`、`style.css` 是构建产物。

- 构建链全部使用 **Rust 原生工具**：**oxlint**（静态查错：`no-undef` / `no-redeclare` / `no-const-assign`）、**SWC**（压缩 JS）、**LightningCSS**（压缩 CSS）。
- 构建命令：

  ```bash
  node _build/build.js
  ```

  脚本会自动运行 oxlint（报错即中止）、压缩 JS/CSS 并刷新资源版本号 `?v=` 防缓存。`content.js` 永不压缩。依赖工具可通过 `npm i -D oxlint @swc/core lightningcss` 安装（`_build/build.js` 顶部路径变量可按安装位置调整）。

## 目录结构

```text
├─ index.html          页面结构与语义 HTML
├─ style.css           构建后的压缩样式
├─ app.js              内容渲染与「编辑内容」表单逻辑
├─ effects.js          WebGL 光丝背景、GSAP 滚动叙事、铭牌手势、火箭按钮等动效
├─ content.js          ★ 全部文案与配置（改这里）
├─ backup.bat          一键备份
├─ restore.bat         一键还原
└─ _build/
   ├─ build.js         Rust 工具链构建脚本
   └─ src/             未压缩可读源码（HTML / CSS / app.js / effects.js）
```

## 2026-12-31 稳定性与无障碍优化（v21）

- **主内容不等外部 CDN**：`content.js` → `app.js` 在 HTML 尾部同步执行，GSAP / ScrollTrigger / Lenis 保持 `defer` 且排在 `app.js` 之后、`effects.js` 仍在 `defer` 末尾。CDN 慢时作品卡、指标、标签先渲染；CDN 就绪后再开启钉屏展廊与滚动叙事。
- **回访深色主题不闪屏**：`<head>` 内联脚本在 CSS 与首绘前恢复 `localStorage` 里显式选过的 `site-theme`（无记录时仍默认亮色，保持原设计）。
- **弹窗彻底锁背景滚动**：打开作品/编辑弹窗时对 `<html>` 加 `.dlg-locked`（`overflow:hidden`）并 `lenis.stop()`；关闭时移除锁、`lenis.start()` 并同步回锁定时的 `scrollY`。
- **无 GSAP 时展廊可横滑**：`.h-wrap` 默认 `overflow: auto visible` + `scroll-snap`，仅 `html.h-pin-on` 时 `overflow: visible`；提示文案按实际模式在「左右滑动」与「向下滚动横向浏览」间切换并带项目数。
- **无障碍与细节**：装饰圆盘去掉 `tabindex` / `role`（不再出现 `aria-hidden` 内可聚焦项，也不再占 Tab 位）；卡片 `A+` 文字改 `#0066d6`（对比度 4.31 → 4.98）；示例提示条补 `role=region` 并把正文加深到 `#0056B3`（对比度 5.68）且移动端并排不折行错位；触屏设备按钮/链接 `min-height: 44px`（桌面不变）；作品图加 `loading=lazy`/`decoding=async` 与加载失败回退；外链仅放行 `http(s):`、`mailto:` 与相对路径。
- **构建时静态 meta**：`_build/build.js` 从 `content.js` 注入 `<title>`、`meta[name=description]`、`og:title`、`og:description`（爬虫不跑 JS 也能拿到正确描述）；可选在 `content.js` 里加 `"ogImage": "images/og.png"` 注入 `og:image`（注意：「编辑内容」下载的 `content.js` 不含 `ogImage` 字段，配了的话下载后手动保留这一行）。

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
