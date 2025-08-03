export interface TestSession {
  id: string;
  url: string;
  test_type: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  progress: number;
  created_at: string;
  updated_at: string;
  completed_at?: string;
  error_message?: string;
  testResults?: TestResult[];
}

export interface TestResult {
  id: string;
  session_id: string;
  test_name: string;
  status: 'passed' | 'failed';
  duration?: number;
  screenshot_path?: string;
  error_details?: string;
  created_at: string;
}

export interface PerformanceMetric {
  id: string;
  session_id: string;
  metric_name: string;
  metric_value: number;
  unit?: string;
  created_at: string;
}

export interface AccessibilityIssue {
  id: string;
  session_id: string;
  issue_type: string;
  severity: 'low' | 'medium' | 'high';
  element_selector?: string;
  description?: string;
  created_at: string;
}

export interface ActionResult {
  actionId: string;
  status: 'success' | 'failed';
  result?: any;
  error?: string;
  timestamp: string;
}

export interface StartTestRequest {
  url: string;
  testType?: string;
}

export interface ExecuteActionRequest {
  selector: string;
  actionType: 'click' | 'type' | 'select' | 'hover' | 'scroll' | 'wait' | 'screenshot';
  value?: string;
  url?: string;
  options?: Record<string, any>;
}

export interface BatchActionRequest {
  url: string;
  actions: Array<{
    type: 'click' | 'type' | 'select' | 'hover' | 'scroll' | 'wait' | 'screenshot';
    selector: string;
    value?: string;
    options?: Record<string, any>;
  }>;
  options?: {
    continueOnError?: boolean;
  };
}

export interface BatchActionResult {
  success: boolean;
  results: Array<{
    action: string;
    success: boolean;
    duration?: number;
    error?: string;
    screenshot?: string;
  }>;
}
