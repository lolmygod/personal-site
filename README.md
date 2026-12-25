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

## License

MIT
