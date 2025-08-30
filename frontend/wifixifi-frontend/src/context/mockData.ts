// Filename: src/context/mockData.ts
// (Corrected Type Definition)

import type { Node, Edge } from 'reactflow';

export interface KpiDataPoint {
  timestamp: number; // Use a number for the raw timestamp
  Latency: number;
  Throughput: number;
  SignalStrength: number;
  PacketLoss: number;
  Jitter: number;
  BandwidthUtil: number;
  SNR: number;
  Retransmissions: number;
  ChannelDensity: number;
}

export interface XaiEvidence {
  feature: string;
  weight: number;
  type: 'support' | 'oppose';
}

export interface ShapImpact {
  node_name: string;
  shap_value: number;
}

export interface RcaExplanation {
  base_value: number;
  node_impacts: ShapImpact[];
}

// --- THIS IS THE FIX ---
// We explicitly define that faultExplanation is an array of [string, number] tuples.
export interface BackendDiagnosisAlert {
  diagnosisId: number;
  timestamp: string;
  userId: string;
  predictedFault: string;
  confidence: number;
  rootCause: string;
  recommendedAction: string;
  faultExplanation: [string, number][]; // Corrected from Record<string, number> or any
  rcaExplanation: RcaExplanation;
  actionParameters: Record<string, any>;
  kpiRecords: any[];
}

export interface DiagnosticReport {
  diagnosisId: number;
  faultType: string;
  kpiData: KpiDataPoint[];
  xaiExplanation: {
    diagnosis: string;
    evidence: XaiEvidence[];
  };
  rcaGraph: {
    nodes: Node[];
    edges: Edge[];
    rootCauseNodeId: string;
    rootCauseText: string;

  };
  healingRecommendation: {
    action: string;
    reason: string;
    canExecute: boolean;
    actionParameters: Record<string, any>;
    // --- ADD THESE THREE LINES ---
    icon: string;
    title: string;
    description: string;
  };
}

// Keep your mock data exports if you still need them for other tests
export const mockDataNormal: KpiDataPoint[] = [
    { timestamp: 1732414, Latency: 22, Throughput: 89, SignalStrength: -45, PacketLoss: 0, Jitter: 1, BandwidthUtil: 35, SNR: 40, Retransmissions: 0, ChannelDensity: 15 },
    // ... more mock data
];