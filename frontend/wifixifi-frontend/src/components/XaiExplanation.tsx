// Filename: src/components/XaiExplanation.tsx
// (Final version with "zoomed-in" axis)

import React from 'react';
import { useGlobalState } from '../context/GlobalState';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const XaiExplanation: React.FC = () => {
  const { state } = useGlobalState();
  const explanation = state.faultDetails?.xaiExplanation;

  if (!explanation || explanation.evidence.length === 0) {
    return <div>No explanation available.</div>;
  }

  // Sort the evidence by weight to keep the chart organized.
  const sortedEvidence = [...explanation.evidence].sort((a, b) => b.weight - a.weight);

  return (
    <div className="xai-chart-container">
      <h4>Diagnosis: <strong>{explanation.diagnosis}</strong></h4>
      <p>The chart below shows the factors that influenced this diagnosis, from most to least important.</p>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart
          layout="vertical"
          data={sortedEvidence} // Use the original sorted data
          margin={{ top: 5, right: 40, left: 150, bottom: 5 }}
        >
          <CartesianGrid strokeDasharray="3 3" />

          {/* --- THIS IS THE FIX --- */}
          <XAxis
            type="number"
            // Set the domain to the exact min and max of the data to "zoom in"
            domain={['dataMin', 'dataMax']}
            // Format the tiny numbers on the axis to be readable
            tickFormatter={(tick) => tick.toExponential(1)}
          />
          <YAxis type="category" dataKey="feature" width={150} tick={{ fontSize: 12 }} />

          <Tooltip
            formatter={(value: number) => [
              // Show the precise original weight in the tooltip
              value.toFixed(8),
              'Influence'
            ]}
            cursor={{ fill: 'rgba(206, 206, 206, 0.2)' }}
          />

          {/* Use the original 'weight' dataKey */}
          <Bar dataKey="weight">
            {sortedEvidence.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.type === 'support' ? '#e74c3c' : '#2ecc71'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default XaiExplanation;