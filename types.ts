
export type DataRow = Record<string, string | number>;

export enum ChartType {
  BAR = 'BAR',
  PIE = 'PIE',
  LINE = 'LINE',
  SCATTER = 'SCATTER',
  STAT = 'STAT',
}

export interface ChartConfig {
  title: string;
  chartType: ChartType;
  xAxisKey?: string;
  yAxisKey?: string;
  dataKey?: string;
  nameKey?: string;
  explanation: string;
  aggregation?: 'SUM' | 'COUNT' | 'AVERAGE';
  aggregationKey?: string;
}

export interface DashboardConfig {
  summary: string;
  charts: ChartConfig[];
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export interface KpiSuggestion {
  name: string;
  calculation: string;
  explanation: string;
}
