import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { Box } from '@mui/material';

// Components
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import TestRunner from './pages/TestRunner';
import TestResults from './pages/TestResults';
import ActionRunner from './pages/ActionRunner';
import Reports from './pages/Reports';
import BrowserAuditor from './pages/BrowserAuditor';

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: '#1976d2',
    },
    secondary: {
      main: '#dc004e',
    },
    background: {
      default: '#f5f5f5',
    },
  },
  typography: {
    h4: {
      fontWeight: 600,
    },
    h5: {
      fontWeight: 500,
    },
  },
});

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Router>
        <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
          <Navbar />
          <Box component="main" sx={{ flexGrow: 1, p: 3 }}>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/test-runner" element={<TestRunner />} />
              <Route path="/test-results" element={<TestResults />} />
              <Route path="/test-results/:sessionId" element={<TestResults />} />
              <Route path="/action-runner" element={<ActionRunner />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/browser-auditor" element={<BrowserAuditor />} />
            </Routes>
          </Box>
        </Box>
      </Router>
    </ThemeProvider>
  );
}

export default App;
