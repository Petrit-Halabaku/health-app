import axios from 'axios';
import { CDC_API_URL } from '../config/constants';
import { CAUSES_OF_DEATH } from '../config/cdcConfig';
import { processCDCData } from '../utils/cdcDataProcessor';
import type { CDCDataPoint, CDCRawData } from '../types/cdc';

export const fetchCDCData = async (): Promise<CDCDataPoint[]> => {
  try {
    const response = await axios.get<CDCRawData[]>(CDC_API_URL, {
      params: {
        $limit: 5000,
        $order: 'year DESC'
      }
    });

    if (!response.data || !Array.isArray(response.data)) {
      throw new Error('Invalid data format received from CDC API');
    }

    return processCDCData(response.data);
  } catch (error) {
    if (axios.isAxiosError(error)) {
      if (error.response?.status === 429) {
        throw new Error('Rate limit exceeded. Please try again later.');
      }
      throw new Error(`CDC API Error: ${error.message}`);
    }
    throw new Error('Failed to fetch CDC mortality data');
  }
};

export const filterData = (
  data: CDCDataPoint[],
  selectedYear: string,
  selectedCause: string,
): CDCDataPoint[] => {
  const years = data.filter(row => !selectedYear || row.year === selectedYear);
  if (!selectedCause) return years;
  return years.flatMap(row => {
    const count = row.counts[selectedCause];
    return count === undefined ? [] : [{ ...row, counts: { [selectedCause]: count } }];
  });
};

export const getAllYears = (data: CDCDataPoint[]): string[] => {
  const years = [...new Set(data.map(item => item.year))];
  return years.sort((a, b) => b.localeCompare(a));
};

export const getAllCauses = (): string[] => [...CAUSES_OF_DEATH];
