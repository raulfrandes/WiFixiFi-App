// Filename: src/utils/dataMapper.ts
// (Updated to be more robust)

import type { Node, Edge } from 'reactflow';
import type { BackendDiagnosisAlert, DiagnosticReport, XaiEvidence, KpiDataPoint, RcaExplanation, ShapImpact } from '../context/mockData';

const actionDetailsMap: Record<string, { icon: string; title: string; description: string; }> = {
  Move_Closer_To_Router: {
    icon: '📶',
    title: 'Improve Your Signal',
    description: 'Your device seems to be too far from the router, or something is blocking the signal. Try moving closer to your Wi-Fi router for a more stable connection.',
  },
  Restart_Router: {
    icon: '🔄',
    title: 'Restart Your Router',
    description: 'A simple restart often resolves temporary glitches. Unplug your router from power, wait 30 seconds, and plug it back in. It may take a few minutes to fully reconnect.',
  },
  Change_WiFi_Channel: {
    icon: '📊',
    title: 'Change Wi-Fi Channel',
    description: 'Your current Wi-Fi channel is too crowded due to interference from other networks. Please log in to your router\'s administration page and switch to a less congested channel (e.g., 1, 6, or 11 for 2.4GHz).',
  },
  // Add other possible actions from your AI engine here
  default: {
    icon: '⚙️',
    title: 'Recommended Action',
    description: 'Please follow the recommended action to resolve the issue.',
  }
};

// This interface now includes ALL possible keys from both data formats as optional
export interface BackendKpiDataPoint {
  timestamp: number;
  // Format 1: snake_case with units (from real-time stream)
  latency_ms?: number;
  throughput_mbps?: number;
  signal_strength_dbm?: number;
  packet_loss_percent?: number;
  jitter_ms?: number;
  bandwidth_utilization_percent?: number;
  snr_db?: number;
  retransmission_rate_percent?: number;
  channel_density_percent?: number;
  // Format 2: simple lowercase (from diagnosis history)
  latency?: number;
  throughput?: number;
  signalStrength?: number;
  packetLoss?: number;
  jitter?: number;
  bandwidthUtil?: number;
  snr?: number;
  retransmissions?: number;
  channelDensity?: number;
  // Allow any other fields
  [key: string]: any;
}

/**
 * Maps a raw KPI data point from the backend to the format expected by the frontend charts.
 */
export const mapBackendKpiToFrontend = (backendData: BackendKpiDataPoint): KpiDataPoint => {
  
  // --- THIS IS THE FIX ---
  // Multiply the incoming timestamp by 1000 to convert it from seconds to milliseconds.
  const timestampInMs = backendData.timestamp * 1000;

  return {
    timestamp: timestampInMs,
    Latency: backendData.latency_ms || backendData.latency || 0,
    Throughput: backendData.throughput_mbps || backendData.throughput || 0,
    SignalStrength: backendData.signal_strength_dbm || backendData.signalStrength || 0,
    PacketLoss: backendData.packet_loss_percent || backendData.packetLoss || 0,
    Jitter: backendData.jitter_ms || backendData.jitter || 0,
    BandwidthUtil: backendData.bandwidth_utilization_percent || backendData.bandwidthUtil || 0,
    SNR: backendData.snr_db || backendData.snr || 0,
    Retransmissions: backendData.retransmission_rate_percent || backendData.retransmissions || 0,
    ChannelDensity: backendData.channel_density_percent || backendData.channelDensity || 0,
  };
};

const parseShapToGraphData = (rcaExplanation: RcaExplanation, rootCauseText: string): { nodes: Node[], edges: Edge[] } => {
  if (!rcaExplanation?.node_impacts) {
    return { nodes: [], edges: [] };
  }

  const allImpacts = rcaExplanation.node_impacts;

  // 1. Find the root cause data first to ensure it's never filtered out.
  const rootCauseImpact = allImpacts.find(i => i.node_name === rootCauseText);

  // If the root cause isn't in the list for some reason, we can't build the graph.
  if (!rootCauseImpact) return { nodes: [], edges: [] };

  // 2. Create the root cause node and place it in the center.
  const rootNode: Node = {
    id: rootCauseImpact.node_name,
    data: { label: `${rootCauseImpact.node_name}\n(Impact: ${rootCauseImpact.shap_value.toFixed(2)})` },
    position: { x: 250, y: 150 }, // A fixed center position
    style: {
      background: '#e74c3c',
      color: 'white',
      border: '2px solid #c0392b',
      width: 180,
      textAlign: 'center',
      whiteSpace: 'pre-wrap',
    },
  };

  // 3. Filter the REST of the nodes to find significant contributing factors.
  const faultTypes = ['degrade', 'interfere', 'loss', 'bottleneck', 'congestion', 'overlap', 'latency'];
  const contributingImpacts = allImpacts.filter(impact =>
    impact.node_name !== rootCauseText && // Exclude the root cause itself
    impact.shap_value !== 0 && // Exclude other zero-impact nodes
    !faultTypes.includes(impact.node_name.toLowerCase()) // Exclude fault types
  );

  const maxAbsShap = Math.max(...contributingImpacts.map(p => Math.abs(p.shap_value))) || 1;

  // 4. Create nodes for the contributing factors and arrange them in a circle.
  const contributingNodes: Node[] = contributingImpacts.map((impact, index) => {
    const impactScale = Math.abs(impact.shap_value) / maxAbsShap;
    const angle = (index / contributingImpacts.length) * 2 * Math.PI;
    const radius = 250;

    return {
      id: impact.node_name,
      data: { label: `${impact.node_name}\n(Impact: ${impact.shap_value.toFixed(2)})` },
      position: {
        x: rootNode.position.x + radius * Math.cos(angle),
        y: rootNode.position.y + radius * Math.sin(angle)
      },
      style: {
        background: `rgba(243, 156, 18, ${0.2 + impactScale * 0.8})`,
        color: 'black',
        border: `2px solid rgba(230, 126, 34, ${0.4 + impactScale * 0.6})`,
        width: 80 + (impactScale * 70),
        textAlign: 'center',
        whiteSpace: 'pre-wrap',
      },
    };
  });
  
  // 5. Create edges from the contributing factors to the root cause.
  const edges: Edge[] = contributingImpacts.map(impact => ({
      id: `e-${impact.node_name}-${rootCauseText}`,
      source: impact.node_name,
      target: rootCauseText,
      animated: true,
      style: { stroke: '#999', strokeWidth: 2 }
  }));
  
  return { nodes: [rootNode, ...contributingNodes], edges };
};

const faultNameMap: Record<string, string> = {
  bottleneck: 'Bandwidth Bottleneck',
  congestion: 'Network Congestion',
  degrade: 'Signal Degradation',
  interfere: 'Channel Interference',
  latency: 'High Latency',
  loss: 'Packet Loss',
  overlap: 'Channel Overlap',
  // Add other fault types from your AI engine here
  default: 'Unknown Fault',
};

const formatFeatureName = (feature: string): string => {
  try {
    const [metric, condition] = feature.split('_t-');
    const [time, operatorValue] = condition.split(' > ');
    const metricName = metric.replace(/_/g, ' ');
    
    // This is a simple interpretation, you can make it more detailed
    return `${metricName} was abnormal (${time}s ago)`;
  } catch (error) {
    // If the format is unexpected, just return the original string
    return feature;
  }
};

/**
 * Maps a raw Diagnosis Alert from the backend to the format expected by the frontend.
 */
export const mapBackendDiagnosisToFrontend = (backendAlert: BackendDiagnosisAlert): DiagnosticReport => {
  const mappedFaultName = faultNameMap[backendAlert.predictedFault.toLowerCase()] || faultNameMap['default'];

  const xaiEvidence: XaiEvidence[] = backendAlert.faultExplanation.map(([feature, weight]: [string, number]) => {
    return {
      feature: formatFeatureName(feature),
      weight: Math.abs(weight),
      type: weight > 0 ? 'support' : 'oppose',
    };
  });

  const { nodes, edges } = parseShapToGraphData(backendAlert.rcaExplanation, backendAlert.rootCause);

  const actionKey = backendAlert.recommendedAction || 'default';
  const actionDetails = actionDetailsMap[actionKey] || actionDetailsMap['default'];
  const healingRec = {
    action: backendAlert.recommendedAction,
    reason: `The root cause was identified as ${backendAlert.rootCause}. The recommended action is to ${backendAlert.recommendedAction.replace(/_/g, ' ')}.`,
    canExecute: backendAlert.recommendedAction.toLowerCase().includes('restart'), // Example heuristic
    actionParameters: backendAlert.actionParameters,
    // Add the rich details from our map
    ...actionDetails
  };

  const kpiRecords = Array.isArray(backendAlert.kpiRecords) ? backendAlert.kpiRecords : [];
  const mappedKpiData = kpiRecords.map(record => mapBackendKpiToFrontend(record as BackendKpiDataPoint));

  const report: DiagnosticReport = {
    diagnosisId: backendAlert.diagnosisId,
    faultType: mappedFaultName,
    kpiData: mappedKpiData,
    xaiExplanation: {
      diagnosis: mappedFaultName,
      evidence: xaiEvidence,
    },
    rcaGraph: {
      nodes,
      edges,
      rootCauseNodeId: backendAlert.rootCause,
      rootCauseText: backendAlert.rootCause,
    },
    healingRecommendation: healingRec,
  };

  return report;
};