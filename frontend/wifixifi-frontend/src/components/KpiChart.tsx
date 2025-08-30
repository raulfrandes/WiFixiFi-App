import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import type { KpiDataPoint } from '../context/mockData';

interface Props {
  title: string;
  data: KpiDataPoint[];
  dataKey: keyof Omit<KpiDataPoint, 'name'>;
}

const KpiChart: React.FC<Props> = ({ title, data, dataKey }) => {
  return (
    <div className="kpi-chart-wrapper">
      <h3>{title}</h3>
      <ResponsiveContainer width="100%" height={250}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="name" fontSize="0.8rem" />
          <YAxis domain={dataKey === 'SignalStrength' ? [-100, -20] : undefined} fontSize="0.8rem" />
          <Tooltip />
          <Legend />
          <Line type="monotone" dataKey={dataKey} name={title} stroke="#3498db" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default KpiChart;