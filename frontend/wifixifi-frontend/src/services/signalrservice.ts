// Filename: src/services/signalrservice.ts
// (Corrected Version)

import * as signalR from '@microsoft/signalr';
import { Dispatch } from 'react';
import { BackendKpiDataPoint } from '../utils/dataMapper';

// --- FIX ---
// Import the specific Action type directly from the GlobalState context
import type { Action } from '../context/GlobalState';

const HUB_URL = 'https://localhost:7116/diagnosticsHub'; // Replace with your actual backend URL

class SignalRService {
  private connection: signalR.HubConnection | null = null;
  private dispatch: Dispatch<Action>;

  constructor(dispatch: Dispatch<Action>) {
    this.dispatch = dispatch;
  }

  public startConnection = (token: string) => {
    if (this.connection) {
      return; // Already connected
    }

    this.connection = new signalR.HubConnectionBuilder()
      .withUrl(HUB_URL, {
        accessTokenFactory: () => token,
      })
      .withAutomaticReconnect()
      .build();

    this.connection
      .start()
      .then(() => {
        console.log('SignalR Connected.');
        this.addListeners();
      })
      .catch(err => console.error('SignalR Connection Error: ', err));
  };

  public stopConnection = () => {
    this.connection?.stop().then(() => console.log('SignalR Disconnected.'));
    this.connection = null;
  };

  private addListeners = () => {
    this.connection?.on('ReceiveKpiUpdate', (data: BackendKpiDataPoint) => {
      // This now correctly matches the Action type
      this.dispatch({ type: 'ADD_KPI_DATA_POINT', payload: data });
    });

    this.connection?.on('ReceiveDiagnosisAlert', (data: any) => {
      console.log('Diagnosis Alert Received:', data);
      // This now correctly matches the Action type
      this.dispatch({ type: 'SET_FAULT_STATE', payload: data });
    });
  };
}

export default SignalRService;