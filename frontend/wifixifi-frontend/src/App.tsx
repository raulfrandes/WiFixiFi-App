// Filename: src/App.tsx
import React, { JSX } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import DashboardPage from './pages/DashboardPage';
import LoginPage from './pages/LoginPage';
import Header from './components/Header';
import { useGlobalState } from './context/GlobalState';
import './App.css';
import './components/Components.css';

// A simple component to protect routes that require authentication
const ProtectedRoute: React.FC<{ children: JSX.Element }> = ({ children }) => {
  const { state } = useGlobalState();
  return state.isAuthenticated ? children : <Navigate to="/login" />;
};

function App() {
  const { state } = useGlobalState();

  return (
    <div className="App">
      {/* Only show the header if the user is authenticated */}
      {state.isAuthenticated && <Header />}
      <main>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          {/* Redirect root path to dashboard if logged in, otherwise to login */}
          <Route path="/" element={<Navigate to={state.isAuthenticated ? "/dashboard" : "/login"} />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;