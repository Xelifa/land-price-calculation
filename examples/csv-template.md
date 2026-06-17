# CSV 输入模板说明（仅新供应土地）

本目录下的 `new-supply.template.csv` 是一份可直接在 Excel / WPS / 文本编辑器中编辑的
新供应土地测算输入模板。工具通过 `npm run demo:csv-new-supply` 或
`tsx src/demo/runner.ts <file.csv> --out <out.csv>` 读取并执行。

## 1. 文件结构

文件包含三个段落，按顺序排列，每段以一个 **节标题行** 开头：

```
[PARCEL]
key,value
...

[PRICES]
key,value
...

[ITEMS]
column,column,column,...
row,row,row,...
```

- `[PARCEL]`、`[PRICES]`、`[ITEMS]` 三个标题行必须按顺序出现，每个仅出现一次。
- `[PARCEL]` 与 `[PRICES]` 节是 `key,value` 两列格式。
- `[ITEMS]` 节首行是字段名表头（必须包含下表全部列名），其后每一行是一条建筑面积分项。
- 空行将被忽略；行首与行尾的空白将被去除。

## 2. [PARCEL] 字段

| key | 必填 | 说明 |
|---|---|---|
| `projectName` | 是 | 项目名称 |
| `parcelId` | 否 | 宗地编号 |
| `landArea` | 是 | 土地面积（平方米），> 0 |
| `supplyMethod` | 是 | 供应方式：`招拍挂 / 协议 / 租赁 / 作价出资 / 划拨转有偿 / 其他` |
| `calculationType` | 是 | 测算类型：`新供应土地 / 变更补缴 / 竣工超面积 / 产业用地提高容积 / 租赁用地年租金 / 临时用地使用费 / 留用土地 / 城市更新 / 特殊情形` |
| `calculationDate` | 是 | 测算时点，字符串（如 `2026-06-17`） |
| `mainLandUse` | 是 | 主用途：`住宅 / 商业 / 办公 / 工业 / 新型产业 / 酒店 / 公共管理与服务设施 / 公用设施` |
| `projectType` | 是 | 项目类型：`普通项目 / 产业项目 / 重点产业项目 / 总部项目 / 棚户区改造 / 留用土地 / 城市更新 / 历史遗留 / 其他` |
| `totalGfa` | 是 | 总建筑面积（平方米），> 0 |
| `governmentOwnedGfa` | 否 | 产权归政府建筑面积（平方米），≥ 0 |
| `remark` | 否 | 备注 |

## 3. [PRICES] 字段

市场价格由用户录入或外部数据导入。`key` 为适用地价类型，`value` 为元/㎡ 的正数。
未填写的适用地价类型若后续测算用到，将触发 error。

### 3.1 价格字段

| key | 说明 |
|---|---|
| `residential` | 住宅 |
| `commercial` | 商业 |
| `office` | 办公 |
| `industrial` | 工业 |
| `m0` | 新型产业 |
| `hotel` | 酒店 |
| `publicService` | 公共管理与服务设施 |
| `utility` | 公用设施 |

### 3.2 来源与日期字段（全部可选）

| key | 说明 |
|---|---|
| `priceSource` | 价格来源（自由文本；为向后兼容保留） |
| `priceDate` | 价格时点（自由文本；为向后兼容保留） |

### 3.3 官方标准地价来源元数据（全部可选）

用于记录用户查询官方标准地价时的来源信息。**项目本身不抓取 / 不调用官方查询网站**；这些字段仅作为记录用途，会原样透出到 Markdown / xlsx 报告的「市场价格来源说明」段落。

| key | 说明 |
|---|---|
| `marketPriceSource` | 来源标签（如「深圳市自然资源局」） |
| `marketPriceYear` | 发布年份，4 位字符串（如 `2026`） |
| `valuationDate` | 评估日期，ISO 8601（`YYYY-MM-DD`） |
| `effectiveDate` | 生效日期，ISO 8601（`YYYY-MM-DD`） |
| `standardParcelCode` | 标准宗地号 |
| `benchmarkZoneCode` | 区段编号 |
| `officialQueryUrl` | 官方查询 URL（纯字符串，不抓取） |
| `priceSourceRemark` | 备注（自由文本） |

任一字段缺失时报告的「市场价格来源说明」段落会跳过该字段；字段非字符串会被校验器报错。

## 4. [ITEMS] 字段

第一行是字段名表头；之后每行一条建筑面积分项。

| 列 | 必填 | 说明 |
|---|---|---|
| `id` | 是 | 分项 ID，非空字符串 |
| `buildingType` | 是 | 建筑类型（详见 `src/types/enums.ts` 的 `BuildingType`） |
| `gfa` | 是 | 建筑面积（平方米），> 0 |
| `landTermYears` | 是 | 剩余年期，> 0 |
| `propertyCondition` | 是 | 产权条件：`不得转让 / 限整体转让 / 允许分割转让` |
| `isGovernmentOwned` | 是 | 是否产权归政府：`true / false` |
| `isUnderground` | 是 | 是否地下：`true / false` |
| `undergroundType` | 条件 | 当 `isUnderground=true` 时必填：`交通设施或综合管廊 / 其他地下空间` |
| `commercialFloor` | 否 | 地上商业楼层：`首层商业 / 第二层商业 / 第三层商业 / 第四层及以上商业` |
| `isAffordableHousing` | 否 | 是否保障性住房：`true / false` |
| `affordableHousingType` | 条件 | 当 `isAffordableHousing=true` 时必填 |
| `isIndustryOriented` | 否 | 是否符合产业发展导向 |
| `industryProjectType` | 否 | 产业项目类型 |
| `remark` | 否 | 备注 |

未列出的列会被忽略；未填的可选列保持为空。

## 5. 输出

`tsx src/demo/runner.ts <file.csv> --out <out.csv>` 会输出两份文件（取决于参数）：

- `--out <path>`：CSV 导出文件，包含分项结果表 + 系数链表。
- 不带 `--out` 时：CSV 内容写到 stdout，stderr 输出 Markdown 摘要。