import React, { useEffect, useRef } from 'react';
import { useGlobalState } from '../context/GlobalState';
import StatusPanel from '../components/StatusPanel';
import KpiGrid from '../components/KpiGrid';
import DiagnosticPanel from '../components/DiagnosticPanel';
import SignalRService from '../services/signalrservice';

const DashboardPage: React.FC = () => {
  const { state, dispatch } = useGlobalState();
  const signalRServiceRef = useRef<SignalRService | null>(null);

  useEffect(() => {
    if (state.token && !signalRServiceRef.current) {
        signalRServiceRef.current = new SignalRService(dispatch);
        signalRServiceRef.current.startConnection(state.token);
    }

    // Cleanup on component unmount
    return () => {
      signalRServiceRef.current?.stopConnection();
      signalRServiceRef.current = null;
    };
  }, [state.token, dispatch]); // Run only once on mount

  return (
    <div>
      <StatusPanel />
      {state.kpiData.length > 0 ? (
        <KpiGrid />
      ) : (
        <p>Connecting to the network and waiting for KPI data...</p>
      )}
      {state.isDiagnosing && <DiagnosticPanel />}
    </div>
  );
};

export default DashboardPage;