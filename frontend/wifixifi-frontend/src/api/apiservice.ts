import axios from 'axios';
import { DiagnosticReport } from '../context/mockData';

// This matches the login response from your backend
export interface LoginResponse {
  username: string;
  token: string;
}

interface HealingPayload {
  actionToExecute: string;
  diagnosisId: number;
}

// This matches the login request body
export interface LoginPayload {
  username: string;
  password: string;
}

const apiClient = axios.create({
  baseURL: 'https://localhost:7116/api', // Use your backend's base URL
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken');
    if (token) {
      // Add the Authorization header to the request
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

/**
 * Logs in a user and returns the user details and JWT token.
 * @param {LoginPayload} credentials
 * @returns {Promise<LoginResponse | null>}
 */
export const loginUser = async (credentials: LoginPayload): Promise<LoginResponse | null> => {
  try {
    const response = await apiClient.post('/Auth/login', credentials);
    return response.data;
  } catch (error) {
    console.error('Error during login:', error);
    // Here you could handle specific error messages
    return null;
  }
};

/**
 * @returns {Promise<DiagnosticReport | null>}
 */
export const getLatestDiagnostics = async (): Promise<DiagnosticReport | null> => {
  try {
    const response = await apiClient.get('/diagnostics/latest');
    return response.data;
  } catch (error) {
    console.error('Error fetching latest diagnostics:', error);
    return null;
  }
};

/**
 * @param {object} actionPayload
 * @returns {Promise<boolean>}
 */
export const executeHealingAction = async (payload: HealingPayload): Promise<boolean> => {
  try {
    // The payload is now sent with the correct keys
    await apiClient.post('/healing/execute', payload);
    return true;
  } catch (error) {
    console.error('Error executing healing action:', error);
    return false;
  }
};