// Filename: src/components/KpiStatCard.tsx
// (Final Corrected Version)

import React from 'react';
import { Box, Typography } from '@mui/material';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import CountUp from 'react-countup';
import type { KpiDataPoint } from '../context/mockData';

interface Props {
  title: string;
  data: KpiDataPoint[];
  dataKey: keyof Omit<KpiDataPoint, 'name'>;
  color: string;
  unit: string;
}

const KpiStatCard: React.FC<Props> = ({ title, data, dataKey, color, unit }) => {
  const latestValue = data.length > 0 ? data[data.length - 1][dataKey] : 0;

  // A helper function to format the timestamp, so we don't repeat code.
  const formatTime = (unixTime: number) => {
    const date = new Date(unixTime);
    return `${date.getHours()}:${date.getMinutes().toString().padStart(2, '0')}:${date.getSeconds().toString().padStart(2, '0')}`;
  };

  return (
    <Box
      sx={{
        bgcolor: 'white',
        p: '24px',
        borderRadius: '20px',
        boxShadow: '0 4px_20px rgba(0,0,0,0.05)',
        border: '1px solid #e2e8f0',
        display: 'flex',
        flexDirection: 'column',
        height: '280px',
      }}
    >
      {/* Top section with title and value */}
      <Box sx={{ textAlign: 'left', mb: 2 }}>
        <Typography sx={{ fontWeight: 500, color: '#6b7280' }}>
          {title}
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
          <Typography component="span" sx={{ fontWeight: 800, fontSize: '2.5rem', color: '#111827' }}>
            <CountUp end={Number(latestValue)} duration={1.5} separator="," decimals={dataKey === 'Jitter' ? 2 : 0} />
          </Typography>
          <Typography component="span" sx={{ fontSize: '1.1rem', fontWeight: 600, color: '#6b7280' }}>
            {unit}
          </Typography>
        </Box>
      </Box>

      {/* Chart section */}
      <Box sx={{ flexGrow: 1, width: '100%', ml: '-24px' }}>
        <ResponsiveContainer>
          <LineChart data={data} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
            <XAxis
              dataKey="timestamp"
              type="number"
              domain={['dataMin', 'dataMax']}
              tickFormatter={formatTime}
              tick={{ fontSize: 10 }}
              stroke="#9e9e9e"
              // --- FIX #1: Explicitly set the number of ticks to show ---
              tickCount={10} 
            />
            <YAxis tick={{ fontSize: 10 }} stroke="#9e9e9e" domain={dataKey === 'SignalStrength' ? [-100, -20] : undefined} />
            <Tooltip
              // --- FIX #2: Add a formatter for the tooltip's label ---
              labelFormatter={formatTime}
              contentStyle={{
                backgroundColor: 'rgba(255, 255, 255, 0.9)',
                backdropFilter: 'blur(5px)',
                border: '1px solid #ddd',
                borderRadius: '8px',
                boxShadow: '0 2px 10px rgba(0,0,0,0.1)'
              }}
            />
            <Line
              type="monotone"
              dataKey={dataKey}
              stroke={color}
              strokeWidth={3}
              dot={false}
              name={title}
            />
          </LineChart>
        </ResponsiveContainer>
      </Box>
    </Box>
  );
};

export default KpiStatCard;