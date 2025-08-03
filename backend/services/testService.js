const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');

class TestService {
  static async runTest(sessionId, url, testType, db) {
    let browser = null;
    let page = null;

    try {
      console.log(`Starting test session ${sessionId} for ${url} (${testType})`);

      // Update status to running
      await this.updateSessionStatus(db, sessionId, 'running', 10);

      // Launch browser
      browser = await chromium.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });

      const context = await browser.newContext({
        viewport: { width: 1280, height: 720 },
        userAgent: 'Copilot-Auditor/1.0 (Automated Testing)'
      });

      page = await context.newPage();

      // Update progress
      await this.updateSessionStatus(db, sessionId, 'running', 20);

      // Navigate to URL
      console.log(`Navigating to ${url}`);
      await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });

      // Update progress
      await this.updateSessionStatus(db, sessionId, 'running', 30);

      // Run different test types
      switch (testType) {
        case 'full-scan':
          await this.runFullScan(sessionId, page, db);
          break;
        case 'performance':
          await this.runPerformanceTest(sessionId, page, db);
          break;
        case 'accessibility':
          await this.runAccessibilityTest(sessionId, page, db);
          break;
        case 'quick-check':
          await this.runQuickCheck(sessionId, page, db);
          break;
        default:
          await this.runFullScan(sessionId, page, db);
      }

      // Update final status
      await this.updateSessionStatus(db, sessionId, 'completed', 100, new Date().toISOString());
      console.log(`Test session ${sessionId} completed successfully`);

    } catch (error) {
      console.error(`Test session ${sessionId} failed:`, error);
      
      // Update status to failed
      await this.updateSessionStatus(db, sessionId, 'failed', null, null, error.message);
      throw error;

    } finally {
      // Cleanup
      if (page) await page.close();
      if (browser) await browser.close();
    }
  }

  static async runFullScan(sessionId, page, db) {
    const tests = [
      { name: 'Page Load', func: this.testPageLoad },
      { name: 'Basic Performance', func: this.testBasicPerformance },
      { name: 'Basic Accessibility', func: this.testBasicAccessibility },
      { name: 'Form Detection', func: this.testFormDetection },
      { name: 'Link Validation', func: this.testLinkValidation },
      { name: 'Screenshot', func: this.takeScreenshot }
    ];

    let progress = 30;
    const progressIncrement = 60 / tests.length;

    for (const test of tests) {
      try {
        console.log(`Running test: ${test.name}`);
        const startTime = Date.now();
        
        const result = await test.func.call(this, sessionId, page, db);
        
        const duration = Date.now() - startTime;
        
        // Record test result
        await this.recordTestResult(db, sessionId, test.name, 'passed', duration);
        
        progress += progressIncrement;
        await this.updateSessionStatus(db, sessionId, 'running', Math.round(progress));

      } catch (error) {
        console.error(`Test ${test.name} failed:`, error);
        await this.recordTestResult(db, sessionId, test.name, 'failed', null, error.message);
      }
    }
  }

  static async runPerformanceTest(sessionId, page, db) {
    await this.updateSessionStatus(db, sessionId, 'running', 40);
    
    // Performance metrics
    const metrics = await page.evaluate(() => {
      const navigation = performance.getEntriesByType('navigation')[0];
      const paint = performance.getEntriesByType('paint');
      
      return {
        domContentLoaded: navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart,
        loadComplete: navigation.loadEventEnd - navigation.loadEventStart,
        firstPaint: paint.find(p => p.name === 'first-paint')?.startTime || 0,
        firstContentfulPaint: paint.find(p => p.name === 'first-contentful-paint')?.startTime || 0,
        totalSize: navigation.transferSize || 0
      };
    });

    // Record performance metrics
    for (const [name, value] of Object.entries(metrics)) {
      await this.recordPerformanceMetric(db, sessionId, name, value, 'ms');
    }

    await this.updateSessionStatus(db, sessionId, 'running', 80);
  }

  static async runAccessibilityTest(sessionId, page, db) {
    await this.updateSessionStatus(db, sessionId, 'running', 40);

    // Basic accessibility checks
    const accessibilityIssues = await page.evaluate(() => {
      const issues = [];
      
      // Check for missing alt attributes
      const images = document.querySelectorAll('img');
      images.forEach((img, index) => {
        if (!img.alt && !img.getAttribute('aria-label')) {
          issues.push({
            type: 'missing_alt_text',
            severity: 'medium',
            element: `img:nth-child(${index + 1})`,
            description: 'Image missing alt text'
          });
        }
      });

      // Check for missing form labels
      const inputs = document.querySelectorAll('input, textarea, select');
      inputs.forEach((input, index) => {
        if (!input.labels?.length && !input.getAttribute('aria-label')) {
          issues.push({
            type: 'missing_form_label',
            severity: 'high',
            element: `${input.tagName.toLowerCase()}:nth-child(${index + 1})`,
            description: 'Form control missing label'
          });
        }
      });

      // Check for heading structure
      const headings = document.querySelectorAll('h1, h2, h3, h4, h5, h6');
      let previousLevel = 0;
      headings.forEach((heading, index) => {
        const level = parseInt(heading.tagName.charAt(1));
        if (level > previousLevel + 1) {
          issues.push({
            type: 'heading_structure',
            severity: 'medium',
            element: `${heading.tagName.toLowerCase()}:nth-child(${index + 1})`,
            description: 'Heading level skipped'
          });
        }
        previousLevel = level;
      });

      return issues;
    });

    // Record accessibility issues
    for (const issue of accessibilityIssues) {
      await this.recordAccessibilityIssue(db, sessionId, issue.type, issue.severity, issue.element, issue.description);
    }

    await this.updateSessionStatus(db, sessionId, 'running', 80);
  }

  static async runQuickCheck(sessionId, page, db) {
    await this.updateSessionStatus(db, sessionId, 'running', 50);
    
    // Basic page load test
    await this.testPageLoad(sessionId, page, db);
    
    await this.updateSessionStatus(db, sessionId, 'running', 80);
  }

  static async testPageLoad(sessionId, page, db) {
    // Check if page loaded successfully
    const title = await page.title();
    const url = page.url();
    
    if (!title) {
      throw new Error('Page has no title');
    }

    return { title, url };
  }

  static async testBasicPerformance(sessionId, page, db) {
    const metrics = await page.evaluate(() => {
      const navigation = performance.getEntriesByType('navigation')[0];
      return {
        loadTime: navigation.loadEventEnd - navigation.fetchStart,
        domContentLoaded: navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart
      };
    });

    // Record basic performance metrics
    await this.recordPerformanceMetric(db, sessionId, 'page_load_time', metrics.loadTime, 'ms');
    await this.recordPerformanceMetric(db, sessionId, 'dom_content_loaded', metrics.domContentLoaded, 'ms');

    return metrics;
  }

  static async testBasicAccessibility(sessionId, page, db) {
    const hasH1 = await page.locator('h1').count() > 0;
    const hasMainLandmark = await page.locator('main, [role="main"]').count() > 0;
    
    if (!hasH1) {
      await this.recordAccessibilityIssue(db, sessionId, 'missing_h1', 'high', 'html', 'Page missing H1 heading');
    }
    
    if (!hasMainLandmark) {
      await this.recordAccessibilityIssue(db, sessionId, 'missing_main', 'medium', 'html', 'Page missing main landmark');
    }

    return { hasH1, hasMainLandmark };
  }

  static async testFormDetection(sessionId, page, db) {
    const forms = await page.locator('form').count();
    const inputs = await page.locator('input, textarea, select').count();
    
    return { forms, inputs };
  }

  static async testLinkValidation(sessionId, page, db) {
    const links = await page.evaluate(() => {
      const anchors = document.querySelectorAll('a[href]');
      return Array.from(anchors).map(a => ({
        href: a.href,
        text: a.textContent.trim(),
        external: !a.href.startsWith(window.location.origin)
      }));
    });

    return { totalLinks: links.length, externalLinks: links.filter(l => l.external).length };
  }

  static async takeScreenshot(sessionId, page, db) {
    const screenshotDir = path.join(__dirname, '..', 'screenshots');
    if (!fs.existsSync(screenshotDir)) {
      fs.mkdirSync(screenshotDir, { recursive: true });
    }

    const filename = `screenshot-${sessionId}-${Date.now()}.png`;
    const filepath = path.join(screenshotDir, filename);
    
    await page.screenshot({ path: filepath, fullPage: true });
    
    return { screenshotPath: filepath, filename };
  }

  // Database helper methods
  static async updateSessionStatus(db, sessionId, status, progress = null, completedAt = null, errorMessage = null) {
    return new Promise((resolve, reject) => {
      let sql = 'UPDATE test_sessions SET status = ?, updated_at = CURRENT_TIMESTAMP';
      const params = [status];

      if (progress !== null) {
        sql += ', progress = ?';
        params.push(progress);
      }

      if (completedAt) {
        sql += ', completed_at = ?';
        params.push(completedAt);
      }

      if (errorMessage) {
        sql += ', error_message = ?';
        params.push(errorMessage);
      }

      sql += ' WHERE id = ?';
      params.push(sessionId);

      db.run(sql, params, function(err) {
        if (err) reject(err);
        else resolve(this.changes);
      });
    });
  }

  static async recordTestResult(db, sessionId, testName, status, duration = null, errorDetails = null) {
    return new Promise((resolve, reject) => {
      const id = uuidv4();
      db.run(
        `INSERT INTO test_results (id, session_id, test_name, status, duration, error_details)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [id, sessionId, testName, status, duration, errorDetails],
        function(err) {
          if (err) reject(err);
          else resolve(id);
        }
      );
    });
  }

  static async recordPerformanceMetric(db, sessionId, metricName, metricValue, unit = null) {
    return new Promise((resolve, reject) => {
      const id = uuidv4();
      db.run(
        `INSERT INTO performance_metrics (id, session_id, metric_name, metric_value, unit)
         VALUES (?, ?, ?, ?, ?)`,
        [id, sessionId, metricName, metricValue, unit],
        function(err) {
          if (err) reject(err);
          else resolve(id);
        }
      );
    });
  }

  static async recordAccessibilityIssue(db, sessionId, issueType, severity, elementSelector = null, description = null) {
    return new Promise((resolve, reject) => {
      const id = uuidv4();
      db.run(
        `INSERT INTO accessibility_issues (id, session_id, issue_type, severity, element_selector, description)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [id, sessionId, issueType, severity, elementSelector, description],
        function(err) {
          if (err) reject(err);
          else resolve(id);
        }
      );
    });
  }
}

module.exports = TestService;
