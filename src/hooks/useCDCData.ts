import { useState, useEffect } from 'react';
import { fetchCDCData } from '../services/cdcApi';
import type { CDCDataPoint } from '../types/cdc';

export const useCDCData = () => {
  const [data, setData] = useState<CDCDataPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const result = await fetchCDCData();
        setData(result);
        setLoading(false);
      } catch {
        setError('Failed to load mortality data');
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // This dataset is a national series without state-level breakdowns.
  const states: string[] = [];
  const years = [...new Set(data.map(item => item.year))].sort();
  const causes = [...new Set(data.flatMap(item => Object.keys(item.counts)))].sort();

  return {
    data,
    loading,
    error,
    states,
    years,
    causes
  };
};
