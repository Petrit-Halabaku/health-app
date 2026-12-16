import { API_CAUSE_MAPPING as C, AVAILABLE_YEARS } from '../config/cdcConfig.ts';
import type { CDCDataPoint } from '../types/cdc';

const injuryIntents = [
  C.accidents_unintentional,
  C.intentional_self_harm_suicide,
  C.assault_homicide,
];
const naturalCauses = [
  C.septicemia, C.malignant_neoplasms, C.diabetes_mellitus, C.alzheimer_disease,
  C.influenza_and_pneumonia, C.chronic_lower_respiratory, C.other_diseases_of_respiratory,
  C.nephritis_nephrotic_syndrom, C.symptoms_signs_and_abnormal, C.diseases_of_heart,
  C.cerebrovascular_diseases,
];

export function comparisonCauses(selected: string[]): string[] {
  return selected.length ? [...new Set(selected)] : [C.all_cause];
}

const sum = (values: number[]) => values.reduce((total, count) => total + count, 0);
const average = (values: number[]) => Math.round(sum(values) / values.length);

function reportedCounts(data: CDCDataPoint[], cause: string) {
  return data.map(d => d.counts[cause]).filter((n): n is number => n !== undefined);
}

export function annualTotals(data: CDCDataPoint[], cause: string) {
  return AVAILABLE_YEARS.map(year => {
    const counts = reportedCounts(data.filter(d => d.year === year), cause);
    return counts.length === 12 ? sum(counts) : null;
  });
}

export function seasonalAverages(data: CDCDataPoint[], cause: string) {
  return Array.from({ length: 12 }, (_, i) => {
    const counts = reportedCounts(data.filter(d => d.month === i + 1), cause);
    return counts.length ? average(counts) : null;
  });
}

// Charts compare all requested series. Only the combined summary needs disjoint counts.
export function summarize(data: CDCDataPoint[], selected: string[]) {
  const causes = comparisonCauses(selected);
  const included = causes.includes(C.all_cause) ? [C.all_cause] : causes.filter(cause => {
    if (causes.includes(C.natural_cause) && naturalCauses.includes(cause)) return false;
    if (causes.includes(C.accidents_unintentional) && cause === C.motor_vehicle_accidents) return false;
    return true;
  });

  // Overdoses span several injury intents. The source provides no intersection counts.
  if (included.includes(C.drug_overdose) && included.some(c => injuryIntents.includes(c))) {
    return {
      stats: null,
      note: 'Drug overdose can overlap with the selected injury causes. Compare them separately or remove Drug Overdose to see a total.',
    };
  }

  const totals: number[] = [];
  for (const { counts } of data) {
    const values = included.map(cause => counts[cause]);
    if (values.every((v): v is number => v !== undefined)) totals.push(sum(values));
  }
  if (!totals.length) return { stats: null, note: 'No months have data for all selected causes.' };

  const notes = [];
  if (included.length < causes.length) {
    notes.push(`Totals use ${included.join(' + ')} so each death is counted once.`);
  }
  if (totals.length < data.length) notes.push('Months with missing counts were excluded.');

  return {
    stats: {
      totalDeaths: sum(totals),
      avgMonthly: average(totals),
      peakMonth: Math.max(...totals),
      monthCount: totals.length,
    },
    note: notes.join(' '),
  };
}

// The overview chart always shows the whole population. Broad subtotals, motor vehicle
// accidents and overdoses would duplicate deaths already represented by these groups.
export function leadingCauses(data: CDCDataPoint[]) {
  const all = reportedCounts(data, C.all_cause);
  const total = sum(all);
  if (!total || all.length !== data.length) return null;

  const slices: [string, number][] = [];
  for (const cause of [...naturalCauses, ...injuryIntents]) {
    const counts = reportedCounts(data, cause);
    if (counts.length !== data.length) continue;
    const deaths = sum(counts);
    if (deaths) slices.push([cause, deaths]);
  }
  if (!slices.length) return null;
  const top = slices.sort((a, b) => b[1] - a[1]).slice(0, 7);
  const other = total - sum(top.map(([, deaths]) => deaths));
  if (other < 0) return null;
  if (other > 0) top.push(['Other causes', other]);
  return { total, slices: top };
}
