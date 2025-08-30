import React, { useState } from 'react';
import { useGlobalState } from '../context/GlobalState';
import XaiExplanation from './XaiExplanation';
import RcaGraph from './RcaGraph';
import HealingStep from './HealingStep';

type DiagnosticStep = 'xai' | 'rca' | 'healing';

const DiagnosticPanel: React.FC = () => {
  const { dispatch } = useGlobalState();
  const [step, setStep] = useState<DiagnosticStep>('xai');

  const handleClose = () => dispatch({ type: 'END_DIAGNOSIS' });

  const renderStep = () => {
    switch (step) {
      case 'xai':
        return <XaiExplanation />;
      case 'rca':
        return <RcaGraph />;
      case 'healing':
        return <HealingStep />;
      default:
        return null;
    }
  };

  const titles: Record<DiagnosticStep, string> = {
    xai: 'Fault Explanation (LIME)',
    rca: 'Root Cause Analysis',
    healing: 'Recommended Solution',
  };

  return (
    <div className="diagnostic-panel-overlay">
      <div className="diagnostic-panel">
        <div className="diagnostic-header">
          <h2>{titles[step]}</h2>
          <button onClick={handleClose} className="close-button">×</button>
        </div>
        <div className="diagnostic-content">{renderStep()}</div>
        <div className="diagnostic-footer">
          <button className="nav-button" onClick={() => setStep('xai')} disabled={step === 'xai'}>
            Back to Explanation
          </button>
          <button
            className="nav-button"
            onClick={() => setStep(step === 'xai' ? 'rca' : 'healing')}
            disabled={step === 'healing'}
          >
            {step === 'rca' ? 'Next: View Solution' : 'Next: View Root Cause'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default DiagnosticPanel;