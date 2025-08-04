import React, { useEffect, useState } from 'react';
import ApiService from '../services/api';

interface DashboardStats {
  totalSessions: number;
  completedSessions: number;
  failedSessions: number;
  successRate: string;
}

const Dashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const summary = await ApiService.getReportSummary('7d');
      setStats({
        totalSessions: summary.totalSessions || 0,
        completedSessions: summary.completedSessions || 0,
        failedSessions: summary.failedSessions || 0,
        successRate: summary.successRate || '0'
      });
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div style={{ padding: '20px' }}>Loading dashboard...</div>;
  }

  if (error) {
    return <div style={{ padding: '20px', color: 'red' }}>Error: {error}</div>;
  }

  return (
    <div style={{ padding: '20px' }}>
      <h1>Copilot Auditor Dashboard</h1>
      <p>Welcome to the Copilot Auditor web testing platform</p>
      
      {stats && (
        <div style={{ marginTop: '30px' }}>
          <h2>Last 7 Days Summary</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px', marginTop: '20px' }}>
            <div style={{ padding: '20px', border: '1px solid #ddd', borderRadius: '8px' }}>
              <h3>Total Tests</h3>
              <p style={{ fontSize: '2em', margin: '10px 0', color: '#1976d2' }}>{stats.totalSessions}</p>
            </div>
            <div style={{ padding: '20px', border: '1px solid #ddd', borderRadius: '8px' }}>
              <h3>Completed</h3>
              <p style={{ fontSize: '2em', margin: '10px 0', color: '#4caf50' }}>{stats.completedSessions}</p>
            </div>
            <div style={{ padding: '20px', border: '1px solid #ddd', borderRadius: '8px' }}>
              <h3>Failed</h3>
              <p style={{ fontSize: '2em', margin: '10px 0', color: '#f44336' }}>{stats.failedSessions}</p>
            </div>
            <div style={{ padding: '20px', border: '1px solid #ddd', borderRadius: '8px' }}>
              <h3>Success Rate</h3>
              <p style={{ fontSize: '2em', margin: '10px 0', color: '#ff9800' }}>{stats.successRate}%</p>
            </div>
          </div>
        </div>
      )}

      <div style={{ marginTop: '40px' }}>
        <h2>Quick Actions</h2>
        <div style={{ display: 'flex', gap: '20px', marginTop: '20px', flexWrap: 'wrap' }}>
          <button 
            style={{ 
              padding: '15px 30px', 
              backgroundColor: '#1976d2', 
              color: 'white', 
              border: 'none', 
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '16px'
            }}
            onClick={() => window.location.href = '/browser-auditor'}
          >
            🌐 Browser Auditor
          </button>
          <button 
            style={{ 
              padding: '15px 30px', 
              backgroundColor: '#4caf50', 
              color: 'white', 
              border: 'none', 
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '16px'
            }}
            onClick={() => window.location.href = '/test-runner'}
          >
            Start New Test
          </button>
          <button 
            style={{ 
              padding: '15px 30px', 
              backgroundColor: '#ff9800', 
              color: 'white', 
              border: 'none', 
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '16px'
            }}
            onClick={() => window.location.href = '/test-results'}
          >
            View Results
          </button>
          <button 
            style={{ 
              padding: '15px 30px', 
              backgroundColor: '#f44336', 
              color: 'white', 
              border: 'none', 
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '16px'
            }}
            onClick={() => window.location.href = '/action-runner'}
          >
            Run Actions
          </button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
