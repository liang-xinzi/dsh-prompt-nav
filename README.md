# dsh-prompt-nav

对话提示词导航 —— DeepSeek Harness (DSH) Web GUI 插件。

一个可折叠、可拖动的悬浮面板，按顺序列出**当前会话里你输入过的全部提示词**；
点击任意条目，聊天区平滑滚动定位到对应消息并闪烁高亮。

> 零 npm 依赖 · 无构建链 · `lib/` 即源码 · 纯 DOM 实现（不依赖 React）

## 效果图

![提示词导航面板：悬浮在会话左侧，列出当前会话的 3 条提示词，每条带时间 · 用时 · tokens · 模型](assets/screenshot-1.jpg)

## 安装

**插件市场**：DSH Web → 设置 → 插件 → 发现，搜索 `dsh-prompt-nav`，点「安装」。

**命令行**（任选其一）：

```bash
# 从 GitHub 源码安装（需要本机能访问 github.com）
dsh plugin --profile web add github:liang-xinzi/dsh-prompt-nav

# 从 Release 预构建包安装（市场卡片走的就是这个）
dsh plugin --profile web add https://github.com/liang-xinzi/dsh-prompt-nav/releases/download/v0.2.0/dsh-prompt-nav.tgz
```

装完**重启 `dsh web`**（或刷新页面）即可在会话右下角看到悬浮球。

需要 DSH `0.3.0-rc.2` 及以上。

> 还没有发布到 npm，`dsh plugin add dsh-prompt-nav` 这条短命令暂时不可用；
> 市场卡片和上面的命令都能装。

## 功能

### 导航
- 提示词列表：编号 + 双行摘要（悬停显示全文），含用户插话（steering，带 ⚡ 标记）
- 点击定位：平滑滚动 + 描边闪烁 1.8s；滚动跟随（阅读位置自动高亮，带 1.2s 跳转锁定防错位）
- 顶部筛选框：按关键词过滤，计数 `x/y 条`
### 元数据
- 每条提示词下方一行：`时间 · 用时 · 首 token · 速度 tok/s · tokens · 模型 · 状态`
- 数据双源：turn-tail 渲染文本解析（与 App 显示天然一致）+ host 事件流按归一化文本键补充（模型/tokens，带图消息也不漏）

### Fork 派生
- 悬停条目 → `Fork` 按钮：以这条提示词为界（含之前全部对话）**创建新会话**并自动切换
- 基于 harness 客户端 `sessions.fork()` 原生能力；位置缺失时自动即时补拉，准实时

### 加载历史
- `⋯` 功能菜单 → **加载更早消息**：向历史方向多装一批
- `⋯` 功能菜单 → **加载全部消息**：自动循环加载直到全会话历史进入列表（带进度、可中止）
- 加载进 DOM 后面板自动追加，Excel 导出即全量数据

### 导出
- `⋯` 功能菜单 → **下载 Excel**：真正的 .xls 表格（SpreadsheetML，零依赖）
- 列：序号 / 发送时间 / 状态 / 用时 / 首 token / 速度 / 模型 / tokens / 提示词内容

### 面板
- 悬浮球（圆形、主题色、可拖动），面板永远锚定在球正下方
- 宽度：右缘竖杠手柄横向拖动（160px 起，持久化）
- 高度：底部横杠手柄纵向拖动（双击恢复自动），列表内部滚动
- 窄面板（<210px）自动隐藏元数据行；头部按钮防挤压
- 淡七彩色底（每 7 条一轮，深浅主题适配）；配色取自主题变量

## 原理

- 纯 DOM 实现（无 React / 无构建链 / 零 npm 依赖），`lib/` 即源码：
  - `lib/index.js` host 侧：webServer 注册 `/dshcpn/api/stats`（会话事件流 → 提示词元数据）
  - `lib/client.js` 全部面板逻辑，`window.__ModuleLoader__.load({ id, factory })` 契约
- 挂载：启动时直接挂 `document.body`（不依赖 slot 渲染时机），幂等清扫旧实例防热重载叠加
- 数据源：会话消息流 DOM（`[data-chat-flow]` 内 `data-chat-flow-kind` 节点，
  turn-tail 行文本即 App 渲染的元数据，天然与界面一致）；
  host API 按 `sid`（sessions 服务当前会话）+ 归一化文本指纹双保险锁定会话
- Fork / 会话切换基于 harness 客户端 `sessions` 服务（`sessions.fork` / `sessions.open`）

## 本地开发

```bash
# 已通过 dev_install_package 持久装配（profile dependencies + bundles + junction），
# 重启后自动生效。改动 lib/ 后热重载：
dev_reload_package { "packageName": "dsh-prompt-nav" }

# 卸载
dev_uninject_plugin { "match": "dsh-prompt-nav" }
```

## License

Apache-2.0
