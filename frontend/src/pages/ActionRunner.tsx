import React, { useState } from 'react';
import ApiService from '../services/api';

interface ActionForm {
  type: 'click' | 'type' | 'select' | 'hover' | 'scroll' | 'wait' | 'screenshot';
  selector: string;
  value?: string;
  options?: {
    text?: string;
    position?: { x: number; y: number };
    direction?: 'up' | 'down';
    delay?: number;
    filename?: string;
  };
}

const ActionRunner: React.FC = () => {
  const [url, setUrl] = useState('');
  const [actions, setActions] = useState<ActionForm[]>([
    { type: 'click', selector: '' }
  ]);
  const [executing, setExecuting] = useState(false);
  const [results, setResults] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);

  const addAction = () => {
    setActions([...actions, { type: 'click', selector: '' }]);
  };

  const removeAction = (index: number) => {
    setActions(actions.filter((_, i) => i !== index));
  };

  const updateAction = (index: number, field: string, value: any) => {
    const updatedActions = [...actions];
    if (field.includes('.')) {
      const [, child] = field.split('.');
      if (!updatedActions[index].options) {
        updatedActions[index].options = {};
      }
      (updatedActions[index].options as any)[child] = value;
    } else {
      (updatedActions[index] as any)[field] = value;
    }
    setActions(updatedActions);
  };

  const executeActions = async () => {
    if (!url) {
      setError('Please enter a URL');
      return;
    }

    if (actions.length === 0 || actions.some(action => !action.selector && action.type !== 'screenshot')) {
      setError('Please add at least one valid action');
      return;
    }

    setExecuting(true);
    setError(null);
    setResults([]);

    try {
      const response = await ApiService.executeBatchActions({
        url,
        actions: actions.map(action => ({
          type: action.type,
          selector: action.selector,
          value: action.value,
          options: action.options
        }))
      });

      setResults(response.results);
    } catch (err: any) {
      console.error('Failed to execute actions:', err);
      setError(err.response?.data?.error || 'Failed to execute actions');
    } finally {
      setExecuting(false);
    }
  };

  const getActionTypeOptions = () => [
    { value: 'click', label: 'Click Element' },
    { value: 'type', label: 'Type Text' },
    { value: 'select', label: 'Select Option' },
    { value: 'hover', label: 'Hover Over Element' },
    { value: 'scroll', label: 'Scroll Page' },
    { value: 'wait', label: 'Wait' },
    { value: 'screenshot', label: 'Take Screenshot' }
  ];

  const renderActionOptions = (action: ActionForm, index: number) => {
    switch (action.type) {
      case 'type':
        return (
          <input
            type="text"
            placeholder="Text to type"
            value={action.value || ''}
            onChange={(e) => updateAction(index, 'value', e.target.value)}
            style={{
              width: '100%',
              padding: '8px',
              border: '1px solid #ddd',
              borderRadius: '4px',
              marginTop: '10px'
            }}
          />
        );
      case 'select':
        return (
          <input
            type="text"
            placeholder="Option text to select"
            value={action.options?.text || ''}
            onChange={(e) => updateAction(index, 'options.text', e.target.value)}
            style={{
              width: '100%',
              padding: '8px',
              border: '1px solid #ddd',
              borderRadius: '4px',
              marginTop: '10px'
            }}
          />
        );
      case 'scroll':
        return (
          <div style={{ marginTop: '10px', display: 'flex', gap: '10px', alignItems: 'center' }}>
            <label>Direction:</label>
            <select
              value={action.options?.direction || 'down'}
              onChange={(e) => updateAction(index, 'options.direction', e.target.value)}
              style={{
                padding: '8px',
                border: '1px solid #ddd',
                borderRadius: '4px'
              }}
            >
              <option value="up">Up</option>
              <option value="down">Down</option>
            </select>
          </div>
        );
      case 'wait':
        return (
          <div style={{ marginTop: '10px', display: 'flex', gap: '10px', alignItems: 'center' }}>
            <label>Delay (ms):</label>
            <input
              type="number"
              placeholder="1000"
              value={action.options?.delay || ''}
              onChange={(e) => updateAction(index, 'options.delay', parseInt(e.target.value))}
              style={{
                padding: '8px',
                border: '1px solid #ddd',
                borderRadius: '4px',
                width: '100px'
              }}
            />
          </div>
        );
      case 'screenshot':
        return (
          <input
            type="text"
            placeholder="Screenshot filename (optional)"
            value={action.options?.filename || ''}
            onChange={(e) => updateAction(index, 'options.filename', e.target.value)}
            style={{
              width: '100%',
              padding: '8px',
              border: '1px solid #ddd',
              borderRadius: '4px',
              marginTop: '10px'
            }}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div style={{ padding: '20px' }}>
      <h1>Action Runner</h1>
      <p>Execute custom actions on web pages using browser automation</p>

      <div style={{ marginTop: '30px', maxWidth: '800px' }}>
        {/* URL Input */}
        <div style={{ marginBottom: '20px' }}>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: 'bold' }}>
            Target URL:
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
              borderRadius: '8px',
              fontSize: '16px'
            }}
          />
        </div>

        {/* Actions */}
        <div style={{ marginBottom: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
            <h2 style={{ margin: 0 }}>Actions</h2>
            <button
              onClick={addAction}
              style={{
                padding: '8px 16px',
                backgroundColor: '#4caf50',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              Add Action
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            {actions.map((action, index) => (
              <div
                key={index}
                style={{
                  border: '1px solid #ddd',
                  borderRadius: '8px',
                  padding: '15px',
                  backgroundColor: '#f9f9f9'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <strong>Action {index + 1}</strong>
                  {actions.length > 1 && (
                    <button
                      onClick={() => removeAction(index)}
                      style={{
                        padding: '4px 8px',
                        backgroundColor: '#f44336',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '12px'
                      }}
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '10px', alignItems: 'start' }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: '5px' }}>Type:</label>
                    <select
                      value={action.type}
                      onChange={(e) => updateAction(index, 'type', e.target.value)}
                      style={{
                        width: '100%',
                        padding: '8px',
                        border: '1px solid #ddd',
                        borderRadius: '4px'
                      }}
                    >
                      {getActionTypeOptions().map(option => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    {action.type !== 'screenshot' && (
                      <>
                        <label style={{ display: 'block', marginBottom: '5px' }}>CSS Selector:</label>
                        <input
                          type="text"
                          value={action.selector}
                          onChange={(e) => updateAction(index, 'selector', e.target.value)}
                          placeholder="e.g., #button-id, .class-name, [data-testid='submit']"
                          style={{
                            width: '100%',
                            padding: '8px',
                            border: '1px solid #ddd',
                            borderRadius: '4px'
                          }}
                        />
                      </>
                    )}
                    {renderActionOptions(action, index)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Execute Button */}
        <div style={{ marginBottom: '20px' }}>
          <button
            onClick={executeActions}
            disabled={executing}
            style={{
              padding: '15px 30px',
              backgroundColor: executing ? '#ccc' : '#1976d2',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: executing ? 'not-allowed' : 'pointer',
              fontSize: '16px',
              fontWeight: 'bold'
            }}
          >
            {executing ? 'Executing...' : 'Execute Actions'}
          </button>
        </div>

        {/* Error Display */}
        {error && (
          <div style={{
            padding: '15px',
            backgroundColor: '#ffebee',
            border: '1px solid #f44336',
            borderRadius: '8px',
            color: '#c62828',
            marginBottom: '20px'
          }}>
            {error}
          </div>
        )}

        {/* Results */}
        {results.length > 0 && (
          <div style={{ marginTop: '30px' }}>
            <h2>Execution Results</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {results.map((result, index) => (
                <div
                  key={index}
                  style={{
                    border: '1px solid #ddd',
                    borderRadius: '8px',
                    padding: '15px',
                    backgroundColor: result.success ? '#f1f8e9' : '#ffebee'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <strong>Action {index + 1}: {result.action}</strong>
                    <span style={{
                      padding: '4px 8px',
                      borderRadius: '4px',
                      fontSize: '12px',
                      fontWeight: 'bold',
                      backgroundColor: result.success ? '#4caf50' : '#f44336',
                      color: 'white'
                    }}>
                      {result.success ? 'SUCCESS' : 'FAILED'}
                    </span>
                  </div>
                  
                  {result.duration && (
                    <div style={{ fontSize: '14px', color: '#666', marginBottom: '5px' }}>
                      Duration: {result.duration}ms
                    </div>
                  )}
                  
                  {result.error && (
                    <div style={{ fontSize: '14px', color: '#f44336' }}>
                      Error: {result.error}
                    </div>
                  )}
                  
                  {result.screenshot && (
                    <div style={{ marginTop: '10px' }}>
                      <img
                        src={`data:image/png;base64,${result.screenshot}`}
                        alt="Screenshot"
                        style={{ maxWidth: '100%', border: '1px solid #ddd', borderRadius: '4px' }}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ActionRunner;
