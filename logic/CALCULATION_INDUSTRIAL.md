# CALCULATION_INDUSTRIAL.md

## 1. 文件作用

本文件记录产业相关计算逻辑。

默认不属于 MVP 首轮必读文件。

## 2. 产业发展导向系数

```ts
function getIndustryOrientationFactor(item, parcel) {
  if (!item.isIndustryOriented) return 1;

  if (
    parcel.projectType === "城市更新" ||
    parcel.projectType === "留用土地" ||
    parcel.projectType === "棚户区改造"
  ) {
    addWarning("产业发展导向修正系数不适用于城市更新、留用土地、棚户区改造项目。");
    return 1;
  }

  if (item.supportingFacilityType === "配套商业") {
    return 1;
  }

  return 0.5;
}
```

## 3. 产业项目类型系数

```ts
function getIndustryProjectTypeFactor(item, parcel) {
  if (
    parcel.projectType === "城市更新" ||
    parcel.projectType === "留用土地" ||
    parcel.projectType === "棚户区改造"
  ) {
    return 1;
  }

  if (item.supportingFacilityType === "配套商业") {
    return 1;
  }

  switch (item.industryProjectType) {
    case "重点产业项目-联合申请":
      return 0.6;
    case "重点产业项目-单一意向单位":
      return 0.7;
    case "总部项目":
      return 0.7;
    case "一般产业项目":
      return 1;
    default:
      return 1;
  }
}
```

## 4. 产业用地提高容积

```ts
function calculateIndustrialCapacityIncreasePremium(item, basePremium, mainIndustrialLandType) {
  if (mainIndustrialLandType === "M1" || mainIndustrialLandType === "M0") {
    if (
      item.supportingFacilityType === "工业厂房" ||
      item.supportingFacilityType === "相应辅助设施"
    ) {
      return 0;
    }

    if (item.supportingFacilityType === "配套商业") {
      return basePremium;
    }

    return basePremium * 0.5;
  }

  if (mainIndustrialLandType === "W1" || mainIndustrialLandType === "W0") {
    if (item.supportingFacilityType === "配套商业") {
      return basePremium;
    }

    return basePremium * 0.5;
  }

  return basePremium;
}
```

## 5. 重点产业项目租赁用地年租金

```ts
function calculateKeyIndustrialLeaseAnnualRent(twentyYearLandPrice) {
  return twentyYearLandPrice * 0.03;
}
```

注意：

20年期地价测算时同时适用：

1. 产业发展导向修正系数。
2. 产业项目类型修正系数。
