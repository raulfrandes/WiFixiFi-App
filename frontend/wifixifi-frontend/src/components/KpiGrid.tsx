// Filename: src/components/KpiGrid.tsx
// (Updated to use KpiStatCard)

import React from 'react';
import { useGlobalState } from '../context/GlobalState';
import KpiStatCard from './KpiStatCard'; // Import the stat card

const KpiGrid: React.FC = () => {
  const { state } = useGlobalState();

  console.log('KpiGrid is rendering with this data:', state.kpiData);

  // Add the metadata required by KpiStatCard (unit, color)
  const kpis: {
    title: string;
    dataKey: any;
    unit: string;
    color: string;
  }[] = [
    { title: 'Latency', dataKey: 'Latency', unit: 'ms', color: '#3498db' },
    { title: 'Throughput', dataKey: 'Throughput', unit: 'Mbps', color: '#2ecc71' },
    { title: 'Signal Strength', dataKey: 'SignalStrength', unit: 'dBm', color: '#9b59b6' },
    { title: 'Packet Loss', dataKey: 'PacketLoss', unit: '%', color: '#e74c3c' },
    { title: 'Jitter', dataKey: 'Jitter', unit: 'ms', color: '#f1c40f' },
    { title: 'Bandwidth Utilization', dataKey: 'BandwidthUtil', unit: '%', color: '#1abc9c' },
    { title: 'SNR', dataKey: 'SNR', unit: 'dB', color: '#e67e22' },
    { title: 'Retransmissions', dataKey: 'Retransmissions', unit: '%', color: '#7f8c8d' },
    { title: 'Channel Density', dataKey: 'ChannelDensity', unit: '%', color: '#34495e' },
  ];

  if (state.kpiData.length === 0) {
    return <p>Initializing live monitoring dashboard...</p>;
  }

  return (
    <div className="kpi-grid">
      {kpis.map((kpi) => (
        // Render the KpiStatCard instead of the old KpiChart
        <KpiStatCard
          key={kpi.dataKey}
          title={kpi.title}
          data={state.kpiData}
          dataKey={kpi.dataKey}
          unit={kpi.unit}
          color={kpi.color}
        />
      ))}
    </div>
  );
};

export default KpiGrid;