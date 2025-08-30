// Filename: src/components/HealingStep.tsx

import React, { useState } from 'react';
import { useGlobalState } from '../context/GlobalState';
import { executeHealingAction } from '../api/apiservice'; // Ensure this is imported

const HealingStep: React.FC = () => {
  const { state, dispatch } = useGlobalState();
  const [isLoading, setIsLoading] = useState(false);
  const faultDetails = state.faultDetails;

  const handleActionClick = async () => {
    if (!faultDetails) return;

    if (faultDetails.healingRecommendation.canExecute) {
      setIsLoading(true);
      // --- FIX: Build the correct payload with the correct keys ---
      const success = await executeHealingAction({
        actionToExecute: faultDetails.healingRecommendation.action,
        diagnosisId: faultDetails.diagnosisId, // Use the ID from the fault details
      });
      if (success) {
        dispatch({ type: 'SET_NORMAL_STATE' });
      } else {
        alert('The automated fix could not be applied.');
        setIsLoading(false);
      }
    } else {
      dispatch({ type: 'SET_NORMAL_STATE' });
    }
  };

  if (!faultDetails) return <div>No recommendation available.</div>;
  const recommendation = faultDetails.healingRecommendation;

  return (
    <div className="healing-step">
      <div className="healing-icon">{recommendation.icon}</div>
      <h3>{recommendation.title}</h3>
      <p className="healing-description">{recommendation.description}</p>
      
      <div className="reason">
        <strong>Reasoning:</strong> {recommendation.reason}
      </div>

      <button className="nav-button" onClick={handleActionClick} disabled={isLoading}>
        {isLoading
          ? 'Applying Fix...'
          : recommendation.canExecute
          ? 'Apply Automated Fix'
          : 'I Have Completed This Fix'}
      </button>
    </div>
  );
};

export default HealingStep;