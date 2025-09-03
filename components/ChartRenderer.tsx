import React, { useState, useCallback } from 'react';
import { 
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, 
    PieChart, Pie, Cell, LineChart, Line, ScatterChart, Scatter, Sector 
} from 'recharts';
import type { ChartConfig, DataRow } from '../types';
import { ChartType } from '../types';

interface ChartRendererProps {
  config: ChartConfig;
  data: DataRow[];
}

const COLORS = ['#2563eb', '#4f46e5', '#16a34a', '#f97316', '#db2777', '#0ea5e9'];

// A more detailed tooltip for bar, line, and scatter charts
const ContextualTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    // The full data object for the hovered point
    const dataPoint = payload[0].payload;
    
    return (
      <div className="bg-surface p-3 border border-border-color rounded-lg shadow-lifted text-sm text-text-primary transition-all duration-200">
        <p className="label font-bold text-base mb-2 border-b border-border-color pb-1">{`${label}`}</p>
        
        <div className="space-y-1 mt-2">
          {/* Display all key-value pairs from the data point */}
          {Object.entries(dataPoint).map(([key, value]) => {
            // Don't show non-primitive values in the tooltip
            if (typeof value === 'object' && value !== null) return null;

            const formattedValue = typeof value === 'number' ? value.toLocaleString() : String(value);
            const isPrimaryMetric = payload.some((p: any) => p.dataKey === key || p.name === key);
            
            return (
              <div key={key} className={`flex justify-between items-center ${isPrimaryMetric ? 'font-semibold text-primary' : 'text-text-secondary'}`}>
                <span className="capitalize mr-4">{key.replace(/_/g, ' ')}:</span>
                <span className="font-mono text-right">{formattedValue}</span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }
  return null;
};

// A specific tooltip for pie charts
const PieTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0];
    const name = data.name;
    const value = data.value;
    const percent = (data.percent * 100).toFixed(2);

    return (
      <div className="bg-surface p-3 border border-border-color rounded-lg shadow-lifted text-sm">
        <p className="font-bold text-text-primary">{name}</p>
        <p style={{ color: data.payload.fill }} className="mt-1 font-semibold">
          {value.toLocaleString()} ({percent}%)
        </p>
      </div>
    );
  }
  return null;
}

// Fix: Destructure 'data' from props to make it available in the component scope.
const StatCard: React.FC<{config: ChartConfig, data: DataRow[]}> = ({ config, data }) => {
    // The parent component will wrap this in the card styling
    const value = config.dataKey && data.length > 0 ? (data[0] as any).value : 0;
    return (
        <div className="flex flex-col justify-center items-center h-full text-center p-6">
            <h3 className="text-lg font-semibold text-text-primary">{config.title}</h3>
            <p className="text-5xl font-bold text-primary my-4">{Number(value).toLocaleString()}</p>
            <p className="text-sm text-text-secondary max-w-xs mx-auto">{config.explanation}</p>
        </div>
    );
};

const renderActiveShape = (config: ChartConfig) => (props: any) => {
  const RADIAN = Math.PI / 180;
  const { cx, cy, midAngle, innerRadius, outerRadius, startAngle, endAngle, fill, payload, percent, value } = props;
  const sin = Math.sin(-RADIAN * midAngle);
  const cos = Math.cos(-RADIAN * midAngle);
  const sx = cx + (outerRadius + 10) * cos;
  const sy = cy + (outerRadius + 10) * sin;
  const mx = cx + (outerRadius + 30) * cos;
  const my = cy + (outerRadius + 30) * sin;
  const ex = mx + (cos >= 0 ? 1 : -1) * 22;
  const ey = my;
  const textAnchor = cos >= 0 ? 'start' : 'end';

  return (
    <g>
      <text x={cx} y={cy} dy={8} textAnchor="middle" fill={fill} className="font-semibold text-sm">
        {payload[config.nameKey!]}
      </text>
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius}
        outerRadius={outerRadius}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
      />
      <Sector
        cx={cx}
        cy={cy}
        startAngle={startAngle}
        endAngle={endAngle}
        innerRadius={outerRadius + 6}
        outerRadius={outerRadius + 10}
        fill={fill}
      />
      <path d={`M${sx},${sy}L${mx},${my}L${ex},${ey}`} stroke={fill} fill="none" />
      <circle cx={ex} cy={ey} r={2} fill={fill} stroke="none" />
      <text x={ex + (cos >= 0 ? 1 : -1) * 12} y={ey} textAnchor={textAnchor} fill="#333" className="text-xs">{`Value: ${value.toLocaleString()}`}</text>
      <text x={ex + (cos >= 0 ? 1 : -1) * 12} y={ey} dy={18} textAnchor={textAnchor} fill="#999" className="text-xs">
        {`(${(percent * 100).toFixed(2)}%)`}
      </text>
    </g>
  );
};


export const ChartRenderer: React.FC<ChartRendererProps> = ({ config, data }) => {
  // --- State for Pie Chart interactivity ---
  const [activeIndex, setActiveIndex] = useState(0);
  const [hiddenSlices, setHiddenSlices] = useState<string[]>([]);

  // --- State for Bar, Line, Scatter Chart series visibility ---
  const [hiddenSeries, setHiddenSeries] = useState<string[]>([]);

  // --- Handlers for Pie Chart ---
  const onPieEnter = useCallback((_: any, index: number) => {
    setActiveIndex(index);
  }, [setActiveIndex]);

  const handlePieLegendClick = useCallback((payload: any) => {
    const name = payload.value;
    setHiddenSlices(prevHidden => {
      if (prevHidden.includes(name)) {
        return prevHidden.filter(item => item !== name);
      } else {
        return [...prevHidden, name];
      }
    });
  }, []);

  const renderPieLegendText = (value: string) => {
    const isHidden = hiddenSlices.includes(value);
    return (
      <span style={{ 
        color: isHidden ? '#a0aec0' : 'inherit',
        textDecoration: isHidden ? 'line-through' : 'none',
        cursor: 'pointer'
      }}>
        {value}
      </span>
    );
  };
    
  // --- Handlers for Bar, Line, Scatter Charts ---
  const handleSeriesLegendClick = useCallback((payload: any) => {
    const name = payload.value; // The name of the series from the legend item
    setHiddenSeries(prevHidden => {
      if (prevHidden.includes(name)) {
        return prevHidden.filter(item => item !== name);
      } else {
        return [...prevHidden, name];
      }
    });
  }, []);
  
  const renderSeriesLegendText = (value: string) => {
    const isHidden = hiddenSeries.includes(value);
    return (
      <span style={{
        color: isHidden ? '#a0aec0' : 'inherit',
        textDecoration: isHidden ? 'line-through' : 'none',
        cursor: 'pointer'
      }}>
        {value}
      </span>
    );
  };

  const PieComponent = Pie as any;

  // Dynamically angle labels on bar/line charts for readability with many data points
  const MIN_ITEMS_FOR_ANGLE = 8;
  const shouldAngleLabels = data.length > MIN_ITEMS_FOR_ANGLE && (config.chartType === ChartType.BAR || config.chartType === ChartType.LINE);
  
  const xAxisProps = {
      dataKey: config.xAxisKey,
      tick: { fontSize: 12, fill: '#64748b' },
      angle: shouldAngleLabels ? -45 : 0,
      // FIX: Explicitly cast textAnchor to the correct literal type to prevent TypeScript from inferring it as a generic 'string'.
      textAnchor: (shouldAngleLabels ? 'end' : 'middle') as 'end' | 'middle',
      interval: 0,
      height: shouldAngleLabels ? 70 : 30,
      stroke: '#e2e8f0'
  };
  
  const yAxisProps = {
      tick: { fontSize: 12, fill: '#64748b' },
      tickFormatter: (value: any) => typeof value === 'number' ? value.toLocaleString() : value,
      stroke: '#e2e8f0'
  }

  const chartMargin = { 
      top: 5, 
      right: 20, 
      left: 10, 
      bottom: shouldAngleLabels ? 50 : 5 
  };

  // Common style for Bar, Line, and Scatter chart legends to make them distinct
  const distinctLegendStyle = {
    borderTop: '1px solid #e2e8f0', // border-color
    paddingTop: '16px',
    marginTop: '16px'
  };


  const renderChart = () => {
    switch (config.chartType) {
      case ChartType.STAT:
          return <StatCard config={config} data={data}/>;

      case ChartType.BAR:
        const barKey = config.yAxisKey || config.aggregationKey;
        return (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data} margin={chartMargin}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis {...xAxisProps} />
              <YAxis {...yAxisProps} />
              <Tooltip content={<ContextualTooltip />} cursor={{ fill: 'rgba(241, 245, 249, 0.8)' }} />
              <Legend 
                wrapperStyle={distinctLegendStyle}
                onClick={handleSeriesLegendClick}
                formatter={renderSeriesLegendText}
              />
              {barKey && !hiddenSeries.includes(barKey) && (
                <Bar dataKey={barKey} fill={COLORS[0]} radius={[4, 4, 0, 0]} />
              )}
            </BarChart>
          </ResponsiveContainer>
        );
      
      case ChartType.LINE:
        const lineKey = config.yAxisKey || config.aggregationKey;
        return (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={data} margin={chartMargin}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
              <XAxis {...xAxisProps} />
              <YAxis {...yAxisProps} />
              <Tooltip content={<ContextualTooltip />}/>
              <Legend 
                wrapperStyle={distinctLegendStyle} 
                onClick={handleSeriesLegendClick}
                formatter={renderSeriesLegendText}
              />
              {lineKey && !hiddenSeries.includes(lineKey) && (
                <Line type="monotone" dataKey={lineKey} stroke={COLORS[1]} strokeWidth={2} activeDot={{ r: 8, strokeWidth: 2, fill: '#fff', stroke: COLORS[1] }} dot={{stroke: COLORS[1], strokeWidth: 1, r: 4, fill: '#fff'}}/>
              )}
            </LineChart>
          </ResponsiveContainer>
        );

      case ChartType.PIE:
        if (!config.dataKey || !config.nameKey) return <div className="text-red-500 p-6">Pie chart is missing dataKey or nameKey configuration.</div>;
        
        const visibleData = data.filter(entry => !hiddenSlices.includes(entry[config.nameKey!] as string));
        
        const handlePieSliceEnter = (_: any, index: number) => {
          const name = visibleData[index][config.nameKey!];
          const originalIndex = data.findIndex(d => d[config.nameKey!] === name);
          setActiveIndex(originalIndex);
        };
        
        const activeItemName = data[activeIndex]?.[config.nameKey!];
        const activeIndexInVisibleData = activeItemName !== undefined 
            ? visibleData.findIndex(d => d[config.nameKey!] === activeItemName)
            : -1;

        return (
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Tooltip content={<PieTooltip />}/>
              <PieComponent
                activeIndex={activeIndexInVisibleData}
                activeShape={renderActiveShape(config)}
                data={visibleData}
                dataKey={config.dataKey} 
                nameKey={config.nameKey} 
                cx="50%" 
                cy="50%" 
                innerRadius={60}
                outerRadius={80}
                fill="#8884d8"
                onMouseEnter={handlePieSliceEnter}
              >
                {visibleData.map(entry => {
                  const originalIndex = data.findIndex(d => d[config.nameKey!] === entry[config.nameKey!]);
                  return <Cell key={`cell-${originalIndex}`} fill={COLORS[originalIndex % COLORS.length]} />;
                })}
              </PieComponent>
              <Legend 
                onClick={handlePieLegendClick} 
                formatter={renderPieLegendText}
                onMouseEnter={(_, i) => onPieEnter(null, i as number)}
              />
            </PieChart>
          </ResponsiveContainer>
        );
        
      case ChartType.SCATTER:
        const scatterName = "Data points";
        return (
          <ResponsiveContainer width="100%" height={300}>
            <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20, }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
              <XAxis type="category" dataKey={config.xAxisKey} name={config.xAxisKey} {...xAxisProps}/>
              <YAxis type="number" dataKey={config.yAxisKey} name={config.yAxisKey} {...yAxisProps}/>
              <Tooltip content={<ContextualTooltip />} cursor={{ strokeDasharray: '3 3' }} />
              <Legend 
                wrapperStyle={distinctLegendStyle} 
                onClick={handleSeriesLegendClick}
                formatter={renderSeriesLegendText}
              />
              {!hiddenSeries.includes(scatterName) && (
                 <Scatter name={scatterName} data={data} fill={COLORS[3]} />
              )}
            </ScatterChart>
          </ResponsiveContainer>
        );

      default:
        return <div className="text-red-500 p-6">Unsupported chart type: {config.chartType}</div>;
    }
  };

  return (
    <div className="bg-surface p-6 rounded-2xl shadow-subtle border border-border-color transition-shadow duration-300 hover:shadow-lifted flex flex-col h-full">
      {config.chartType !== 'STAT' && 
        <div className="flex-shrink-0">
            <h3 className="text-lg font-semibold text-text-primary mb-1">{config.title}</h3>
            <p className="text-sm text-text-secondary mb-4">{config.explanation}</p>
        </div>
      }
      <div className="flex-grow">
          {renderChart()}
      </div>
    </div>
  );
};