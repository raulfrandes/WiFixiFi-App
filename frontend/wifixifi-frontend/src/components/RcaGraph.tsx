// Filename: src/components/RcaGraph.tsx
// (Final version with manual circular layout)

import React, { useMemo } from 'react';
import ReactFlow, { Background, Controls, MiniMap, Node, Edge } from 'reactflow';
import 'reactflow/dist/style.css';
import { useGlobalState } from '../context/GlobalState';
import GraphLegend from './GraphLegend';

// This function now calculates a circular layout manually.
const getLayoutedElements = (nodes: Node[], edges: Edge[], rootId: string | null): { nodes: Node[], edges: Edge[] } => {
  if (!rootId || nodes.length === 0) {
    return { nodes, edges };
  }

  const rootNode = nodes.find(n => n.id === rootId);
  const spokeNodes = nodes.filter(n => n.id !== rootId);

  if (!rootNode) return { nodes, edges };

  const radius = 250; // The radius of the circle
  const centerX = 200; // Center the graph horizontally
  const centerY = 100; // Center the graph vertically

  // Place the root cause node in the center
  rootNode.position = { x: centerX, y: centerY };

  // Arrange all other nodes in a circle around the root
  spokeNodes.forEach((node, index) => {
    const angle = (index / spokeNodes.length) * 2 * Math.PI;
    node.position = {
      x: centerX + radius * Math.cos(angle),
      y: centerY + radius * Math.sin(angle),
    };
  });

  return { nodes: [rootNode, ...spokeNodes], edges };
};

const RcaGraph: React.FC = () => {
  const { state } = useGlobalState();
  const graphData = state.faultDetails?.rcaGraph;

  // We now pass the rootCauseNodeId to our layout function
  const layoutedElements = useMemo(() => {
    if (!graphData || graphData.nodes.length === 0) return { nodes: [], edges: [] };
    return getLayoutedElements(graphData.nodes, graphData.edges, graphData.rootCauseNodeId);
  }, [graphData]);

  if (!graphData || layoutedElements.nodes.length === 0) {
    return <div>No graph data available to display.</div>;
  }

  return (
    <div style={{ height: '500px', width: '100%', position: 'relative' }}>
      <GraphLegend />
      <p style={{ textAlign: 'center', margin: '0 0 1rem', fontSize: '0.9rem', color: '#333' }}>
        This causal graph shows the factors contributing to the fault, based on their SHAP values.
      </p>
      <ReactFlow
        nodes={layoutedElements.nodes}
        edges={layoutedElements.edges}
        fitView
        nodesDraggable={false} // Disable dragging for a clean static layout
      >
        <Background />
        <Controls showInteractive={false} />
        <MiniMap nodeStrokeWidth={3} />
      </ReactFlow>
    </div>
  );
};

export default RcaGraph;