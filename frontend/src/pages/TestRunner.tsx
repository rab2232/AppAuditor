import React, { useState } from 'react';
import ApiService from '../services/api';

const TestRunner: React.FC = () => {
  const [url, setUrl] = useState('');
  const [testType, setTestType] = useState('full-scan');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url) {
      setError('Please enter a URL');
      return;
    }

    setLoading(true);
    setError(null);
    
    try {
      const response = await ApiService.startTest({ url, testType });
      setResult(response);
      
      // Redirect to results page after a short delay
      setTimeout(() => {
        window.location.href = `/test-results/${response.sessionId}`;
      }, 2000);
    } catch (err: any) {
      console.error('Failed to start test:', err);
      setError(err.response?.data?.error || 'Failed to start test');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '20px', maxWidth: '600px' }}>
      <h1>Test Runner</h1>
      <p>Start automated web testing for any website</p>

      <form onSubmit={handleSubmit} style={{ marginTop: '30px' }}>
        <div style={{ marginBottom: '20px' }}>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
            Website URL:
          </label>
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com"
            style={{
              width: '100%',
              padding: '12px',
              border: '1px solid #ddd',
              borderRadius: '4px',
              fontSize: '16px'
            }}
            required
          />
        </div>

        <div style={{ marginBottom: '20px' }}>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
            Test Type:
          </label>
          <select
            value={testType}
            onChange={(e) => setTestType(e.target.value)}
            style={{
              width: '100%',
              padding: '12px',
              border: '1px solid #ddd',
              borderRadius: '4px',
              fontSize: '16px'
            }}
          >
            <option value="full-scan">Full Scan (Performance + Accessibility + Basic Tests)</option>
            <option value="performance">Performance Test Only</option>
            <option value="accessibility">Accessibility Test Only</option>
            <option value="quick-check">Quick Check</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={loading}
          style={{
            padding: '15px 30px',
            backgroundColor: loading ? '#ccc' : '#1976d2',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: loading ? 'not-allowed' : 'pointer',
            fontSize: '16px',
            fontWeight: 'bold'
          }}
        >
          {loading ? 'Starting Test...' : 'Start Test'}
        </button>
      </form>

      {error && (
        <div style={{
          marginTop: '20px',
          padding: '15px',
          backgroundColor: '#ffebee',
          border: '1px solid #f44336',
          borderRadius: '4px',
          color: '#d32f2f'
        }}>
          Error: {error}
        </div>
      )}

      {result && (
        <div style={{
          marginTop: '20px',
          padding: '15px',
          backgroundColor: '#e8f5e8',
          border: '1px solid #4caf50',
          borderRadius: '4px',
          color: '#2e7d32'
        }}>
          <h3>Test Started Successfully!</h3>
          <p>Session ID: {result.sessionId}</p>
          <p>Status: {result.status}</p>
          <p>Redirecting to results page...</p>
        </div>
      )}

      <div style={{ marginTop: '40px' }}>
        <h2>Test Types</h2>
        <ul style={{ lineHeight: '1.8' }}>
          <li><strong>Full Scan:</strong> Comprehensive testing including performance metrics, accessibility checks, and basic functionality tests</li>
          <li><strong>Performance:</strong> Load times, resource sizes, and performance metrics</li>
          <li><strong>Accessibility:</strong> WCAG compliance checks and accessibility issues</li>
          <li><strong>Quick Check:</strong> Basic page load and functionality verification</li>
        </ul>
      </div>
    </div>
  );
};

export default TestRunner;
