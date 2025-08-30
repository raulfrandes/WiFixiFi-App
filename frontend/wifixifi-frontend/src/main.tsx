// Filename: src/main.tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { GlobalStateProvider } from './context/GlobalState.tsx';
import { BrowserRouter } from 'react-router-dom'; // Import BrowserRouter

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <GlobalStateProvider>
      <BrowserRouter>  {/* Wrap App with the router */}
        <App />
      </BrowserRouter>
    </GlobalStateProvider>
  </React.StrictMode>,
);