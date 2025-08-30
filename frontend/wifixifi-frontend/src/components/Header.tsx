import React from 'react';
import StatusPanel from './StatusPanel';
import './Header.css';

const Header: React.FC = () => {
  return (
    <header className="app-header">
      <div className="header-left">
        <img src="/wifixifi-logo.svg" alt="WiFixiFi Logo" className="logo" />
        <span className="logo-text">WiFixiFi</span>
      </div>
      <div className="header-center">
      </div>
      <div className="header-right">
        <span className="icon-placeholder">👤</span>
        <span className="icon-placeholder">🔔</span>
      </div>
    </header>
  );
};

export default Header;