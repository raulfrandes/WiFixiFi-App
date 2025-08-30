import React from 'react';
import { useGlobalState } from '../context/GlobalState';
import clsx from 'clsx';

const StatusPanel: React.FC = () => {
  const { state, dispatch } = useGlobalState();

  const handlePanelClick = () => {
    if (state.status === 'Fault') {
      dispatch({ type: 'START_DIAGNOSIS' });
    }
  };

  return (
    <div
      className={clsx('status-panel', {
        'status-normal': state.status === 'Normal',
        'status-fault': state.status === 'Fault',
      })}
      onClick={handlePanelClick}
    >
      {state.status === 'Normal' ? '✅' : '⚠️'}
      <span>
        {state.status === 'Normal' ? 'Network Status: Normal' : `Fault Detected: ${state.faultDetails?.faultType}`}
      </span>
    </div>
  );
};

export default StatusPanel;