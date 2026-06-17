# CALCULATION_CHANGE_PREMIUM.md

## 1. 文件作用

本文件只记录变更补缴计算逻辑。

## 2. 基本逻辑

变更补缴需要分别计算：

1. 变更前地价。
2. 变更后地价。

再计算：

```text
差额 = 变更后地价 - 变更前地价
应补缴地价 = max(差额, 0)
```

如差额为负，不再计收地价。

## 3. 数据结构建议

```ts
interface ChangePremiumInput {
  parcelBefore: Parcel;
  parcelAfter: Parcel;
  prices: MarketPriceSet;
  itemsBefore: BuildingItem[];
  itemsAfter: BuildingItem[];
}

interface ChangePremiumResult {
  beforeResult: CalculationResult;
  afterResult: CalculationResult;
  difference: number;
  premium: number;
  note?: string;
}
```

## 4. 主函数

```ts
function calculateChangePremium(input: ChangePremiumInput): ChangePremiumResult {
  const beforeResult = calculateNewSupplyLandPrice(
    input.parcelBefore,
    input.prices,
    input.itemsBefore
  );

  const afterResult = calculateNewSupplyLandPrice(
    input.parcelAfter,
    input.prices,
    input.itemsAfter
  );

  const difference = afterResult.totalLandPrice - beforeResult.totalLandPrice;
  const premium = Math.max(difference, 0);

  return {
    beforeResult,
    afterResult,
    difference,
    premium,
    note: difference < 0 ? "差额为负，不再计收地价。" : undefined
  };
}
```

## 5. UI 输出

必须显示：

| 项目 | 金额 |
|---|---:|
| 变更前地价 | beforeResult.totalLandPrice |
| 变更后地价 | afterResult.totalLandPrice |
| 差额 | difference |
| 应补缴地价 | premium |

如果 `difference < 0`，显示：

```text
差额为负，不再计收地价。
```

## 6. 注意事项

1. 变更前后均应保留完整系数链。
2. 不得只展示最终差额。
3. 如涉及城市更新工业楼宇产权条件变更，应提示进入城市更新专项规则。
4. 如涉及留用土地不得转让变可分割转让，应提示进入留用土地专项规则。
