# DATA_SCHEMA.md

## 1. 核心对象关系

```text
Parcel
  ├── MarketPriceSet
  ├── BuildingItem[]
  ├── FactorChain[]
  ├── CalculationResult
  └── ValidationMessage[]
```

## 2. Parcel 宗地信息

```ts
interface Parcel {
  projectName: string;
  parcelId?: string;
  landArea: number;
  supplyMethod: SupplyMethod;
  calculationType: CalculationType;
  calculationDate: string;
  mainLandUse: ApplicablePriceType;
  projectType: ProjectType;
  totalGfa: number;
  governmentOwnedGfa?: number;
  remark?: string;
}
```

```ts
type SupplyMethod =
  | "招拍挂"
  | "协议"
  | "租赁"
  | "作价出资"
  | "划拨转有偿"
  | "其他";

type CalculationType =
  | "新供应土地"
  | "变更补缴"
  | "竣工超面积"
  | "产业用地提高容积"
  | "租赁用地年租金"
  | "临时用地使用费"
  | "留用土地"
  | "城市更新"
  | "特殊情形";

type ProjectType =
  | "普通项目"
  | "产业项目"
  | "重点产业项目"
  | "总部项目"
  | "棚户区改造"
  | "留用土地"
  | "城市更新"
  | "历史遗留"
  | "其他";
```

## 3. MarketPriceSet 市场价格

```ts
interface MarketPriceSet {
  residential?: number;
  commercial?: number;
  office?: number;
  industrial?: number;
  m0?: number;
  hotel?: number;
  publicService?: number;
  utility?: number;
  priceSource?: string;
  priceDate?: string;
}
```

注意：

- 土地市场价格不能自动生成。
- 只校验实际用到的价格类型。
- 若商业楼层需要办公价格兜底，但未填写办公价格，应提示 warning。

## 4. BuildingItem 建筑面积分项

```ts
interface BuildingItem {
  id: string;
  buildingType: BuildingType;
  applicablePriceType?: ApplicablePriceType;
  gfa: number;
  landTermYears: number;
  propertyCondition: PropertyCondition;
  isGovernmentOwned: boolean;
  isUnderground: boolean;
  undergroundType?: UndergroundType;
  commercialFloor?: CommercialFloor;
  isAffordableHousing?: boolean;
  affordableHousingType?: AffordableHousingType;
  isIndustryOriented?: boolean;
  industryProjectType?: IndustryProjectType;
  isSupportingFacility?: boolean;
  supportingFacilityType?: SupportingFacilityType;
  manualOverrideFactors?: Partial<FactorChain>;
  remark?: string;
}
```

## 5. 枚举

```ts
type ApplicablePriceType =
  | "住宅"
  | "商业"
  | "办公"
  | "工业"
  | "新型产业"
  | "酒店"
  | "公共管理与服务设施"
  | "公用设施";

type PropertyCondition =
  | "不得转让"
  | "限整体转让"
  | "允许分割转让";

type CommercialFloor =
  | "首层商业"
  | "第二层商业"
  | "第三层商业"
  | "第四层及以上商业";

type UndergroundType =
  | "交通设施或综合管廊"
  | "其他地下空间";

type AffordableHousingType =
  | "公共租赁住房"
  | "保障性租赁住房-政府组织配租"
  | "保障性租赁住房-社会主体出租"
  | "配售型保障性住房";

type IndustryProjectType =
  | "重点产业项目-联合申请"
  | "重点产业项目-单一意向单位"
  | "一般产业项目"
  | "总部项目";
```

## 6. FactorChain 系数链

```ts
interface FactorChain {
  itemId: string;
  marketPrice: number;
  buildingTypeFactor: number;
  landTermFactor: number;
  propertyConditionFactor: number;
  affordableHousingFactor: number;
  industryOrientationFactor: number;
  industryProjectTypeFactor: number;
  commercialFloorFactor: number;
  undergroundSpaceFactor: number;
  projectFactor: number;
  finalFactor: number;
  notes: string[];
}
```

默认系数：

```ts
const DEFAULT_FACTOR = 1;
```

## 7. CalculationResult 测算结果

```ts
interface ItemCalculationResult {
  itemId: string;
  buildingType: BuildingType;
  gfa: number;
  chargeableGfa: number;
  applicablePriceType: ApplicablePriceType;
  marketPrice: number;
  factorChain: FactorChain;
  itemLandPrice: number;
  floorLandPrice: number;
  formulaText: string;
}

interface CalculationResult {
  itemResults: ItemCalculationResult[];
  totalLandPrice: number;
  totalChargeableGfa: number;
  averageFloorLandPrice: number;
  validationMessages: ValidationMessage[];
  reportMarkdown?: string;
}
```

## 8. ValidationMessage 校验提示

```ts
interface ValidationMessage {
  level: "error" | "warning" | "info";
  field?: string;
  message: string;
  suggestion?: string;
}
```

## 9. 必须校验

1. 建筑面积必须大于0。
2. 年期必须大于0。
3. 实际用到的市场价格必须存在且大于0。
4. 地上商业必须选择商业楼层。
5. 地下空间必须选择地下空间类型。
6. 保障性住房必须选择保障性住房类型。
7. 产权归政府的建筑面积不计价。
8. 手动覆盖系数必须填写备注。
