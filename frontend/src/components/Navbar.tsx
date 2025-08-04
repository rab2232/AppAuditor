import React from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Box,
  IconButton,
} from '@mui/material';
import { Link, useLocation } from 'react-router-dom';
import BugReportIcon from '@mui/icons-material/BugReport';
import DashboardIcon from '@mui/icons-material/Dashboard';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import ResultsIcon from '@mui/icons-material/Assessment';
import TouchAppIcon from '@mui/icons-material/TouchApp';
import ReportIcon from '@mui/icons-material/Article';
import WebIcon from '@mui/icons-material/Web';

const Navbar: React.FC = () => {
  const location = useLocation();

  const navItems = [
    { path: '/', label: 'Dashboard', icon: <DashboardIcon /> },
    { path: '/browser-auditor', label: 'Browser Auditor', icon: <WebIcon /> },
    { path: '/test-runner', label: 'Test Runner', icon: <PlayArrowIcon /> },
    { path: '/test-results', label: 'Results', icon: <ResultsIcon /> },
    { path: '/action-runner', label: 'Actions', icon: <TouchAppIcon /> },
    { path: '/reports', label: 'Reports', icon: <ReportIcon /> },
  ];

  return (
    <AppBar position="static" sx={{ mb: 3 }}>
      <Toolbar>
        <IconButton
          edge="start"
          color="inherit"
          aria-label="logo"
          sx={{ mr: 2 }}
        >
          <BugReportIcon />
        </IconButton>
        <Typography variant="h6" component="div" sx={{ mr: 4 }}>
          Copilot Auditor
        </Typography>
        
        <Box sx={{ flexGrow: 1, display: 'flex', gap: 1 }}>
          {navItems.map((item) => (
            <Button
              key={item.path}
              component={Link}
              to={item.path}
              color="inherit"
              startIcon={item.icon}
              sx={{
                backgroundColor: location.pathname === item.path ? 'rgba(255, 255, 255, 0.1)' : 'transparent',
                '&:hover': {
                  backgroundColor: 'rgba(255, 255, 255, 0.2)',
                },
              }}
            >
              {item.label}
            </Button>
          ))}
        </Box>

        <Typography variant="body2" sx={{ opacity: 0.8 }}>
          v1.0.0
        </Typography>
      </Toolbar>
    </AppBar>
  );
};

export default Navbar;
