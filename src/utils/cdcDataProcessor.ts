import type { CDCDataPoint, CDCRawData } from '../types/cdc';
import { API_CAUSE_MAPPING, AVAILABLE_YEARS } from '../config/cdcConfig.ts';

function parseCount(value: unknown): number | undefined {
  if (typeof value === 'string' && /^\d+$/.test(value.trim())) value = Number(value);
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : undefined;
}

export function processCDCData(rawData: CDCRawData[]): CDCDataPoint[] {
  const months = new Map<string, CDCDataPoint>();
  for (const row of rawData) {
    if (!row || typeof row !== 'object') continue;
    if (row.jurisdiction_of_occurrence && row.jurisdiction_of_occurrence !== 'United States') continue;
    const year = String(row.year);
    const month = parseCount(row.month);
    if (!AVAILABLE_YEARS.includes(year) || !month || month > 12) continue;

    // Use calendar fields directly. Parsing a UTC date in local time can move it back a month.
    const key = `${year}-${month}`;
    const point: CDCDataPoint = months.get(key) ?? { year, month, counts: {} };
    for (const [field, cause] of Object.entries(API_CAUSE_MAPPING)) {
      const count = parseCount(row[field]);
      if (count === undefined) continue;
      const existing = point.counts[cause];
      if (existing !== undefined && existing !== count) {
        throw new Error(`Conflicting CDC counts for ${cause} in ${key}`);
      }
      point.counts[cause] = count;
    }
    if (Object.keys(point.counts).length) months.set(key, point);
  }
  return [...months.values()];
}
