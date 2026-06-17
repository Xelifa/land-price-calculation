# FULL_CALCULATION_LOGIC.md

本文件为计算逻辑备查版。

默认不要读取本文件。

## 计算模块

1. 普通新供应土地：见 `logic/CALCULATION_MVP.md`
2. 变更补缴：见 `logic/CALCULATION_CHANGE_PREMIUM.md`
3. 产业模块：见 `logic/CALCULATION_INDUSTRIAL.md`
4. 留用土地：后续单独建立 `logic/CALCULATION_RETAINED_LAND.md`
5. 城市更新：后续单独建立 `logic/CALCULATION_URBAN_RENEWAL.md`

## 通用公式

```text
宗地地价 = ∑（土地市场价格 × 对应建筑面积 × 基础修正系数 × 项目修正系数）
```

```text
应补缴地价 = max(变更后地价 - 变更前地价, 0)
```

## 通用要求

1. 所有分项均输出完整系数链。
2. 所有不适用系数均显示为 1。
3. 人工判断项必须提示。
4. 不得编造市场价格。
