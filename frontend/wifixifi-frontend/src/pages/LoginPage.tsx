// Filename: src/pages/LoginPage.tsx
import React, { useState } from 'react';
import { useGlobalState } from '../context/GlobalState';
import { loginUser } from '../api/apiservice';
import { useNavigate } from 'react-router-dom';

const LoginPage: React.FC = () => {
  const { dispatch } = useGlobalState();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const response = await loginUser({ username, password });

    if (response) {
      dispatch({ type: 'LOGIN_SUCCESS', payload: response });
      navigate('/dashboard'); // Redirect to dashboard on success
    } else {
      setError('Invalid username or password.');
    }
  };

  return (
    <div style={{ padding: '50px', maxWidth: '400px', margin: 'auto' }}>
      <h2>Login to WiFixiFi</h2>
      <form onSubmit={handleLogin}>
        <div style={{ marginBottom: '15px' }}>
          <label>Username</label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            style={{ width: '100%', padding: '8px', marginTop: '5px' }}
            required
          />
        </div>
        <div style={{ marginBottom: '15px' }}>
          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{ width: '100%', padding: '8px', marginTop: '5px' }}
            required
          />
        </div>
        {error && <p style={{ color: 'red' }}>{error}</p>}
        <button type="submit" style={{ padding: '10px 20px', cursor: 'pointer' }}>
          Login
        </button>
      </form>
    </div>
  );
};

export default LoginPage;