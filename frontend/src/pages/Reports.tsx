import React, { useEffect, useState } from 'react';
import ApiService from '../services/api';

interface ReportSummary {
  totalTests: number;
  passedTests: number;
  failedTests: number;
  averageTestDuration: number;
  popularTestTypes: Array<{ type: string; count: number }>;
  recentActivity: Array<{
    date: string;
    testsRun: number;
    successRate: number;
  }>;
}

const Reports: React.FC = () => {
  const [timeframe, setTimeframe] = useState<'7d' | '30d' | '90d'>('7d');
  const [summary, setSummary] = useState<ReportSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReportSummary = async () => {
    try {
      setLoading(true);
      const data = await ApiService.getReportSummary(timeframe);
      setSummary(data);
    } catch (err: any) {
      console.error('Failed to load report summary:', err);
      setError('Failed to load report summary');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReportSummary();
  }, [timeframe]); // eslint-disable-line react-hooks/exhaustive-deps

  const getTimeframeLabel = (tf: string) => {
    switch (tf) {
      case '7d': return 'Last 7 Days';
      case '30d': return 'Last 30 Days';
      case '90d': return 'Last 90 Days';
      default: return tf;
    }
  };

  const formatDuration = (milliseconds: number) => {
    if (milliseconds < 1000) return `${milliseconds}ms`;
    if (milliseconds < 60000) return `${(milliseconds / 1000).toFixed(1)}s`;
    return `${(milliseconds / 60000).toFixed(1)}m`;
  };

  const calculateSuccessRate = (passed: number, total: number) => {
    if (total === 0) return 0;
    return Math.round((passed / total) * 100);
  };

  if (loading) {
    return <div style={{ padding: '20px' }}>Loading reports...</div>;
  }

  if (error) {
    return <div style={{ padding: '20px', color: 'red' }}>Error: {error}</div>;
  }

  return (
    <div style={{ padding: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <h1>Test Reports & Analytics</h1>
        
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <label htmlFor="timeframe-select">Timeframe:</label>
          <select
            id="timeframe-select"
            value={timeframe}
            onChange={(e) => setTimeframe(e.target.value as '7d' | '30d' | '90d')}
            style={{
              padding: '8px 12px',
              border: '1px solid #ddd',
              borderRadius: '4px',
              fontSize: '14px'
            }}
          >
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
          </select>
        </div>
      </div>

      {summary ? (
        <div>
          {/* Overview Cards */}
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', 
            gap: '20px', 
            marginBottom: '40px' 
          }}>
            <div style={{
              padding: '20px',
              backgroundColor: '#e3f2fd',
              border: '1px solid #2196f3',
              borderRadius: '8px'
            }}>
              <h3 style={{ margin: '0 0 10px 0', color: '#1976d2' }}>Total Tests</h3>
              <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#1976d2' }}>
                {summary.totalTests}
              </div>
              <div style={{ fontSize: '14px', color: '#666', marginTop: '5px' }}>
                {getTimeframeLabel(timeframe)}
              </div>
            </div>

            <div style={{
              padding: '20px',
              backgroundColor: '#e8f5e8',
              border: '1px solid #4caf50',
              borderRadius: '8px'
            }}>
              <h3 style={{ margin: '0 0 10px 0', color: '#388e3c' }}>Success Rate</h3>
              <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#388e3c' }}>
                {calculateSuccessRate(summary.passedTests, summary.totalTests)}%
              </div>
              <div style={{ fontSize: '14px', color: '#666', marginTop: '5px' }}>
                {summary.passedTests} passed, {summary.failedTests} failed
              </div>
            </div>

            <div style={{
              padding: '20px',
              backgroundColor: '#fff3e0',
              border: '1px solid #ff9800',
              borderRadius: '8px'
            }}>
              <h3 style={{ margin: '0 0 10px 0', color: '#f57c00' }}>Avg Duration</h3>
              <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#f57c00' }}>
                {formatDuration(summary.averageTestDuration)}
              </div>
              <div style={{ fontSize: '14px', color: '#666', marginTop: '5px' }}>
                Per test execution
              </div>
            </div>
          </div>

          {/* Popular Test Types */}
          {summary.popularTestTypes && summary.popularTestTypes.length > 0 && (
            <div style={{ marginBottom: '40px' }}>
              <h2>Popular Test Types</h2>
              <div style={{ 
                border: '1px solid #ddd', 
                borderRadius: '8px', 
                padding: '20px',
                backgroundColor: '#fff'
              }}>
                <div style={{ display: 'grid', gap: '15px' }}>
                  {summary.popularTestTypes.map((testType, index) => {
                    const percentage = summary.totalTests > 0 
                      ? Math.round((testType.count / summary.totalTests) * 100) 
                      : 0;
                    
                    return (
                      <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                        <div style={{ minWidth: '120px', fontWeight: 'bold', textTransform: 'capitalize' }}>
                          {testType.type}
                        </div>
                        <div style={{ flex: 1, backgroundColor: '#f0f0f0', borderRadius: '10px', height: '20px', position: 'relative' }}>
                          <div
                            style={{
                              width: `${percentage}%`,
                              height: '100%',
                              backgroundColor: '#1976d2',
                              borderRadius: '10px',
                              transition: 'width 0.3s ease'
                            }}
                          />
                        </div>
                        <div style={{ minWidth: '80px', textAlign: 'right' }}>
                          <span style={{ fontWeight: 'bold' }}>{testType.count}</span>
                          <span style={{ color: '#666', marginLeft: '5px' }}>({percentage}%)</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Recent Activity */}
          {summary.recentActivity && summary.recentActivity.length > 0 && (
            <div style={{ marginBottom: '40px' }}>
              <h2>Recent Activity</h2>
              <div style={{ 
                border: '1px solid #ddd', 
                borderRadius: '8px', 
                padding: '20px',
                backgroundColor: '#fff'
              }}>
                <div style={{ display: 'grid', gap: '10px' }}>
                  {summary.recentActivity.map((activity, index) => (
                    <div
                      key={index}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '120px 100px 1fr 80px',
                        gap: '15px',
                        alignItems: 'center',
                        padding: '10px',
                        backgroundColor: index % 2 === 0 ? '#f9f9f9' : 'transparent',
                        borderRadius: '4px'
                      }}
                    >
                      <div style={{ fontWeight: 'bold' }}>
                        {new Date(activity.date).toLocaleDateString()}
                      </div>
                      <div>
                        {activity.testsRun} tests
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <div style={{ flex: 1, backgroundColor: '#f0f0f0', borderRadius: '10px', height: '8px' }}>
                          <div
                            style={{
                              width: `${activity.successRate}%`,
                              height: '100%',
                              backgroundColor: activity.successRate >= 70 ? '#4caf50' : activity.successRate >= 40 ? '#ff9800' : '#f44336',
                              borderRadius: '10px'
                            }}
                          />
                        </div>
                      </div>
                      <div style={{ textAlign: 'right', fontWeight: 'bold' }}>
                        {Math.round(activity.successRate)}%
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Export Options */}
          <div style={{ marginTop: '40px' }}>
            <h2>Export Reports</h2>
            <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap' }}>
              <button
                onClick={() => {
                  // This would trigger a CSV export
                  console.log('Export CSV for timeframe:', timeframe);
                  alert('CSV export functionality would be implemented here');
                }}
                style={{
                  padding: '12px 24px',
                  backgroundColor: '#4caf50',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}
              >
                Export as CSV
              </button>
              
              <button
                onClick={() => {
                  // This would trigger a PDF export
                  console.log('Export PDF for timeframe:', timeframe);
                  alert('PDF export functionality would be implemented here');
                }}
                style={{
                  padding: '12px 24px',
                  backgroundColor: '#2196f3',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}
              >
                Export as PDF
              </button>
              
              <button
                onClick={() => {
                  const dataStr = JSON.stringify(summary, null, 2);
                  const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
                  const exportFileDefaultName = `report-summary-${timeframe}-${new Date().toISOString().split('T')[0]}.json`;
                  
                  const linkElement = document.createElement('a');
                  linkElement.setAttribute('href', dataUri);
                  linkElement.setAttribute('download', exportFileDefaultName);
                  linkElement.click();
                }}
                style={{
                  padding: '12px 24px',
                  backgroundColor: '#9c27b0',
                  color: 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}
              >
                Export as JSON
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: '40px' }}>
          <h2>No Data Available</h2>
          <p>No test data found for the selected timeframe.</p>
          <button
            onClick={() => window.location.href = '/test-runner'}
            style={{
              padding: '15px 30px',
              backgroundColor: '#1976d2',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '16px',
              marginTop: '20px'
            }}
          >
            Start Your First Test
          </button>
        </div>
      )}
    </div>
  );
};

export default Reports;
