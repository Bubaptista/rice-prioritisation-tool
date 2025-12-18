import React, { useState } from 'react';
import { useAuth } from './AuthContext';
import Login from './Login';
import App from './App';

export default function AppWrapper() {
  const { currentUser } = useAuth();
  const [darkMode, setDarkMode] = useState(true);

  if (!currentUser) {
    return <Login darkMode={darkMode} />;
  }

  return <App darkMode={darkMode} setDarkMode={setDarkMode} />;
}
