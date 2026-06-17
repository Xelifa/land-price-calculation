# PROJECT_INDEX.md

## 1. 作用

本文件是低 token 工作流的文件索引。

Claude Code 每轮只应先读：

1. `CLAUDE.md`
2. `PROJECT_INDEX.md`
3. `CURRENT_STATE.md`
4. `ACTIVE_TASK.md`

再根据本文件选择必要的业务文件。

## 2. 文件目录说明

| 路径 | 作用 | 默认是否读取 |
|---|---|---|
| `docs/` | 产品、字段、页面、路线说明 | 否 |
| `rules/` | 规则文本和系数表 | 按需 |
| `logic/` | 计算逻辑和伪代码 | 按需 |
| `tests/` | 测试用例 | 按需 |
| `archive/` | 完整资料备查 | 禁止默认读取 |

## 3. 任务类型与文件读取映射

### 3.1 初始化项目骨架

读取：

1. `docs/PROJECT_REQUIREMENTS.md`
2. `docs/DATA_SCHEMA.md`
3. `docs/UI_FLOW.md`
4. `docs/DEV_ROADMAP.md`

不要读取：

- `rules/RULES_RESERVED_SPECIAL.md`
- `archive/`

### 3.2 实现普通新供应土地测算

读取：

1. `rules/RULES_CORE.md`
2. `rules/FACTOR_TABLES_MVP.md`
3. `logic/CALCULATION_MVP.md`
4. `tests/TEST_CASES_MVP.md`

不要读取：

- `rules/RULES_INDUSTRIAL.md`
- `rules/RULES_RESERVED_SPECIAL.md`
- `logic/CALCULATION_INDUSTRIAL.md`

### 3.3 实现建筑类型、产权、年期、楼层、地下空间系数

读取：

1. `rules/FACTOR_TABLES_MVP.md`
2. `logic/CALCULATION_MVP.md`
3. `tests/TEST_CASES_MVP.md`

### 3.4 实现变更与补缴测算

读取：

1. `rules/RULES_CORE.md`
2. `rules/RULES_CHANGE_PREMIUM.md`
3. `logic/CALCULATION_MVP.md`
4. `logic/CALCULATION_CHANGE_PREMIUM.md`
5. `tests/TEST_CASES_CHANGE.md`

### 3.5 实现产业相关模块

读取：

1. `rules/RULES_CORE.md`
2. `rules/FACTOR_TABLES_MVP.md`
3. `rules/RULES_INDUSTRIAL.md`
4. `logic/CALCULATION_MVP.md`
5. `logic/CALCULATION_INDUSTRIAL.md`

### 3.6 修复 UI 或页面交互

读取：

1. `docs/UI_FLOW.md`
2. `docs/DATA_SCHEMA.md`

如果涉及计算结果展示，再读取：

3. `logic/CALCULATION_MVP.md`

### 3.7 修复字段类型或数据结构

读取：

1. `docs/DATA_SCHEMA.md`
2. 相关 `logic/` 文件

### 3.8 写测试或修复测试

读取：

1. 相关 `tests/` 文件
2. 相关 `logic/` 文件
3. 相关 `rules/` 文件

### 3.9 城市更新、留用土地、历史遗留

读取：

1. `rules/RULES_RESERVED_SPECIAL.md`

注意：

- 该模块默认只做“提示、预留字段、预留接口”。
- 不得在未明确任务时完整实现。
- 不得把普通项目算法伪装成城市更新完整算法。

### 3.10 需要核对完整规则原文

只有出现以下情况，才读取：

1. 用户要求核对完整规则。
2. 规则文件互相冲突。
3. 需要补充未拆分的细节。
4. 测试结果与规则不一致。

可读取：

1. `archive/FULL_RULES_KNOWLEDGE_BASE.md`
2. `archive/FULL_CALCULATION_LOGIC.md`

## 4. 常用任务提示词模板

### 普通新供应土地计算

```text
本轮任务：实现普通新供应土地分项计算函数。
请只读取 CLAUDE.md、PROJECT_INDEX.md、CURRENT_STATE.md、ACTIVE_TASK.md，以及：
- rules/RULES_CORE.md
- rules/FACTOR_TABLES_MVP.md
- logic/CALCULATION_MVP.md
- tests/TEST_CASES_MVP.md
不要读取城市更新、留用土地、产业模块文件。
完成后更新 CURRENT_STATE.md。
```

### 变更补缴

```text
本轮任务：实现变更补缴计算。
请只读取 CLAUDE.md、PROJECT_INDEX.md、CURRENT_STATE.md、ACTIVE_TASK.md，以及：
- rules/RULES_CHANGE_PREMIUM.md
- logic/CALCULATION_CHANGE_PREMIUM.md
- logic/CALCULATION_MVP.md
- tests/TEST_CASES_CHANGE.md
完成后更新 CURRENT_STATE.md。
```

### UI 页面

```text
本轮任务：实现建筑面积分项录入表格。
请只读取 CLAUDE.md、PROJECT_INDEX.md、CURRENT_STATE.md、ACTIVE_TASK.md，以及：
- docs/DATA_SCHEMA.md
- docs/UI_FLOW.md
不要读取规则库全文。
完成后更新 CURRENT_STATE.md。
```
