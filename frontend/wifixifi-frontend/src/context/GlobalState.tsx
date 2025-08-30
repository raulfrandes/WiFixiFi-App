import { createContext, useReducer, useContext, Dispatch, ReactNode } from 'react';
import { KpiDataPoint, DiagnosticReport } from './mockData';
import { BackendKpiDataPoint, mapBackendKpiToFrontend } from '../utils/dataMapper';
import { LoginResponse } from '../api/apiservice.ts';
import { mapBackendDiagnosisToFrontend } from '../utils/dataMapper';

const MAX_KPI_DATA_POINTS = 20;

interface AppState {
  status: 'Normal' | 'Fault';
  faultDetails: DiagnosticReport | null;
  kpiData: KpiDataPoint[];
  isDiagnosing: boolean;
  isAuthenticated: boolean;
  username: string | null;
  token: string | null;
}

export type Action =
  | { type: 'ADD_KPI_DATA_POINT'; payload: BackendKpiDataPoint }
  | { type: 'SET_FAULT_STATE'; payload: any } // We'll define the payload later
  | { type: 'START_DIAGNOSIS' }
  | { type: 'END_DIAGNOSIS' }
  | { type: 'SET_NORMAL_STATE' } // New: Reset to normal after a fix
  | { type: 'LOGIN_SUCCESS'; payload: LoginResponse }
  | { type: 'LOGOUT' };

const storedToken = localStorage.getItem('authToken');
const storedUsername = localStorage.getItem('username');

const initialState: AppState = {
  status: 'Normal',
  faultDetails: null,
  kpiData: [], // Start with an empty array
  isDiagnosing: false,
  isAuthenticated: !!storedToken, 
  username: storedUsername,
  token: storedToken,
};

function globalStateReducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'ADD_KPI_DATA_POINT':
      // --- FIX #1: REMOVE THE "FREEZE" LOGIC ---
      // The charts will now update with live data even if a fault is active.
      const newPoint = mapBackendKpiToFrontend(action.payload);
      const updatedKpiData = [...state.kpiData, newPoint].slice(-MAX_KPI_DATA_POINTS);
      return {
        ...state,
        kpiData: updatedKpiData,
      };

    case 'SET_FAULT_STATE':
      const newFaultDetails = mapBackendDiagnosisToFrontend(action.payload);
      // --- FIX #2: DO NOT OVERWRITE THE LIVE KPI DATA ---
      // Only update the status and the faultDetails object.
      // The main kpiData array will continue to be updated by ADD_KPI_DATA_POINT.
      return {
        ...state,
        status: 'Fault',
        faultDetails: newFaultDetails,
      };

    case 'SET_NORMAL_STATE':
      return {
        ...state,
        status: 'Normal',
        faultDetails: null,
        isDiagnosing: false,
      };

    case 'START_DIAGNOSIS':
      return { ...state, isDiagnosing: true };
    
    case 'END_DIAGNOSIS':
      return { ...state, isDiagnosing: false };
      
    case 'LOGIN_SUCCESS':
      localStorage.setItem('authToken', action.payload.token);
      localStorage.setItem('username', action.payload.username);
      return {
        ...state,
        isAuthenticated: true,
        token: action.payload.token,
        username: action.payload.username,
      };
    
    case 'LOGOUT':
      localStorage.removeItem('authToken');
      localStorage.removeItem('username');
      return {
        ...initialState,
        isAuthenticated: false,
        token: null,
        username: null,
      };

    default:
      throw new Error(`Unhandled action type`);
  }
}

export const GlobalStateContext = createContext<{ state: AppState; dispatch: Dispatch<Action>; } | undefined>(undefined);

export function GlobalStateProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(globalStateReducer, initialState);
  return (
    <GlobalStateContext.Provider value={{ state, dispatch }}>
      {children}
    </GlobalStateContext.Provider>
  );
}

export function useGlobalState() {
  const context = useContext(GlobalStateContext);
  if (context === undefined) {
    throw new Error('useGlobalState must be used within a GlobalStateProvider');
  }
  return context;
}