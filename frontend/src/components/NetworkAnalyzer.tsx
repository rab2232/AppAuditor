import React, { useState } from 'react';
import { 
  Box, 
  Paper, 
  Typography, 
  TextField, 
  Button, 
  Alert,
  List,
  ListItem,
  ListItemText,
  Chip,
  CircularProgress
} from '@mui/material';
import { Send, NetworkCheck } from '@mui/icons-material';

interface NetworkTest {
  url: string;
  status: number;
  responseTime: number;
  headers: Record<string, string>;
  error?: string;
}

const NetworkAnalyzer: React.FC = () => {
  const [testUrl, setTestUrl] = useState('https://ctfiler.onrender.com');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<NetworkTest[]>([]);

  const analyzeUrl = async () => {
    if (!testUrl) return;
    
    setLoading(true);
    try {
      const startTime = Date.now();
      
      // Test direct access
      const response = await fetch(testUrl, { 
        method: 'HEAD',
        mode: 'no-cors' 
      });
      
      const endTime = Date.now();
      
      const result: NetworkTest = {
        url: testUrl,
        status: response.status || 0,
        responseTime: endTime - startTime,
        headers: {},
        error: response.ok ? undefined : 'Request failed'
      };
      
      // Try to get headers (may be blocked by CORS)
      try {
        response.headers.forEach((value, key) => {
          result.headers[key] = value;
        });
      } catch (e) {
        result.error = 'CORS blocked header access';
      }
      
      setResults(prev => [result, ...prev].slice(0, 10));
      
    } catch (error) {
      const result: NetworkTest = {
        url: testUrl,
        status: 0,
        responseTime: 0,
        headers: {},
        error: error instanceof Error ? error.message : 'Network error'
      };
      
      setResults(prev => [result, ...prev].slice(0, 10));
    } finally {
      setLoading(false);
    }
  };

  const testCommonEndpoints = async () => {
    const endpoints = [
      'https://ctfiler.onrender.com',
      'https://ctfiler.onrender.com/auth/login',
      'https://ctfiler.onrender.com/demo',
      'https://ctfiler.onrender.com/api/health'
    ];
    
    for (const endpoint of endpoints) {
      setTestUrl(endpoint);
      await new Promise(resolve => setTimeout(resolve, 500)); // Delay between requests
      await analyzeUrl();
    }
  };

  const getStatusColor = (status: number): 'success' | 'warning' | 'error' | 'default' => {
    if (status === 0) return 'error';
    if (status >= 200 && status < 300) return 'success';
    if (status >= 300 && status < 400) return 'warning';
    return 'error';
  };

  return (
    <Paper sx={{ p: 3, height: '100%' }}>
      <Typography variant="h6" gutterBottom>
        Network Analyzer
      </Typography>
      
      <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
        <TextField
          value={testUrl}
          onChange={(e) => setTestUrl(e.target.value)}
          placeholder="Enter URL to test..."
          size="small"
          sx={{ flexGrow: 1 }}
        />
        <Button
          onClick={analyzeUrl}
          disabled={loading || !testUrl}
          startIcon={loading ? <CircularProgress size={16} /> : <Send />}
          variant="outlined"
        >
          Test
        </Button>
      </Box>
      
      <Box sx={{ display: 'flex', gap: 1, mb: 3, flexWrap: 'wrap' }}>
        <Button
          onClick={testCommonEndpoints}
          disabled={loading}
          startIcon={<NetworkCheck />}
          size="small"
          variant="outlined"
        >
          Test CTFiler Endpoints
        </Button>
        <Button
          onClick={() => setResults([])}
          size="small"
          variant="text"
        >
          Clear Results
        </Button>
      </Box>

      {results.length === 0 && (
        <Alert severity="info">
          Test network connectivity to CTFiler or other websites. This helps identify connection issues.
        </Alert>
      )}

      <List sx={{ maxHeight: 400, overflow: 'auto' }}>
        {results.map((result, index) => (
          <ListItem key={index} divider>
            <ListItemText
              primary={
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                  <Typography variant="body2" sx={{ wordBreak: 'break-all' }}>
                    {result.url}
                  </Typography>
                  <Chip 
                    label={result.status || 'Failed'} 
                    size="small" 
                    color={getStatusColor(result.status)}
                  />
                  <Chip 
                    label={`${result.responseTime}ms`} 
                    size="small" 
                    variant="outlined"
                  />
                </Box>
              }
              secondary={
                <Box>
                  {result.error && (
                    <Alert severity="error" sx={{ mb: 1, py: 0.5 }}>
                      <Typography variant="caption">
                        {result.error}
                      </Typography>
                    </Alert>
                  )}
                  
                  {Object.keys(result.headers).length > 0 && (
                    <Box>
                      <Typography variant="caption" color="text.secondary">
                        Headers:
                      </Typography>
                      {Object.entries(result.headers).slice(0, 3).map(([key, value]) => (
                        <Typography key={key} variant="caption" display="block">
                          {key}: {value}
                        </Typography>
                      ))}
                    </Box>
                  )}
                </Box>
              }
            />
          </ListItem>
        ))}
      </List>
    </Paper>
  );
};

export default NetworkAnalyzer;
