import React from 'react';
import type { CDCDataPoint } from '../types/cdc';
import { DashboardCard } from './DashboardCard';
import { PERIOD } from '../config/cdcConfig';
import { leadingCauses, summarize } from '../utils/mortality';
import { Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Title, Tooltip, Legend, type TooltipItem } from 'chart.js';
import { DATA_PALETTE, INK_FAINT, PAPER_RAISED } from '../design/tokens';
import { applyChartTheme } from '../design/chartTheme';

ChartJS.register(ArcElement, Title, Tooltip, Legend);
applyChartTheme();

interface DataSummaryProps {
  data: CDCDataPoint[];
  selectedCauses: string[];
}

export const DataSummary: React.FC<DataSummaryProps> = ({ data, selectedCauses }) => {
  const { stats, note } = React.useMemo(() => summarize(data, selectedCauses), [data, selectedCauses]);
  const donut = React.useMemo(() => {
    const breakdown = leadingCauses(data);
    if (!breakdown) return null;
    const { total, slices } = breakdown;
    return {
      total,
      chart: {
        labels: slices.map(([cause]) => cause),
        datasets: [
          {
            data: slices.map(([, deaths]) => deaths),
            backgroundColor: slices.map(([cause], i) => cause === 'Other causes' ? '#B6B7AC' : DATA_PALETTE[i]),
            borderColor: PAPER_RAISED,
            borderWidth: 2,
            hoverOffset: 6,
          },
        ],
      },
    };
  }, [data]);

  const donutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '66%',
    plugins: {
      legend: {
        position: 'bottom' as const,
        // Hiding a category would change the denominator implied by the slices.
        onClick: () => {},
        labels: { boxWidth: 7, boxHeight: 7, padding: 11, color: INK_FAINT, font: { size: 10.5 } },
      },
      tooltip: {
        callbacks: {
          label: (context: TooltipItem<'doughnut'>) => {
            const value = context.raw as number;
            const total = (context.dataset.data as number[]).reduce((a, b) => a + b, 0);
            const pct = ((value / total) * 100).toFixed(1);
            return `${context.label}: ${value.toLocaleString()} (${pct}%)`;
          },
        },
      },
    },
  };

  const metrics = stats
    ? [
        {
          accent: DATA_PALETTE[3],
          value: stats.totalDeaths.toLocaleString(),
          label: 'Total deaths',
          sub: `${stats.monthCount} reported ${stats.monthCount === 1 ? 'month' : 'months'} · ${PERIOD}`,
        },
        {
          accent: DATA_PALETTE[0],
          value: stats.avgMonthly.toLocaleString(),
          label: 'Monthly average',
          sub: 'deaths per month',
        },
        {
          accent: DATA_PALETTE[1],
          value: stats.peakMonth.toLocaleString(),
          label: 'Peak month',
          sub: 'highest monthly total',
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      <DashboardCard kicker="At a glance" title="Summary">
        {note && <p role="status" className="text-sm leading-relaxed text-ink-mute">{note}</p>}
        {stats && (
          <div className={note ? 'mt-4 space-y-3' : 'space-y-3'}>
            {metrics.map((m) => (
              <div
                key={m.label}
                className="relative overflow-hidden rounded-lg border border-ink-line bg-paper py-3.5 pl-5 pr-4"
              >
                <span
                  className="absolute inset-y-0 left-0 w-1"
                  style={{ backgroundColor: m.accent }}
                  aria-hidden="true"
                />
                <p className="font-mono text-[0.7rem] uppercase tracking-[0.14em] text-ink-faint">
                  {m.label}
                </p>
                <p className="nums mt-0.5 font-display text-2xl font-medium leading-tight text-ink">
                  {m.value}
                </p>
                <p className="text-xs text-ink-mute">{m.sub}</p>
              </div>
            ))}
          </div>
        )}
      </DashboardCard>

      {donut && (
        <DashboardCard kicker={`All causes · ${PERIOD}`} title="Leading causes">
          <div className="relative h-[320px]">
            <Doughnut data={donut.chart} options={donutOptions} />
            <div className="pointer-events-none absolute inset-x-0 top-[38%] flex -translate-y-1/2 flex-col items-center">
              <span className="nums font-display text-2xl font-medium leading-none text-ink">
                {donut.total >= 1_000_000 ? `${(donut.total / 1_000_000).toFixed(1)}M` : donut.total.toLocaleString()}
              </span>
              <span className="font-mono text-[0.65rem] uppercase tracking-[0.14em] text-ink-faint">
                total deaths
              </span>
            </div>
          </div>
        </DashboardCard>
      )}
    </div>
  );
};
