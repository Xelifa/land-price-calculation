// Domain enum / string-literal union types.
//
// These are the canonical string keys used everywhere else in the core
// project. Centralising them keeps the type system and the factor tables
// in lockstep.

export type ApplicablePriceType =
  | "住宅"
  | "商业"
  | "办公"
  | "工业"
  | "新型产业"
  | "酒店"
  | "公共管理与服务设施"
  | "公用设施";

export type SupplyMethod =
  | "招拍挂"
  | "协议"
  | "租赁"
  | "作价出资"
  | "划拨转有偿"
  | "其他";

export type CalculationType =
  | "新供应土地"
  | "变更补缴"
  | "竣工超面积"
  | "产业用地提高容积"
  | "租赁用地年租金"
  | "临时用地使用费"
  | "留用土地"
  | "城市更新"
  | "特殊情形";

export type ProjectType =
  | "普通项目"
  | "产业项目"
  | "重点产业项目"
  | "总部项目"
  | "棚户区改造"
  | "留用土地"
  | "城市更新"
  | "历史遗留"
  | "其他";

export type BuildingType =
  | "厂房"
  | "仓库"
  | "研发用房"
  | "物流建筑"
  | "住宅"
  | "宿舍"
  | "办公"
  | "商务公寓"
  | "会议中心"
  | "社会停车场库"
  | "邮政网点"
  | "商业"
  | "加油站"
  | "游乐设施"
  | "加气站"
  | "肉菜市场"
  | "旅馆业建筑"
  | "文化设施"
  | "医疗卫生设施"
  | "教育设施"
  | "体育设施"
  | "幼儿园托儿所"
  | "文化遗产"
  | "宗教建筑"
  | "社会福利设施"
  | "特殊建筑"
  | "科研设施"
  | "公用设施"
  | "市政设施"
  | "施工配套设施"
  | "训考场"
  | "殡葬设施"
  | "交通设施"
  | "综合管廊";

export type PropertyCondition =
  | "不得转让"
  | "限整体转让"
  | "允许分割转让";

export type CommercialFloor =
  | "首层商业"
  | "第二层商业"
  | "第三层商业"
  | "第四层及以上商业";

export type UndergroundType =
  | "交通设施或综合管廊"
  | "其他地下空间";

export type AffordableHousingType =
  | "公共租赁住房"
  | "保障性租赁住房-政府组织配租"
  | "保障性租赁住房-社会主体出租"
  | "配售型保障性住房";

export type IndustryProjectType =
  | "重点产业项目-联合申请"
  | "重点产业项目-单一意向单位"
  | "一般产业项目"
  | "总部项目";

// MVP scope: industry orientation flag, industry project type flag, and
// supporting-facility type are surfaced as types but the matching factor
// tables are deferred to the industry phase.
export type SupportingFacilityType = string;

// Property-condition grouping used by rules/FACTOR_TABLES_MVP.md §5.
export type PropertyConditionGroup =
  | "type1"
  | "type2"
  | "type3"
  | "type4to9"
  | "type10"
  | "type11to15";

/**
 * Main industrial land type — the original classification of the
 * parcel before the capacity-increase volume is added.
 *
 * Per rules/RULES_INDUSTRIAL.md §4:
 *   - M1 = 工业用地
 *   - M0 = 新型产业用地
 *   - W1 = 仓储用地
 *   - W0 = 物流用地 (logistics; sister to W1 in the spec)
 *
 * Only required when a parcel contains items flagged with
 * `isCapacityIncrease`.
 */
export type MainIndustrialLandType = "M1" | "M0" | "W1" | "W0";
