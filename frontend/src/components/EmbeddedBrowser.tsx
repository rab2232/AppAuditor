import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Box, TextField, Button, Paper, Typography, List, ListItem, ListItemText, IconButton, Chip } from '@mui/material';
import { PlayArrow, Stop, Refresh, Home, ArrowBack, ArrowForward, Download, Clear } from '@mui/icons-material';

interface RecordedAction {
  id: string;
  timestamp: number;
  type: 'click' | 'input' | 'scroll' | 'navigate' | 'hover' | 'submit';
  element: string;
  value?: string;
  coordinates?: { x: number; y: number };
  url: string;
  screenshot?: string;
}

interface EmbeddedBrowserProps {
  onActionsRecorded?: (actions: RecordedAction[]) => void;
  initialUrl?: string;
}

const EmbeddedBrowser: React.FC<EmbeddedBrowserProps> = ({ 
  onActionsRecorded, 
  initialUrl = 'https://ctfiler.onrender.com' 
}) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [url, setUrl] = useState(initialUrl);
  const [currentUrl, setCurrentUrl] = useState(initialUrl);
  const [isRecording, setIsRecording] = useState(false);
  const [recordedActions, setRecordedActions] = useState<RecordedAction[]>([]);
  const [canGoBack] = useState(false);
  const [canGoForward] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const getElementSelector = useCallback((element: HTMLElement): string => {
    if (element.id) {
      return `#${element.id}`;
    }
    
    if (element.className) {
      const classes = element.className.split(' ').filter(c => c).join('.');
      return `.${classes}`;
    }
    
    const tagName = element.tagName.toLowerCase();
    const parent = element.parentElement;
    
    if (parent) {
      const siblings = Array.from(parent.children);
      const index = siblings.indexOf(element);
      return `${getElementSelector(parent)} > ${tagName}:nth-child(${index + 1})`;
    }
    
    return tagName;
  }, []);

  const setupActionTracking = useCallback((doc: Document) => {
    if (!isRecording) return;

    const recordAction = (action: Omit<RecordedAction, 'id' | 'timestamp' | 'url'>) => {
      const newAction: RecordedAction = {
        ...action,
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        timestamp: Date.now(),
        url: currentUrl
      };
      
      setRecordedActions(prev => {
        const updated = [...prev, newAction];
        onActionsRecorded?.(updated);
        return updated;
      });
    };

    // Track clicks
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const element = getElementSelector(target);
      recordAction({
        type: 'click',
        element,
        coordinates: { x: e.clientX, y: e.clientY }
      });
    };

    // Track input changes
    const handleInput = (e: Event) => {
      const target = e.target as HTMLInputElement;
      const element = getElementSelector(target);
      recordAction({
        type: 'input',
        element,
        value: target.value
      });
    };

    // Track form submissions
    const handleSubmit = (e: Event) => {
      const target = e.target as HTMLFormElement;
      const element = getElementSelector(target);
      recordAction({
        type: 'submit',
        element
      });
    };

    // Add event listeners
    doc.addEventListener('click', handleClick, true);
    doc.addEventListener('input', handleInput, true);
    doc.addEventListener('submit', handleSubmit, true);

    // Clean up function
    return () => {
      doc.removeEventListener('click', handleClick, true);
      doc.removeEventListener('input', handleInput, true);
      doc.removeEventListener('submit', handleSubmit, true);
    };
  }, [isRecording, currentUrl, onActionsRecorded, getElementSelector]);

  // Initialize iframe with action tracking
  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe) return;

    const handleLoad = () => {
      setIsLoading(false);
      setCurrentUrl(iframe.src);
      
      try {
        if (isRecording && iframe.contentDocument) {
          setupActionTracking(iframe.contentDocument);
        }
      } catch (error) {
        console.warn('Cannot access iframe content due to CORS policy:', error);
      }
    };

    const handleLoadStart = () => {
      setIsLoading(true);
    };

    iframe.addEventListener('load', handleLoad);
    iframe.addEventListener('loadstart', handleLoadStart);

    return () => {
      iframe.removeEventListener('load', handleLoad);
      iframe.removeEventListener('loadstart', handleLoadStart);
    };
  }, [isRecording, setupActionTracking]);

  const navigateToUrl = () => {
    if (iframeRef.current) {
      setIsLoading(true);
      iframeRef.current.src = url;
    }
  };

  const goBack = () => {
    if (iframeRef.current?.contentWindow) {
      try {
        iframeRef.current.contentWindow.history.back();
      } catch (error) {
        console.warn('Cannot navigate back due to CORS policy:', error);
      }
    }
  };

  const goForward = () => {
    if (iframeRef.current?.contentWindow) {
      try {
        iframeRef.current.contentWindow.history.forward();
      } catch (error) {
        console.warn('Cannot navigate forward due to CORS policy:', error);
      }
    }
  };

  const refresh = () => {
    if (iframeRef.current) {
      setIsLoading(true);
      const currentSrc = iframeRef.current.src;
      iframeRef.current.src = '';
      setTimeout(() => {
        if (iframeRef.current) {
          iframeRef.current.src = currentSrc;
        }
      }, 100);
    }
  };

  const toggleRecording = () => {
    setIsRecording(prev => !prev);
    if (!isRecording) {
      setRecordedActions([]);
    }
  };

  const clearActions = () => {
    setRecordedActions([]);
  };

  const downloadActions = () => {
    const dataStr = JSON.stringify(recordedActions, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const downloadUrl = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    link.download = `actions_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(downloadUrl);
  };

  const formatTimestamp = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString();
  };

  return (
    <Box sx={{ display: 'flex', height: '100vh', flexDirection: 'column' }}>
      {/* Browser Controls */}
      <Paper sx={{ p: 2, mb: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <IconButton onClick={goBack} disabled={!canGoBack} size="small">
            <ArrowBack />
          </IconButton>
          <IconButton onClick={goForward} disabled={!canGoForward} size="small">
            <ArrowForward />
          </IconButton>
          <IconButton onClick={refresh} size="small">
            <Refresh />
          </IconButton>
          <IconButton onClick={() => setUrl(initialUrl)} size="small">
            <Home />
          </IconButton>
          <TextField
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && navigateToUrl()}
            placeholder="Enter URL..."
            size="small"
            sx={{ flexGrow: 1, mx: 1 }}
          />
          <Button onClick={navigateToUrl} variant="outlined" size="small">
            Go
          </Button>
        </Box>

        {/* Recording Controls */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Button
            onClick={toggleRecording}
            variant={isRecording ? "contained" : "outlined"}
            color={isRecording ? "error" : "primary"}
            startIcon={isRecording ? <Stop /> : <PlayArrow />}
            size="small"
          >
            {isRecording ? 'Stop Recording' : 'Start Recording'}
          </Button>
          <Button onClick={clearActions} disabled={!recordedActions.length} size="small">
            <Clear /> Clear
          </Button>
          <Button 
            onClick={downloadActions} 
            disabled={!recordedActions.length}
            startIcon={<Download />}
            size="small"
          >
            Export Actions
          </Button>
          <Chip 
            label={`${recordedActions.length} actions recorded`} 
            color={isRecording ? "primary" : "default"}
            size="small"
          />
          {isLoading && <Chip label="Loading..." color="warning" size="small" />}
        </Box>
      </Paper>

      <Box sx={{ display: 'flex', flexGrow: 1, gap: 1 }}>
        {/* Browser Window */}
        <Box sx={{ flexGrow: 1, position: 'relative' }}>
          <iframe
            ref={iframeRef}
            src={currentUrl}
            style={{
              width: '100%',
              height: '100%',
              border: '1px solid #ddd',
              borderRadius: '4px'
            }}
            sandbox="allow-same-origin allow-scripts allow-forms allow-popups allow-top-navigation allow-presentation"
            title="Embedded Browser"
          />
          {isLoading && (
            <Box
              sx={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'rgba(255, 255, 255, 0.8)',
                zIndex: 1000
              }}
            >
              <Typography>Loading...</Typography>
            </Box>
          )}
        </Box>

        {/* Actions Panel */}
        <Paper sx={{ width: 300, p: 2, maxHeight: '100%', overflow: 'hidden' }}>
          <Typography variant="h6" gutterBottom>
            Recorded Actions
          </Typography>
          <List sx={{ maxHeight: 'calc(100% - 60px)', overflow: 'auto' }}>
            {recordedActions.map((action) => (
              <ListItem key={action.id} dense>
                <ListItemText
                  primary={
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Chip 
                        label={action.type} 
                        size="small" 
                        color="primary"
                      />
                      <Typography variant="caption">
                        {formatTimestamp(action.timestamp)}
                      </Typography>
                    </Box>
                  }
                  secondary={
                    <Box>
                      <Typography variant="body2" sx={{ wordBreak: 'break-all' }}>
                        {action.element}
                      </Typography>
                      {action.value && (
                        <Typography variant="caption" sx={{ fontStyle: 'italic' }}>
                          Value: {action.value}
                        </Typography>
                      )}
                      {action.coordinates && (
                        <Typography variant="caption">
                          @ ({action.coordinates.x}, {action.coordinates.y})
                        </Typography>
                      )}
                    </Box>
                  }
                />
              </ListItem>
            ))}
          </List>
        </Paper>
      </Box>
    </Box>
  );
};

export default EmbeddedBrowser;
