// Market price set.
//
// Per docs/DATA_SCHEMA.md §3.
// Prices are user-entered or imported from external data — the system
// must never synthesise them.
//
// In addition to the per-category prices, the type carries optional
// metadata about the **official** source the user consulted when
// entering the prices. The project does not scrape or call the
// official Shenzhen standard land price query website; the metadata
// is purely for record-keeping so the user (or an auditor) can
// trace each market price back to its source.

export interface MarketPriceSet {
  /** Per-category market prices (元/㎡). All optional but at least one
   *  must be present for a downstream calculation to succeed. */
  residential?: number;
  commercial?: number;
  office?: number;
  industrial?: number;
  m0?: number;
  hotel?: number;
  publicService?: number;
  utility?: number;

  // -----------------------------------------------------------------
  // Official source metadata (all optional; pure record-keeping).
  // The engine does not interpret these values — they are passed
  // through to the Markdown / xlsx export unchanged.
  // -----------------------------------------------------------------

  /**
   * Legacy free-form source label. Kept for backward compatibility;
   * prefer `marketPriceSource` for new records.
   */
  priceSource?: string;
  /** Legacy price date. Kept for backward compatibility. */
  priceDate?: string;

  /**
   * Short, human-readable label of the official source the user
   * consulted (e.g. "深圳市自然资源局", "深圳市 2026 年标准地价查询"
   * or a department-internal report code).
   */
  marketPriceSource?: string;
  /**
   * The publication year the prices come from (e.g. "2026").
   * Validated as a 4-digit string when present.
   */
  marketPriceYear?: string;
  /**
   * The date the official source was published / queried, in
   * ISO 8601 format (`YYYY-MM-DD`).
   */
  valuationDate?: string;
  /**
   * The date the prices become effective, in ISO 8601 format
   * (`YYYY-MM-DD`). May differ from `valuationDate` when the
   * source has a delayed effective date.
   */
  effectiveDate?: string;
  /**
   * The official standard parcel code (标准宗地号) the prices
   * were matched against. Optional — many calculations are done
   * without a specific standard parcel anchor.
   */
  standardParcelCode?: string;
  /**
   * The benchmark zone / land-value district code (区段编号)
   * the prices belong to.
   */
  benchmarkZoneCode?: string;
  /**
   * URL to the official query result. Stored as a string only;
   * the engine does not fetch or validate the URL.
   */
  officialQueryUrl?: string;
  /**
   * Free-form note (e.g. "applied 30% weight to zone A, 70% to
   * zone B; see attached PDF"). Optional.
   */
  priceSourceRemark?: string;
}
