export type CDCRawData = Record<string, unknown>;

// One national observation per calendar month. Absent causes have no reported count.
export interface CDCDataPoint {
  year: string;
  month: number;
  counts: Partial<Record<string, number>>;
}

export interface CDCDemographicData {
  year: string;
  age_group: string;
  sex: string;
  deaths: string;
}

export interface MortalityTrendData {
  year: string;
  race: string;
  sex: string;
  death_rate: string;
  life_expectancy: string;
}