import React, { useState } from 'react';
import { 
  Box, 
  Typography, 
  Button, 
  Paper, 
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField
} from '@mui/material';
import { Launch, Save, UploadFile } from '@mui/icons-material';
import EmbeddedBrowser from '../components/EmbeddedBrowser';
import RealBrowser from '../components/RealBrowser';
import NetworkAnalyzer from '../components/NetworkAnalyzer';
import ApiService from '../services/api';

interface RecordedAction {
  id: string;
  timestamp: number;
  type: 'click' | 'input' | 'scroll' | 'navigate' | 'hover' | 'submit';
  element: string;
  value?: string;
  coordinates?: { x: number; y: number };
  url: string;
}

const BrowserAuditor: React.FC = () => {
  const [recordedActions, setRecordedActions] = useState<RecordedAction[]>([]);
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [testName, setTestName] = useState('');
  const [testDescription, setTestDescription] = useState('');
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'success' | 'error'>('idle');
  const [proxyMode, setProxyMode] = useState(false);
  const [useRealBrowser, setUseRealBrowser] = useState(true);

  const handleActionsRecorded = (actions: RecordedAction[] | any[]) => {
    // Convert different action formats to a common format
    const normalizedActions = actions.map(action => ({
      id: action.id,
      timestamp: action.timestamp,
      type: action.type || action.action || 'unknown',
      element: action.element || action.selector || 'unknown',
      value: action.value,
      coordinates: action.coordinates,
      url: action.url
    })) as RecordedAction[];
    
    setRecordedActions(normalizedActions);
  };

  const handleSaveTest = async () => {
    if (!testName.trim()) {
      alert('Please enter a test name');
      return;
    }

    setSaveStatus('saving');
    try {
      // Convert recorded actions to test format
      const testData = {
        name: testName,
        description: testDescription,
        actions: recordedActions.map(action => ({
          type: action.type,
          element: action.element,
          value: action.value,
          coordinates: action.coordinates,
          timestamp: action.timestamp
        })),
        metadata: {
          totalActions: recordedActions.length,
          recordedAt: new Date().toISOString(),
          startUrl: recordedActions[0]?.url || '',
          duration: recordedActions.length > 0 
            ? recordedActions[recordedActions.length - 1].timestamp - recordedActions[0].timestamp 
            : 0
        }
      };

      // Save via API
      await ApiService.saveTestActions(testData);
      
      setSaveStatus('success');
      setTimeout(() => {
        setShowSaveDialog(false);
        setSaveStatus('idle');
        setTestName('');
        setTestDescription('');
      }, 2000);
      
    } catch (error) {
      console.error('Failed to save test:', error);
      setSaveStatus('error');
    }
  };

  const handleExportForPlaywright = () => {
    const playwrightCode = generatePlaywrightCode(recordedActions);
    const blob = new Blob([playwrightCode], { type: 'text/javascript' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${testName || 'recorded-test'}.spec.js`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const generatePlaywrightCode = (actions: RecordedAction[]): string => {
    const imports = `const { test, expect } = require('@playwright/test');

test('${testName || 'Recorded Test'}', async ({ page }) => {`;

    const actionCode = actions.map(action => {
      switch (action.type) {
        case 'navigate':
          return `  await page.goto('${action.url}');`;
        case 'click':
          return `  await page.locator('${action.element}').click();`;
        case 'input':
          return `  await page.locator('${action.element}').fill('${action.value || ''}');`;
        case 'submit':
          return `  await page.locator('${action.element}').click(); // Submit form`;
        case 'hover':
          return `  await page.locator('${action.element}').hover();`;
        default:
          return `  // ${action.type} on ${action.element}`;
      }
    }).join('\n');

    const closing = `
});`;

    return imports + '\n' + actionCode + closing;
  };

  return (
    <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Paper sx={{ p: 2, mb: 1 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h4" component="h1">
            Browser Auditor
          </Typography>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Button
              variant="outlined"
              startIcon={<Save />}
              disabled={recordedActions.length === 0}
              onClick={() => setShowSaveDialog(true)}
            >
              Save Test
            </Button>
            <Button
              variant="outlined"
              startIcon={<UploadFile />}
              disabled={recordedActions.length === 0}
              onClick={handleExportForPlaywright}
            >
              Export Playwright
            </Button>
            <Button
              variant="contained"
              startIcon={<Launch />}
              onClick={() => window.open('https://ctfiler.onrender.com', '_blank')}
            >
              Open CTFiler Separately
            </Button>
            <Button
              variant="outlined"
              onClick={() => setProxyMode(!proxyMode)}
              color={proxyMode ? "secondary" : "primary"}
              disabled={useRealBrowser}
            >
              {proxyMode ? 'Direct Mode' : 'Proxy Mode'}
            </Button>
            <Button
              variant={useRealBrowser ? "contained" : "outlined"}
              onClick={() => setUseRealBrowser(!useRealBrowser)}
              color="success"
            >
              {useRealBrowser ? 'Real Browser (ON)' : 'Real Browser (OFF)'}
            </Button>
          </Box>
        </Box>
        
        <Alert severity="info" sx={{ mt: 2 }}>
          <Typography variant="body2">
            <strong>Real Browser Mode:</strong> Uses server-side Playwright to access any website (CTFiler, YouTube, etc.) that blocks iframes. 
            Click anywhere on the screenshot to interact with the page.
          </Typography>
        </Alert>
        
        {recordedActions.length > 0 && (
          <Alert severity="info" sx={{ mt: 2 }}>
            <Typography variant="body2">
              {recordedActions.length} actions recorded. You can save this as a test or export it as Playwright code.
            </Typography>
          </Alert>
        )}

        {proxyMode && (
          <Alert severity="warning" sx={{ mt: 1 }}>
            <Typography variant="body2">
              <strong>Proxy Mode:</strong> Using proxy to bypass X-Frame-Options restrictions. This may have limited functionality.
            </Typography>
          </Alert>
        )}
      </Paper>

      <Box sx={{ display: 'flex', flexGrow: 1, gap: 1 }}>
        {/* Main Browser Area */}
        <Box sx={{ flexGrow: 1 }}>
          {useRealBrowser ? (
            <RealBrowser 
              onActionsRecorded={handleActionsRecorded}
              initialUrl="https://ctfiler.onrender.com"
            />
          ) : (
            <EmbeddedBrowser 
              onActionsRecorded={handleActionsRecorded}
              initialUrl={proxyMode ? '/api/proxy/https://ctfiler.onrender.com' : 'https://ctfiler.onrender.com'}
            />
          )}
        </Box>
        
        {/* Side Panel with Network Analyzer */}
        <Box sx={{ width: 350 }}>
          <NetworkAnalyzer />
        </Box>
      </Box>

      {/* Save Test Dialog */}
      <Dialog open={showSaveDialog} onClose={() => setShowSaveDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Save Recorded Test</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Test Name"
            fullWidth
            variant="outlined"
            value={testName}
            onChange={(e) => setTestName(e.target.value)}
            sx={{ mb: 2 }}
          />
          <TextField
            margin="dense"
            label="Description (Optional)"
            fullWidth
            multiline
            rows={3}
            variant="outlined"
            value={testDescription}
            onChange={(e) => setTestDescription(e.target.value)}
          />
          
          {saveStatus === 'success' && (
            <Alert severity="success" sx={{ mt: 2 }}>
              Test saved successfully!
            </Alert>
          )}
          
          {saveStatus === 'error' && (
            <Alert severity="error" sx={{ mt: 2 }}>
              Failed to save test. Please try again.
            </Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowSaveDialog(false)}>Cancel</Button>
          <Button 
            onClick={handleSaveTest} 
            variant="contained"
            disabled={saveStatus === 'saving'}
          >
            {saveStatus === 'saving' ? 'Saving...' : 'Save Test'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default BrowserAuditor;
