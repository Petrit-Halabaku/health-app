import React from 'react';
import { DashboardCard } from './DashboardCard';
import { PERIOD } from '../config/cdcConfig';
import { comparisonCauses, seasonalAverages } from '../utils/mortality';
import type { CDCDataPoint } from '../types/cdc';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { colorForKey, withAlpha } from '../design/tokens';
import { applyChartTheme } from '../design/chartTheme';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Title, Tooltip, Legend);
applyChartTheme();

interface MonthlyTrendsProps {
  data: CDCDataPoint[];
  selectedCauses: string[];
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const MonthlyTrends: React.FC<MonthlyTrendsProps> = ({ data, selectedCauses }) => {
  const chartData = React.useMemo(() => ({
    labels: MONTHS,
    datasets: comparisonCauses(selectedCauses).map((cause) => {
      const color = colorForKey(cause);
      return {
        label: cause,
        data: seasonalAverages(data, cause),
        borderColor: color,
        backgroundColor: withAlpha(color, 0.1),
        fill: true,
        tension: 0.42,
        borderWidth: 2,
        pointRadius: 0,
        pointHoverRadius: 5,
        pointBackgroundColor: color,
      };
    }),
  }), [data, selectedCauses]);

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index' as const, intersect: false },
    plugins: {
      legend: { position: 'bottom' as const, align: 'start' as const },
      title: { display: false },
      tooltip: {
        callbacks: {
          label: (context: { dataset: { label?: string }; parsed: { y: number } }) =>
            `${context.dataset.label}: ${context.parsed.y.toLocaleString()} deaths`,
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        title: { display: true, text: 'Avg. deaths per month', color: '#8B939B', font: { size: 11 } },
        ticks: { callback: (value: string | number) => Number(value).toLocaleString() },
      },
      x: { grid: { display: false } },
    },
  };

  return (
    <DashboardCard kicker={`Monthly averages · ${PERIOD}`} title="Seasonal patterns">
      <div className="h-[360px]">
        {chartData.datasets.some(series => series.data.some(value => value !== null)) ? (
          <Line data={chartData} options={options} />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-ink-faint">
            No monthly data available
          </div>
        )}
      </div>
      <p className="mt-4 max-w-prose text-sm text-ink-mute">
        Each point shows the average death count for that calendar month across reporting years.
        Gaps indicate missing data.
      </p>
    </DashboardCard>
  );
};
