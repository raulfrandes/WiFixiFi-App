// Filename: src/components/GraphLegend.tsx

import React from 'react';

const legendStyle: React.CSSProperties = {
  position: 'absolute',
  top: '35px',
  left: '5px',
  backgroundColor: 'rgba(255, 255, 255, 0.9)',
  padding: '10px 15px',
  borderRadius: '8px',
  border: '1px solid #eee',
  zIndex: 10,
  boxShadow: '0 2px 5px rgba(0,0,0,0.1)',
  fontSize: '14px',
};

const itemStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  marginBottom: '5px',
};

const colorBoxStyle: React.CSSProperties = {
  width: '18px',
  height: '18px',
  marginRight: '8px',
  borderRadius: '4px',
  border: '1px solid rgba(0,0,0,0.1)',
};


const GraphLegend: React.FC = () => {
  return (
    <div style={legendStyle}>
      <div style={itemStyle}>
        <div style={{ ...colorBoxStyle, backgroundColor: '#e74c3c' }} />
        <span>Root Cause</span>
      </div>
      <div style={itemStyle}>
        <div style={{ ...colorBoxStyle, background: 'linear-gradient(90deg, rgba(243,156,18,0.3) 0%, rgba(243,156,18,1) 100%)' }} />
        <span>Contributing Factor</span>
      </div>
       <p style={{ fontSize: '12px', margin: '8px 0 0', color: '#666' }}>
        Node size and color intensity show the factor's impact on the fault.
      </p>
    </div>
  );
};

export default GraphLegend;