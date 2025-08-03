import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import ApiService from '../services/api';
import { TestSession } from '../types';

const TestResults: React.FC = () => {
  const { sessionId } = useParams<{ sessionId?: string }>();
  const [sessions, setSessions] = useState<TestSession[]>([]);
  const [selectedSession, setSelectedSession] = useState<TestSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (sessionId) {
      loadSessionDetails(sessionId);
    } else {
      loadSessions();
    }
  }, [sessionId]);

  const loadSessions = async () => {
    try {
      setLoading(true);
      const response = await ApiService.getTestSessions(20, 0);
      setSessions(response.sessions);
    } catch (err) {
      console.error('Failed to load sessions:', err);
      setError('Failed to load test sessions');
    } finally {
      setLoading(false);
    }
  };

  const loadSessionDetails = async (id: string) => {
    try {
      setLoading(true);
      const session = await ApiService.getTestStatus(id);
      setSelectedSession(session);
    } catch (err) {
      console.error('Failed to load session details:', err);
      setError('Failed to load session details');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return '#4caf50';
      case 'failed': return '#f44336';
      case 'running': return '#ff9800';
      default: return '#757575';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  if (loading) {
    return <div style={{ padding: '20px' }}>Loading...</div>;
  }

  if (error) {
    return <div style={{ padding: '20px', color: 'red' }}>Error: {error}</div>;
  }

  // Show individual session details
  if (selectedSession) {
    return (
      <div style={{ padding: '20px' }}>
        <div style={{ marginBottom: '20px' }}>
          <button
            onClick={() => window.location.href = '/test-results'}
            style={{
              padding: '8px 16px',
              backgroundColor: '#1976d2',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            ← Back to All Results
          </button>
        </div>

        <h1>Test Session Details</h1>
        
        <div style={{ marginTop: '20px', border: '1px solid #ddd', borderRadius: '8px', padding: '20px' }}>
          <h2>Session Information</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '200px 1fr', gap: '10px', marginTop: '15px' }}>
            <strong>Session ID:</strong>
            <span>{selectedSession.id}</span>
            
            <strong>URL:</strong>
            <span>{selectedSession.url}</span>
            
            <strong>Test Type:</strong>
            <span>{selectedSession.test_type}</span>
            
            <strong>Status:</strong>
            <span style={{ color: getStatusColor(selectedSession.status), fontWeight: 'bold' }}>
              {selectedSession.status}
            </span>
            
            <strong>Progress:</strong>
            <span>{selectedSession.progress}%</span>
            
            <strong>Created:</strong>
            <span>{formatDate(selectedSession.created_at)}</span>
            
            {selectedSession.completed_at && (
              <>
                <strong>Completed:</strong>
                <span>{formatDate(selectedSession.completed_at)}</span>
              </>
            )}
            
            {selectedSession.error_message && (
              <>
                <strong>Error:</strong>
                <span style={{ color: '#f44336' }}>{selectedSession.error_message}</span>
              </>
            )}
          </div>
        </div>

        {selectedSession.testResults && selectedSession.testResults.length > 0 && (
          <div style={{ marginTop: '30px', border: '1px solid #ddd', borderRadius: '8px', padding: '20px' }}>
            <h2>Test Results</h2>
            <div style={{ marginTop: '15px' }}>
              {selectedSession.testResults.map((result, index) => (
                <div key={index} style={{ 
                  padding: '10px', 
                  border: '1px solid #eee', 
                  borderRadius: '4px', 
                  marginBottom: '10px',
                  backgroundColor: result.status === 'passed' ? '#f1f8e9' : '#ffebee'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong>{result.test_name}</strong>
                    <span style={{ 
                      color: result.status === 'passed' ? '#4caf50' : '#f44336',
                      fontWeight: 'bold'
                    }}>
                      {result.status}
                    </span>
                  </div>
                  {result.duration && (
                    <div style={{ fontSize: '0.9em', color: '#666', marginTop: '5px' }}>
                      Duration: {result.duration}ms
                    </div>
                  )}
                  {result.error_details && (
                    <div style={{ fontSize: '0.9em', color: '#f44336', marginTop: '5px' }}>
                      Error: {result.error_details}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div style={{ marginTop: '30px' }}>
          <button
            onClick={async () => {
              try {
                const report = await ApiService.getTestReport(selectedSession.id, 'pdf');
                // Handle PDF download
                const blob = new Blob([report], { type: 'application/pdf' });
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `test-report-${selectedSession.id}.pdf`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                window.URL.revokeObjectURL(url);
              } catch (err) {
                console.error('Failed to download report:', err);
              }
            }}
            style={{
              padding: '12px 24px',
              backgroundColor: '#4caf50',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '16px'
            }}
          >
            Download PDF Report
          </button>
        </div>
      </div>
    );
  }

  // Show list of all sessions
  return (
    <div style={{ padding: '20px' }}>
      <h1>Test Results</h1>
      <p>View all test sessions and their results</p>

      {sessions.length === 0 ? (
        <div style={{ marginTop: '40px', textAlign: 'center' }}>
          <p>No test sessions found.</p>
          <button
            onClick={() => window.location.href = '/test-runner'}
            style={{
              padding: '15px 30px',
              backgroundColor: '#1976d2',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '16px'
            }}
          >
            Start Your First Test
          </button>
        </div>
      ) : (
        <div style={{ marginTop: '30px' }}>
          <div style={{ display: 'grid', gap: '15px' }}>
            {sessions.map((session) => (
              <div
                key={session.id}
                style={{
                  border: '1px solid #ddd',
                  borderRadius: '8px',
                  padding: '20px',
                  cursor: 'pointer',
                  backgroundColor: '#fff',
                  transition: 'box-shadow 0.2s',
                }}
                onClick={() => window.location.href = `/test-results/${session.id}`}
                onMouseEnter={(e) => {
                  e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <h3 style={{ margin: 0, color: '#1976d2' }}>{session.url}</h3>
                  <span
                    style={{
                      padding: '4px 12px',
                      borderRadius: '16px',
                      fontSize: '12px',
                      fontWeight: 'bold',
                      backgroundColor: getStatusColor(session.status),
                      color: 'white'
                    }}
                  >
                    {session.status}
                  </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px', fontSize: '14px', color: '#666' }}>
                  <div>Type: {session.test_type}</div>
                  <div>Progress: {session.progress}%</div>
                  <div>Created: {formatDate(session.created_at)}</div>
                  {session.completed_at && <div>Completed: {formatDate(session.completed_at)}</div>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default TestResults;
