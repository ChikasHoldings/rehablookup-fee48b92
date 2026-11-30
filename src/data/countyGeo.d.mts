/** Per county page ("{state}/{county}"): z = ZIP codes in the county (space-separated); n = neighbouring counties with a page. */
export const COUNTY_GEO: Readonly<Record<string, { z: string; n: readonly string[] }>>;
