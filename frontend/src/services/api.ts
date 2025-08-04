import axios from 'axios';
import {
  TestSession,
  StartTestRequest,
  ExecuteActionRequest,
  BatchActionRequest,
  ActionResult
} from '../types';

// Force relative URLs for production deployment
const API_BASE_URL = '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add request interceptor for logging
api.interceptors.request.use(
  (config) => {
    console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    console.error('API Request Error:', error);
    return Promise.reject(error);
  }
);

// Add response interceptor for error handling
api.interceptors.response.use(
  (response) => {
    console.log(`API Response: ${response.status} ${response.config.url}`);
    return response;
  },
  (error) => {
    console.error('API Response Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

export class ApiService {
  // Test Management
  static async startTest(request: StartTestRequest): Promise<{ sessionId: string; status: string; message: string }> {
    const response = await api.post('/tests/start-test', request);
    return response.data;
  }

  static async getTestStatus(sessionId: string): Promise<TestSession> {
    const response = await api.get(`/tests/test-status/${sessionId}`);
    return response.data;
  }

  static async getTestSessions(limit = 50, offset = 0): Promise<{ sessions: TestSession[]; pagination: any }> {
    const response = await api.get('/tests/sessions', {
      params: { limit, offset }
    });
    return response.data;
  }

  static async deleteTestSession(sessionId: string): Promise<{ message: string }> {
    const response = await api.delete(`/tests/session/${sessionId}`);
    return response.data;
  }

  // Action Management
  static async executeAction(request: ExecuteActionRequest): Promise<ActionResult> {
    const response = await api.post('/actions/execute-action', request);
    return response.data;
  }

  static async executeBatchActions(request: BatchActionRequest): Promise<any> {
    const response = await api.post('/actions/batch-execute', request);
    return response.data;
  }

  static async getAvailableActions(): Promise<any> {
    const response = await api.get('/actions/available-actions');
    return response.data;
  }

  static async validateSelector(selector: string, url?: string): Promise<any> {
    const response = await api.post('/actions/validate-selector', { selector, url });
    return response.data;
  }

  // Reports
  static async getTestReport(sessionId: string, format: 'json' | 'pdf' = 'json'): Promise<any> {
    const response = await api.get(`/reports/test-report/${sessionId}`, {
      params: { format },
      responseType: format === 'pdf' ? 'blob' : 'json'
    });
    return response.data;
  }

  static async getReportSummary(timeframe: '7d' | '30d' | '90d' = '7d'): Promise<any> {
    const response = await api.get('/reports/summary', {
      params: { timeframe }
    });
    return response.data;
  }

  // Save recorded test actions
  static async saveTestActions(testData: any): Promise<{ message: string; testId: string }> {
    const response = await api.post('/tests/save-actions', testData);
    return response.data;
  }

  // Health check
  static async healthCheck(): Promise<{ status: string; timestamp: string; uptime: number }> {
    const response = await api.get('/health');
    return response.data;
  }
}

export default ApiService;
