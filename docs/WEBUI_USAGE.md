# WebUI 使用指南 (v0.2 MVP)

本指南面向第一次启动 WebUI 的用户。WebUI 是 v0.2 File-Based MVP：上传 `.json` / `.csv` / `.xlsx` 文件 → 调用 v0.1 核心引擎 → 展示与下载报告。

核心计算规则零改动；WebUI 只是 v0.1 引擎的浏览器壳。

## 1. 启动开发服务器

```bash
npm install
npm run dev:web
```

终端会打印本地 URL（默认 `http://localhost:5173/`），浏览器自动打开或手动访问即可。

> 端口冲突时可通过 `vite.config.ts` 的 `server.port` 修改；或在命令行加 `--port`。

## 2. 上传文件

页面顶部是上传区（AntD `Upload.Dragger`）：

- 点击或拖拽文件到虚线框。
- 支持 `.json` / `.csv` / `.xlsx`（部分浏览器也接受 `.xls`，但官方模板是 `.xlsx`）。
- 一次只能传一个文件；再上传会覆盖当前结果。
- 文件在浏览器本地解析，不会上传服务器。

成功时右上角弹出绿色 `已加载：<文件名>`；有错时弹出黄色 `已加载但有 N 处错误`。

页面底部有一个 **"加载内置示例"** 按钮，会合成一个最小 new-supply 输入并直接运行，便于冒烟测试。

## 3. 测试四个示例文件

仓库的 `examples/` 目录有 10+ 个示例，但 WebUI MVP 最适合测试的 4 个分别是：

| 示例 | 格式 | 说明 |
|------|------|------|
| `examples/new-supply.sample.json` | JSON | 标准新供应土地测算（多个分项 + 完整系数链） |
| `examples/new-supply.template.csv` | CSV | 同上的 CSV 三段式模板（`[PARCEL]` / `[PRICES]` / `[ITEMS]`） |
| `examples/new-supply.template.xlsx` | xlsx | 同上的 xlsx 三工作表模板（`PARCEL` / `PRICES` / `ITEMS`） |
| `examples/change-premium.sample.json` | JSON | 变更补缴，验证 before/after 双分项 + 应补缴地价 |

测试步骤：

1. 在系统文件管理器打开 `examples/` 文件夹。
2. 拖一个文件到 WebUI 虚线框。
3. 看到结果卡片后，点击右上角 **下载 Markdown 报告**，与 `examples/new-supply.sample.out.md` 等价（CLI 输出）做对比。
4. 上传 `change-premium.sample.json`，结果卡显示 **应补缴地价** 一栏。

CSV / xlsx 路径目前只覆盖 new-supply；其它类型的 CSV / xlsx 输入会落到 "校验失败" 标签页。

## 4. 阅读结果标签页

每个上传成功的文件，WebUI 自上而下展示 6 个区域：

1. **结果摘要卡片**：蓝色 chip 显示计算类型（如「新供应土地」「变更补缴」），右上角是下载按钮组（按类型自动出现 Markdown / CSV / xlsx）。下方 6 个灰色小卡：
   - 宗地总地价（元）
   - 应补缴地价（元）— 仅变更补缴 / 竣工超面积 / 产业用地提高容积
   - 应付费用（元）— 仅临时用地 / 短期租赁
   - 年租金（元）— 仅重点产业项目租赁年租金
   - 计价建筑面积（㎡）
   - 综合楼面地价（元/㎡）
2. **校验消息**（如非空）：4 个 Tab — 全部 / 错误 / 警告 / 提示；表格列出级别 / 字段 / 消息 / 建议。
3. **市场价格来源说明**（如非空）：市场价元数据（官方来源 / 发布年份 / 评估日期 / 生效日期 / 标准宗地号 / 区段编号 / 官方查询 URL / 来源备注）。这是**记录性**信息，引擎不参与测算。
4. **分项测算结果**：表格列出每个分项 ID、建筑类型、建筑面积、计价面积、适用价格类型、市场价格、综合系数、分项地价、楼面地价。
5. **系数链**：每个分项的核心系数（综合系数、分项地价）汇总；详细 14 项系数见 Markdown 报告。
6. **Markdown 报告预览**：底部只读代码块 + 复制按钮。等同于 CLI demo 的 stdout。

## 5. 下载报告

结果摘要卡片的右上角按当前计算类型显示可下载的格式：

- **Markdown (.md)** — 全部计算类型都有；用任意文本编辑器或 VSCode 预览。
- **CSV (.csv)** — 出现条件：
  - new-supply / temporary-use / short-term-lease / lease-rent → "下载 CSV（分项结果）"
  - change-premium / excess-gfa / capacity-increase → "下载 CSV（变更补缴）"
  - batch → "下载 CSV（批量汇总）"
- **xlsx (.xlsx)** — 仅 new-supply；三表 `Items` / `FactorChains` / `PriceSource`（+ `Summary`）。

下载由浏览器 `URL.createObjectURL` 触发；不会上传到任何服务器。

## 6. 已知限制（WebUI MVP）

- 仅文件驱动；**无手动表单编辑**（不能用 UI 改字段）。
- 体积优化未做：当前单一 chunk ~2 MB / gzip ~600 KB（AntD + React + exceljs）。
- 部分计算类型的 CSV / xlsx 输入 / 输出未覆盖：详见主 `README.md` 与 `MODULE_MATRIX.md`。
- 不实现地图、登录、数据库、留用土地、城市更新、历史遗留模块。
- 不抓取 / 不调用深圳官方标准地价查询网站。

## 7. 故障排除

| 现象 | 排查 |
|------|------|
| 启动后浏览器空白 | 检查终端是否打印本地 URL；尝试 `npm run build:web` 是否成功 |
| 上传后 "无法解析" | 确认文件扩展名为 `.json` / `.csv` / `.xlsx`；CSV / xlsx 仅支持 new-supply 模板 |
| 上传后校验失败 | 切到「校验消息 → 错误」Tab，按字段路径修正输入 JSON |
| 下载按钮不出现 | 当前结果类型的导出函数不在支持范围；可下载 Markdown 兜底 |
| 端口被占 | `vite.config.ts` 改 `server.port` 或命令行加 `--port <num>` |

## 8. 生产构建

```bash
npm run build:web      # 输出 dist-web/
```

将 `dist-web/` 部署到任意静态网站（GitHub Pages / Nginx / CDN）。所有计算都在浏览器本地执行，无后端依赖。
