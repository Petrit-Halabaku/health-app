import assert from 'node:assert/strict';
import { test } from 'node:test';
import { processCDCData } from '../src/utils/cdcDataProcessor.ts';
import { summarize, leadingCauses, annualTotals, seasonalAverages } from '../src/utils/mortality.ts';

const heart = 'Heart Diseases';
const diabetes = 'Diabetes Mellitus';
const counts = [
  { year: '2014', month: '1', diseases_of_heart: '10', diabetes_mellitus: '20', all_cause: '30' },
  { year: '2014', month: '2', diseases_of_heart: '30', diabetes_mellitus: '40', all_cause: '70' },
];
const data = processCDCData(counts);

test('two causes make one total per year and month before calculating the average and peak', () => {
  const { stats } = summarize(data, [heart, diabetes]);
  assert.deepEqual(stats, { totalDeaths: 100, avgMonthly: 50, peakMonth: 70, monthCount: 2 });
  assert.deepEqual(summarize(data, [diabetes, heart, heart]).stats, stats);
});

test('one selected cause retains its own counts', () => {
  assert.deepEqual(summarize(data, [heart]).stats,
    { totalDeaths: 40, avgMonthly: 20, peakMonth: 30, monthCount: 2 });
});

test('the default uses All Causes once even when the filter includes a component', () => {
  const { stats } = summarize(data, []);
  assert.equal(stats.totalDeaths, 100);
  assert.deepEqual(summarize(data, [heart, 'All Causes']).stats, stats);
  assert.ok(summarize(data, ['All Causes', heart]).note);
});

test('parent causes include their subsets but still add unrelated causes', () => {
  const rows = processCDCData([{
    ...counts[0], all_cause: '36', natural_cause: '30', accidents_unintentional: '6', motor_vehicle_accidents: '2',
  }]);
  const selected = [heart, 'Natural Causes', 'Accidents (Unintentional)', 'Motor Vehicle Accidents'];
  assert.equal(summarize(rows, selected).stats.totalDeaths, 36);
  assert.equal(summarize(rows, [heart, 'Motor Vehicle Accidents']).stats.totalDeaths, 12);
});

test('partially overlapping injury counts can be compared but have no reliable combined total', () => {
  for (const cause of ['Accidents (Unintentional)', 'Intentional Self-harm (Suicide)', 'Assault (Homicide)']) {
    const result = summarize(data, [cause, 'Drug Overdose']);
    assert.equal(result.stats, null);
    assert.match(result.note, /overlap/i);
  }
});

test('year boundaries and repeated rows do not merge or inflate calendar months', () => {
  const rows = processCDCData([counts[0], counts[0], { ...counts[1], year: '2015', month: '01' }]);
  assert.deepEqual(summarize(rows, [heart]).stats,
    { totalDeaths: 40, avgMonthly: 20, peakMonth: 30, monthCount: 2 });
  assert.equal(seasonalAverages(rows, heart)[0], 20);
  assert.equal(seasonalAverages(rows, heart)[11], null);
});

test('a reported zero counts as a month, whereas a missing component cannot fill a gap', () => {
  const rows = processCDCData([
    ...counts,
    { year: '2014', month: '3', diseases_of_heart: 0, diabetes_mellitus: '0' },
    { year: '2014', month: '4', diseases_of_heart: '80' },
  ]);
  assert.deepEqual(summarize(rows, [heart, diabetes]).stats,
    { totalDeaths: 100, avgMonthly: 33, peakMonth: 70, monthCount: 3 });
  assert.equal(seasonalAverages(rows, diabetes)[2], 0);
  assert.equal(seasonalAverages(rows, diabetes)[3], null);
});

test('empty, malformed and out-of-range observations never become January or zero deaths', () => {
  const invalid = [
    ...['', ' ', '-4', '3.1', '12bad', null, false, 'Suppressed'].map(all_cause =>
      ({ year: '2014', month: '1', all_cause })),
    ...['0', '13', '1.2', undefined].map(month => ({ ...counts[0], month })),
    { ...counts[0], year: '2020' },
    { ...counts[0], jurisdiction_of_occurrence: 'Michigan' },
    null,
  ];
  assert.deepEqual(processCDCData(invalid), []);
  assert.equal(summarize([], []).stats, null);
  assert.equal(summarize(data, ['Unknown']).stats, null);
  assert.equal(leadingCauses([]), null);
});

test('annual totals and seasonal averages use the same period, keeping missing years as gaps', () => {
  const rows = processCDCData(Array.from({ length: 12 }, (_, i) =>
    ({ year: '2019', month: i + 1, all_cause: i + 1 })));
  assert.deepEqual(annualTotals(rows, 'All Causes'), [null, null, null, null, null, 78]);
  assert.deepEqual(seasonalAverages(rows, 'All Causes'), Array.from({ length: 12 }, (_, i) => i + 1));
  assert.equal(annualTotals(rows.slice(1), 'All Causes')[5], null);
});

test('leading causes reconcile to the reported total without counting overlapping subcategories', () => {
  const rows = processCDCData([{
    ...counts[0], all_cause: '100', natural_cause: '80', accidents_unintentional: '15',
    motor_vehicle_accidents: '6', drug_overdose: '10',
  }]);
  const { total, slices } = leadingCauses(rows);
  assert.equal(total, 100);
  assert.deepEqual(Object.fromEntries(slices), {
    [heart]: 10, [diabetes]: 20, 'Accidents (Unintentional)': 15, 'Other causes': 55,
  });
  assert.equal(leadingCauses(processCDCData([{ ...counts[0], all_cause: '0' }])), null);
});

test('conflicting observations for the same month and cause cannot silently change totals', () => {
  assert.throws(() => processCDCData([counts[0], { ...counts[0], all_cause: '31' }]),
    /Conflicting CDC counts/);
});

test('the national chart displays seven leading groups and a residual that includes unlisted deaths', () => {
  const rows = processCDCData([{
    year: '2014', month: '1', all_cause: '120', septicemia: '1', malignant_neoplasms: '2',
    diabetes_mellitus: '3', alzheimer_disease: '4', influenza_and_pneumonia: '5',
    chronic_lower_respiratory: '6', diseases_of_heart: '7', cerebrovascular_diseases: '8',
  }]);
  const { slices } = leadingCauses(rows);
  assert.deepEqual(slices.map(([, count]) => count), [8, 7, 6, 5, 4, 3, 2, 85]);
  assert.equal(slices.at(-1)[0], 'Other causes');
});
