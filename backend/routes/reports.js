const express = require('express');
const path = require('path');
const fs = require('fs');
const PDFDocument = require('pdfkit');

const router = express.Router();

// GET /api/reports/test-report/:id
router.get('/test-report/:id', async (req, res) => {
  try {
    const sessionId = req.params.id;
    const format = req.query.format || 'json'; // json or pdf

    // Get test session data
    req.db.get(
      `SELECT * FROM test_sessions WHERE id = ?`,
      [sessionId],
      async (err, session) => {
        if (err) {
          console.error('Database error:', err);
          return res.status(500).json({ error: 'Failed to fetch test session' });
        }

        if (!session) {
          return res.status(404).json({ error: 'Test session not found' });
        }

        // Get all related data
        const [testResults, performanceMetrics, accessibilityIssues] = await Promise.all([
          getTestResults(req.db, sessionId),
          getPerformanceMetrics(req.db, sessionId),
          getAccessibilityIssues(req.db, sessionId)
        ]);

        const reportData = {
          session,
          testResults,
          performanceMetrics,
          accessibilityIssues,
          generatedAt: new Date().toISOString()
        };

        if (format === 'pdf') {
          // Generate PDF report
          const pdfBuffer = await generatePDFReport(reportData);
          
          res.setHeader('Content-Type', 'application/pdf');
          res.setHeader('Content-Disposition', `attachment; filename="test-report-${sessionId}.pdf"`);
          res.send(pdfBuffer);
        } else {
          // Return JSON report
          res.json(reportData);
        }
      }
    );

  } catch (error) {
    console.error('Error generating report:', error);
    res.status(500).json({ error: 'Failed to generate report' });
  }
});

// GET /api/reports/summary
router.get('/summary', (req, res) => {
  try {
    const timeframe = req.query.timeframe || '7d'; // 7d, 30d, 90d
    
    // Calculate date range
    const now = new Date();
    const daysAgo = timeframe === '30d' ? 30 : timeframe === '90d' ? 90 : 7;
    const startDate = new Date(now.getTime() - (daysAgo * 24 * 60 * 60 * 1000));

    const queries = [
      // Total sessions
      `SELECT COUNT(*) as total_sessions FROM test_sessions WHERE created_at >= ?`,
      // Completed sessions
      `SELECT COUNT(*) as completed_sessions FROM test_sessions WHERE status = 'completed' AND created_at >= ?`,
      // Failed sessions
      `SELECT COUNT(*) as failed_sessions FROM test_sessions WHERE status = 'failed' AND created_at >= ?`,
      // Average test duration
      `SELECT AVG(CAST((julianday(completed_at) - julianday(created_at)) * 24 * 60 * 60 * 1000 AS INTEGER)) as avg_duration 
       FROM test_sessions WHERE status = 'completed' AND created_at >= ?`,
      // Most tested domains
      `SELECT SUBSTR(url, 1, INSTR(url || '/', '/', 9) - 1) as domain, COUNT(*) as count 
       FROM test_sessions WHERE created_at >= ? 
       GROUP BY domain ORDER BY count DESC LIMIT 5`
    ];

    const results = {};
    let completed = 0;

    queries.forEach((query, index) => {
      req.db.get(query, [startDate.toISOString()], (err, row) => {
        if (err) {
          console.error('Database error:', err);
          return;
        }

        switch (index) {
          case 0: results.totalSessions = row.total_sessions; break;
          case 1: results.completedSessions = row.completed_sessions; break;
          case 2: results.failedSessions = row.failed_sessions; break;
          case 3: results.avgDuration = row.avg_duration; break;
        }

        completed++;
        if (completed === 4) {
          // Get domains separately since it returns multiple rows
          req.db.all(queries[4], [startDate.toISOString()], (err, rows) => {
            if (!err) {
              results.topDomains = rows || [];
            }
            results.timeframe = timeframe;
            results.successRate = results.totalSessions > 0 
              ? (results.completedSessions / results.totalSessions * 100).toFixed(2)
              : 0;
            res.json(results);
          });
        }
      });
    });

  } catch (error) {
    console.error('Error generating summary:', error);
    res.status(500).json({ error: 'Failed to generate summary' });
  }
});

// Helper functions
function getTestResults(db, sessionId) {
  return new Promise((resolve, reject) => {
    db.all(
      `SELECT * FROM test_results WHERE session_id = ? ORDER BY created_at`,
      [sessionId],
      (err, rows) => {
        if (err) reject(err);
        else resolve(rows || []);
      }
    );
  });
}

function getPerformanceMetrics(db, sessionId) {
  return new Promise((resolve, reject) => {
    db.all(
      `SELECT * FROM performance_metrics WHERE session_id = ? ORDER BY metric_name`,
      [sessionId],
      (err, rows) => {
        if (err) reject(err);
        else resolve(rows || []);
      }
    );
  });
}

function getAccessibilityIssues(db, sessionId) {
  return new Promise((resolve, reject) => {
    db.all(
      `SELECT * FROM accessibility_issues WHERE session_id = ? ORDER BY severity, issue_type`,
      [sessionId],
      (err, rows) => {
        if (err) reject(err);
        else resolve(rows || []);
      }
    );
  });
}

async function generatePDFReport(reportData) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument();
      const buffers = [];

      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', () => {
        const pdfBuffer = Buffer.concat(buffers);
        resolve(pdfBuffer);
      });

      // Header
      doc.fontSize(20).text('Copilot Auditor - Test Report', 50, 50);
      doc.fontSize(12).text(`Generated: ${new Date(reportData.generatedAt).toLocaleString()}`, 50, 80);
      
      // Session Info
      doc.fontSize(16).text('Test Session Information', 50, 120);
      doc.fontSize(10);
      doc.text(`Session ID: ${reportData.session.id}`, 50, 145);
      doc.text(`URL: ${reportData.session.url}`, 50, 160);
      doc.text(`Test Type: ${reportData.session.test_type}`, 50, 175);
      doc.text(`Status: ${reportData.session.status}`, 50, 190);
      doc.text(`Progress: ${reportData.session.progress}%`, 50, 205);
      
      let yPosition = 240;

      // Test Results
      if (reportData.testResults.length > 0) {
        doc.fontSize(14).text('Test Results', 50, yPosition);
        yPosition += 25;
        
        reportData.testResults.forEach(result => {
          doc.fontSize(10);
          doc.text(`• ${result.test_name}: ${result.status}`, 60, yPosition);
          if (result.duration) {
            doc.text(`  Duration: ${result.duration}ms`, 70, yPosition + 12);
          }
          yPosition += result.duration ? 30 : 18;
        });
        yPosition += 10;
      }

      // Performance Metrics
      if (reportData.performanceMetrics.length > 0) {
        doc.fontSize(14).text('Performance Metrics', 50, yPosition);
        yPosition += 25;
        
        reportData.performanceMetrics.forEach(metric => {
          doc.fontSize(10);
          doc.text(`• ${metric.metric_name}: ${metric.metric_value} ${metric.unit || ''}`, 60, yPosition);
          yPosition += 18;
        });
        yPosition += 10;
      }

      // Accessibility Issues
      if (reportData.accessibilityIssues.length > 0) {
        doc.fontSize(14).text('Accessibility Issues', 50, yPosition);
        yPosition += 25;
        
        reportData.accessibilityIssues.forEach(issue => {
          doc.fontSize(10);
          doc.text(`• [${issue.severity.toUpperCase()}] ${issue.issue_type}`, 60, yPosition);
          if (issue.description) {
            doc.text(`  ${issue.description}`, 70, yPosition + 12);
            yPosition += 30;
          } else {
            yPosition += 18;
          }
        });
      }

      doc.end();

    } catch (error) {
      reject(error);
    }
  });
}

module.exports = router;
