import React from 'react';
import type { DashboardConfig, DataRow, ChartConfig, KpiSuggestion } from '../types';
import { ChartRenderer } from './ChartRenderer';
import { InfoIcon, TargetIcon } from './icons';

interface DashboardProps {
  config: DashboardConfig;
  data: DataRow[];
  kpis: KpiSuggestion[] | null;
}

const processDataForChart = (rawData: DataRow[], chartConfig: ChartConfig): DataRow[] => {
    // STAT chart produces a single value and has its own aggregation logic.
    if (chartConfig.chartType === 'STAT') {
        // For COUNT, we count all rows. No dataKey is needed.
        if (chartConfig.aggregation === 'COUNT') {
            return [{ value: rawData.length }];
        }
        
        const key = chartConfig.dataKey;
        // For SUM or AVERAGE, a dataKey is required.
        if (!key) {
            // Default to counting rows if no key is provided for a STAT chart.
            return [{ value: rawData.length }];
        }

        const values = rawData.map(row => Number(row[key])).filter(v => !isNaN(v));
        if (values.length === 0) return [{ value: 0 }];
        
        switch(chartConfig.aggregation) {
            case 'SUM': 
                return [{ value: values.reduce((a, b) => a + b, 0) }];
            case 'AVERAGE': 
                return [{ value: values.reduce((a, b) => a + b, 0) / (values.length || 1) }];
            default: 
                // A reasonable default for a STAT with a numeric column is SUM.
                return [{ value: values.reduce((a, b) => a + b, 0) }];
        }
    }

    // --- Aggregation logic for other chart types (BAR, LINE, PIE, etc.) ---

    // Determine the primary key for grouping data.
    const groupKey = chartConfig.chartType === 'PIE' ? chartConfig.nameKey : chartConfig.xAxisKey;
    
    // If no aggregation is requested via config or there's no key to group by, return raw data.
    // This supports charts on pre-aggregated data.
    if (!chartConfig.aggregation || !groupKey) {
        return rawData;
    }
    
    const valueAggregationKey = chartConfig.aggregationKey;
    // For SUM or AVERAGE, we must have a column to aggregate on.
    if ((chartConfig.aggregation === 'SUM' || chartConfig.aggregation === 'AVERAGE') && !valueAggregationKey) {
        console.warn(`Chart "${chartConfig.title}" requires an aggregationKey for SUM/AVERAGE aggregation.`);
        return []; // Return empty data to prevent chart errors.
    }

    const groupedData = rawData.reduce((acc, row) => {
        const group = row[groupKey];
        if (group === undefined || group === null) return acc;
        
        if (!acc[group]) {
            acc[group] = [];
        }

        // For COUNT, we just need to count instances. For SUM/AVG, we need the actual value from the specified column.
        const value = valueAggregationKey ? Number(row[valueAggregationKey]) : 1;
        if (!isNaN(value)) {
            acc[group].push(value);
        }
        return acc;
    }, {} as Record<string, number[]>);

    // Determine the name of the output value column that the chart component expects.
    const outputValueKey = chartConfig.chartType === 'PIE' 
        ? chartConfig.dataKey 
        : (chartConfig.yAxisKey || chartConfig.aggregationKey);

    if (!outputValueKey) {
        console.warn(`Chart "${chartConfig.title}" is missing an output value key (e.g., yAxisKey or dataKey).`);
        return [];
    }

    return Object.entries(groupedData).map(([groupName, values]) => {
        let aggregatedValue: number;
        switch (chartConfig.aggregation) {
            case 'SUM':
                aggregatedValue = values.reduce((sum, current) => sum + current, 0);
                break;
            case 'COUNT':
                aggregatedValue = values.length;
                break;
            case 'AVERAGE':
                aggregatedValue = values.length > 0 ? values.reduce((sum, current) => sum + current, 0) / values.length : 0;
                break;
            default:
                aggregatedValue = 0;
        }
        return {
            [groupKey]: groupName,
            [outputValueKey]: aggregatedValue,
        };
    });
};

export const Dashboard: React.FC<DashboardProps> = ({ config, data, kpis }) => {
  return (
    <div className="space-y-8">
      <div className="bg-surface p-6 rounded-2xl shadow-subtle border border-border-color">
        <div className="flex items-center mb-4">
          <InfoIcon className="w-7 h-7 text-secondary mr-3 flex-shrink-0" />
          <h2 className="text-2xl font-bold text-text-primary">AI Summary</h2>
        </div>
        <div className="prose prose-lg max-w-none text-text-secondary" dangerouslySetInnerHTML={{__html: config.summary.replace(/\n/g, '<br />')}} />
      </div>

      {kpis && kpis.length > 0 && (
        <div>
           <h2 className="text-2xl font-bold text-text-primary mb-4">Suggested KPIs</h2>
           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {kpis.map((kpi, index) => (
              <div key={index} className="bg-surface border border-border-color p-5 rounded-xl shadow-subtle hover:shadow-md transition-shadow duration-300">
                <div className="flex items-start mb-2">
                  <div className="p-2 bg-indigo-100 rounded-lg mr-4">
                    <TargetIcon className="w-6 h-6 text-secondary flex-shrink-0" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-text-primary leading-tight">{kpi.name}</h3>
                    <p className="text-sm text-text-secondary mt-1">
                      {kpi.explanation}
                    </p>
                  </div>
                </div>
                 <p className="text-sm text-text-secondary bg-gray-50 p-2 rounded-md border border-border-color mt-3">
                  <span className="font-semibold">Calculation:</span> <code className="text-xs">{kpi.calculation}</code>
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <h2 className="text-2xl font-bold text-text-primary mb-4">Data Visualizations</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {config.charts.map((chartConfig, index) => {
              const chartData = processDataForChart(data, chartConfig);
              return <ChartRenderer key={index} config={chartConfig} data={chartData} />
          })}
        </div>
      </div>
    </div>
  );
};