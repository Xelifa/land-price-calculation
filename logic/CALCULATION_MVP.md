# CALCULATION_MVP.md

## 1. 文件作用

本文件只记录普通新供应土地 MVP 计算逻辑。

## 2. 单项建筑地价

```ts
itemLandPrice =
  marketPrice
  * chargeableGfa
  * buildingTypeFactor
  * landTermFactor
  * propertyConditionFactor
  * affordableHousingFactor
  * industryOrientationFactor
  * industryProjectTypeFactor
  * commercialFloorFactor
  * undergroundSpaceFactor
  * projectFactor;
```

MVP 中：

1. 产业发展导向系数默认 `1`。
2. 产业项目类型系数默认 `1`。
3. 项目修正系数默认 `1`。
4. 特殊模块只提示，不完整计算。

## 3. 计价面积

```ts
chargeableGfa = item.isGovernmentOwned ? 0 : item.gfa;
```

如果 `isGovernmentOwned = true`：

```ts
itemLandPrice = 0;
```

并输出提示：

```text
该项产权归政府，不计收地价。
```

## 4. 年期系数计算

```ts
function calculateLandTermFactor(priceType, remainingYears) {
  const years = Math.ceil(remainingYears);
  const { rate: r, standardYears: n } = landTermParams[priceType];
  const m = years;

  const numerator = 1 - 1 / Math.pow(1 + r, m);
  const denominator = 1 - 1 / Math.pow(1 + r, n);

  return numerator / denominator;
}
```

注意：

1. 不足1年按1年。
2. 年期超过标准年限时允许计算，但提示人工复核。

## 5. 建筑类型系数

```ts
function getBuildingTypeFactor(buildingType) {
  const row = buildingTypeFactorTable.find(row => row.buildingType === buildingType);
  if (!row) {
    addWarning("建筑类型未在MVP系数表中找到，请人工确认。");
    return 1;
  }
  return row.factor;
}
```

## 6. 适用市场价格类型

```ts
function getApplicablePriceType(buildingType) {
  const row = buildingTypeFactorTable.find(row => row.buildingType === buildingType);
  if (!row) {
    addWarning("无法自动匹配适用地价类型，请人工确认。");
    return undefined;
  }
  return row.applicablePriceType;
}
```

## 7. 产权条件系数

```ts
function getPropertyConditionFactor(item) {
  if (item.isAffordableHousing) {
    return 1;
  }

  const group = getPropertyFactorGroup(item.buildingType);
  return propertyConditionFactorTable[group][item.propertyCondition];
}
```

规则：

1. 保障性住房不适用产权条件修正系数。
2. 未识别分组时返回 `1`，并提示人工确认。

## 8. 保障性住房系数

```ts
function getAffordableHousingFactor(item) {
  if (!item.isAffordableHousing) return 1;

  switch (item.affordableHousingType) {
    case "公共租赁住房":
      return 0.01;
    case "保障性租赁住房-政府组织配租":
      return 0.04;
    case "保障性租赁住房-社会主体出租":
      return 0.2;
    case "配售型保障性住房":
      addWarning("配售型保障性住房按有关规定执行，MVP不自动测算。");
      return 1;
    default:
      addError("请选择保障性住房类型。");
      return 1;
  }
}
```

## 9. 地上商业楼层系数

```ts
function getCommercialFloorFactor(item) {
  if (item.buildingType !== "商业") return 1;
  if (item.isUnderground) return 1;

  switch (item.commercialFloor) {
    case "首层商业": return 1;
    case "第二层商业": return 0.6;
    case "第三层商业": return 0.5;
    case "第四层及以上商业": return 0.4;
    default:
      addError("地上商业必须选择商业楼层。");
      return 1;
  }
}
```

## 10. 商业楼层办公价格兜底

```ts
function applyCommercialOfficePriceFloor(item, prices, commercialFloorFactor) {
  if (item.buildingType !== "商业") return null;
  if (item.isUnderground) return null;

  const commercialPrice = prices.commercial;
  const officePrice = prices.office;

  if (!officePrice) {
    addWarning("未录入办公市场价格，无法校验商业楼层办公价格兜底规则。");
    return null;
  }

  const adjustedCommercialPrice = commercialPrice * commercialFloorFactor;

  if (adjustedCommercialPrice < officePrice) {
    return {
      adjustedMarketPrice: officePrice,
      note: "商业楼层修正后价格低于办公用途价格，已按办公用途价格兜底。"
    };
  }

  return null;
}
```

实现方式可以二选一：

1. 保持 `marketPrice = commercialPrice`，使用 `commercialFloorFactor`。
2. 若触发兜底，则改用 `adjustedMarketPrice = officePrice`，并将商业楼层系数在公式说明中解释为已触发兜底。

无论采用哪种方式，都必须在结果中说明。

## 11. 地下空间系数

```ts
function getUndergroundSpaceFactor(item) {
  if (!item.isUnderground) return 1;

  switch (item.undergroundType) {
    case "交通设施或综合管廊": return 0.1;
    case "其他地下空间": return 0.3;
    default:
      addError("地下空间必须选择地下空间类型。");
      return 1;
  }
}
```

地下商业：

1. 使用地上首层商业市场价格。
2. 不再额外适用商业楼层系数。
3. 适用地下空间系数。

## 12. 新供应土地主函数

```ts
function calculateNewSupplyLandPrice(parcel, prices, items) {
  const itemResults = [];

  for (const item of items) {
    const applicablePriceType = getApplicablePriceType(item.buildingType);
    let marketPrice = getMarketPrice(applicablePriceType, prices);

    const buildingTypeFactor = getBuildingTypeFactor(item.buildingType);
    const landTermFactor = calculateLandTermFactor(applicablePriceType, item.landTermYears);
    const propertyConditionFactor = getPropertyConditionFactor(item);
    const affordableHousingFactor = getAffordableHousingFactor(item);
    const industryOrientationFactor = 1;
    const industryProjectTypeFactor = 1;
    const commercialFloorFactor = getCommercialFloorFactor(item);
    const undergroundSpaceFactor = getUndergroundSpaceFactor(item);
    const projectFactor = 1;

    const chargeableGfa = item.isGovernmentOwned ? 0 : item.gfa;

    const finalFactor =
      buildingTypeFactor *
      landTermFactor *
      propertyConditionFactor *
      affordableHousingFactor *
      industryOrientationFactor *
      industryProjectTypeFactor *
      commercialFloorFactor *
      undergroundSpaceFactor *
      projectFactor;

    const itemLandPrice = marketPrice * chargeableGfa * finalFactor;

    itemResults.push({
      itemId: item.id,
      buildingType: item.buildingType,
      gfa: item.gfa,
      chargeableGfa,
      applicablePriceType,
      marketPrice,
      factorChain: {
        itemId: item.id,
        marketPrice,
        buildingTypeFactor,
        landTermFactor,
        propertyConditionFactor,
        affordableHousingFactor,
        industryOrientationFactor,
        industryProjectTypeFactor,
        commercialFloorFactor,
        undergroundSpaceFactor,
        projectFactor,
        finalFactor,
        notes: []
      },
      itemLandPrice,
      floorLandPrice: chargeableGfa > 0 ? itemLandPrice / chargeableGfa : 0,
      formulaText: ""
    });
  }

  const totalLandPrice = itemResults.reduce((sum, row) => sum + row.itemLandPrice, 0);
  const totalChargeableGfa = itemResults.reduce((sum, row) => sum + row.chargeableGfa, 0);

  return {
    itemResults,
    totalLandPrice,
    totalChargeableGfa,
    averageFloorLandPrice: totalChargeableGfa > 0 ? totalLandPrice / totalChargeableGfa : 0,
    validationMessages: validateCalculation(parcel, prices, items)
  };
}
```

## 13. 校验逻辑

必须校验：

1. 项目名称。
2. 土地面积。
3. 至少一项建筑面积分项。
4. 建筑类型。
5. 建筑面积。
6. 年期。
7. 产权条件。
8. 实际用到的市场价格。
9. 地上商业楼层。
10. 地下空间类型。
11. 保障性住房类型。
12. 政府产权不计价提示。
13. 市场价格外部确定提示。
