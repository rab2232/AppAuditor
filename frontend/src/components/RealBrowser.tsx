import React, { useState, useEffect, useRef } from 'react';
import { Box, Button, TextField, Paper, Typography, Alert, Chip, CircularProgress } from '@mui/material';
import { PlayArrow, Stop, Refresh, Screenshot } from '@mui/icons-material';

interface BrowserSession {
  sessionId: string;
  screenshot: string;
  url: string;
  title: string;
}

interface ActionRecord {
  id: string;
  timestamp: number;
  action: string;
  selector?: string;
  value?: string;
  coordinates?: { x: number; y: number };
  url: string;
}

interface RealBrowserProps {
  onActionsRecorded?: (actions: ActionRecord[]) => void;
  initialUrl?: string;
}

const RealBrowser: React.FC<RealBrowserProps> = ({ 
  onActionsRecorded, 
  initialUrl = 'https://ctfiler.onrender.com' 
}) => {
  const [session, setSession] = useState<BrowserSession | null>(null);
  const [loading, setLoading] = useState(false);
  const [url, setUrl] = useState(initialUrl);
  const [actions, setActions] = useState<ActionRecord[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const screenshotRef = useRef<HTMLImageElement>(null);

  const sessionId = useRef(`session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`);

  const startBrowser = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch('/api/browser/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: sessionId.current,
          url
        })
      });
      
      const data = await response.json();
      
      if (data.success) {
        setSession({
          sessionId: sessionId.current,
          screenshot: data.screenshot,
          url: data.url,
          title: data.title
        });
      } else {
        setError(data.error || 'Failed to start browser');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start browser');
    } finally {
      setLoading(false);
    }
  };

  const performAction = async (action: string, selector?: string, value?: string, coordinates?: { x: number; y: number }) => {
    if (!session) return;
    
    try {
      const response = await fetch('/api/browser/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: session.sessionId,
          action,
          selector,
          value,
          coordinates
        })
      });
      
      const data = await response.json();
      
      if (data.success) {
        setSession(prev => prev ? {
          ...prev,
          screenshot: data.screenshot,
          url: data.url,
          title: data.title
        } : null);
        
        if (isRecording && data.action) {
          const newActions = [...actions, data.action];
          setActions(newActions);
          onActionsRecorded?.(newActions);
        }
      }
    } catch (err) {
      console.error('Action failed:', err);
    }
  };

  const handleScreenshotClick = (event: React.MouseEvent<HTMLImageElement>) => {
    if (!isRecording) return;
    
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    
    // Scale coordinates to actual screenshot size
    const scaleX = 1280 / rect.width;  // Browser viewport width
    const scaleY = 720 / rect.height;  // Browser viewport height
    
    const actualX = x * scaleX;
    const actualY = y * scaleY;
    
    performAction('click', undefined, undefined, { x: actualX, y: actualY });
  };

  const refreshScreenshot = async () => {
    if (!session) return;
    
    try {
      const response = await fetch(`/api/browser/screenshot/${session.sessionId}`);
      const data = await response.json();
      
      if (data.screenshot) {
        setSession(prev => prev ? {
          ...prev,
          screenshot: data.screenshot,
          url: data.url,
          title: data.title
        } : null);
      }
    } catch (err) {
      console.error('Screenshot refresh failed:', err);
    }
  };

  const navigateToUrl = () => {
    if (session) {
      performAction('navigate', undefined, url);
    } else {
      startBrowser();
    }
  };

  const toggleRecording = () => {
    setIsRecording(prev => !prev);
    if (!isRecording) {
      setActions([]);
    }
  };

  const stopBrowser = async () => {
    if (session) {
      try {
        await fetch(`/api/browser/${session.sessionId}`, { method: 'DELETE' });
      } catch (err) {
        console.error('Failed to close browser:', err);
      }
      setSession(null);
      setActions([]);
      setIsRecording(false);
    }
  };

  useEffect(() => {
    return () => {
      if (session) {
        fetch(`/api/browser/${session.sessionId}`, { method: 'DELETE' }).catch(console.error);
      }
    };
  }, [session]);

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Browser Controls */}
      <Paper sx={{ p: 2, mb: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <TextField
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && navigateToUrl()}
            placeholder="Enter URL..."
            size="small"
            sx={{ flexGrow: 1 }}
            disabled={loading}
          />
          <Button 
            onClick={navigateToUrl} 
            disabled={loading}
            variant="contained"
          >
            {session ? 'Navigate' : 'Start Browser'}
          </Button>
          {session && (
            <>
              <Button onClick={refreshScreenshot} size="small">
                <Refresh />
              </Button>
              <Button onClick={stopBrowser} size="small" color="error">
                <Stop />
              </Button>
            </>
          )}
        </Box>

        {/* Recording Controls */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Button
            onClick={toggleRecording}
            variant={isRecording ? "contained" : "outlined"}
            color={isRecording ? "error" : "primary"}
            startIcon={isRecording ? <Stop /> : <PlayArrow />}
            size="small"
            disabled={!session}
          >
            {isRecording ? 'Stop Recording' : 'Start Recording'}
          </Button>
          <Chip 
            label={`${actions.length} actions recorded`} 
            color={isRecording ? "primary" : "default"}
            size="small"
          />
          {loading && <CircularProgress size={20} />}
        </Box>

        {session && (
          <Typography variant="caption" sx={{ display: 'block', mt: 1 }}>
            <strong>{session.title}</strong> - {session.url}
          </Typography>
        )}
      </Paper>

      {/* Browser Display */}
      <Box sx={{ flexGrow: 1, position: 'relative', bgcolor: '#f5f5f5', border: '1px solid #ddd', borderRadius: 1 }}>
        {error && (
          <Alert severity="error" sx={{ m: 2 }}>
            {error}
          </Alert>
        )}
        
        {loading && (
          <Box sx={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            height: '100%',
            flexDirection: 'column',
            gap: 2
          }}>
            <CircularProgress />
            <Typography>Starting browser...</Typography>
          </Box>
        )}
        
        {session && !loading && (
          <Box sx={{ height: '100%', overflow: 'auto' }}>
            <img
              ref={screenshotRef}
              src={session.screenshot}
              alt="Browser Screenshot"
              onClick={handleScreenshotClick}
              style={{
                width: '100%',
                height: 'auto',
                cursor: isRecording ? 'crosshair' : 'default',
                display: 'block'
              }}
            />
            {isRecording && (
              <Alert severity="info" sx={{ position: 'absolute', top: 10, left: 10, right: 10 }}>
                <Typography variant="body2">
                  🔴 Recording: Click anywhere on the screenshot to interact with the page
                </Typography>
              </Alert>
            )}
          </Box>
        )}
        
        {!session && !loading && !error && (
          <Box sx={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            height: '100%',
            flexDirection: 'column',
            gap: 2
          }}>
            <Screenshot sx={{ fontSize: 48, color: 'grey.400' }} />
            <Typography color="grey.600">
              Click "Start Browser" to begin investigating websites
            </Typography>
            <Typography variant="body2" color="grey.500">
              This browser can access any website, including CTFiler, YouTube, and others that block iframes
            </Typography>
          </Box>
        )}
      </Box>
    </Box>
  );
};

export default RealBrowser;
