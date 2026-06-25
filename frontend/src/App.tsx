import React, { useState } from 'react';
import { ThemeProvider, createTheme, CssBaseline } from '@mui/material';
import { OnboardingScreen } from './components/OnboardingScreen';
import { Dashboard } from './components/Dashboard';

const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: '#6366f1' },
    secondary: { main: '#4ade80' },
    error: { main: '#f87171' },
    warning: { main: '#fbbf24' },
    background: {
      default: '#0f172a',
      paper: '#1e293b',
    },
  },
  shape: { borderRadius: 8 },
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
  },
});

function App() {
  const [onboarded, setOnboarded] = useState(() => {
    return localStorage.getItem('noise-mapper-onboarded') === 'true';
  });

  const handleOnboardingComplete = () => {
    localStorage.setItem('noise-mapper-onboarded', 'true');
    setOnboarded(true);
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {onboarded ? (
        <Dashboard />
      ) : (
        <OnboardingScreen onComplete={handleOnboardingComplete} />
      )}
    </ThemeProvider>
  );
}

export default App;
