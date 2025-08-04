const express = require('express');
const { v4: uuidv4 } = require('uuid');
const TestService = require('../services/testService');

const router = express.Router();

// POST /api/tests/start-test
router.post('/start-test', async (req, res) => {
  try {
    const { url, testType = 'full-scan' } = req.body;

    // Validate input
    if (!url) {
      return res.status(400).json({ error: 'URL is required' });
    }

    // Validate URL format
    try {
      new URL(url);
    } catch {
      return res.status(400).json({ error: 'Invalid URL format' });
    }

    const sessionId = uuidv4();
    
    // Create test session in database
    const stmt = req.db.prepare(`
      INSERT INTO test_sessions (id, url, test_type, status, progress)
      VALUES (?, ?, ?, 'running', 0)
    `);
    
    stmt.run([sessionId, url, testType], function(err) {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Failed to create test session' });
      }

      // Start the test asynchronously
      TestService.runTest(sessionId, url, testType, req.db)
        .catch(error => {
          console.error('Test execution error:', error);
          // Update session status to failed
          req.db.run(
            `UPDATE test_sessions SET status = 'failed', error_message = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
            [error.message, sessionId]
          );
        });

      res.json({
        sessionId,
        status: 'running',
        message: 'Test session started successfully'
      });
    });

    stmt.finalize();

  } catch (error) {
    console.error('Error starting test:', error);
    res.status(500).json({ error: 'Failed to start test session' });
  }
});

// GET /api/tests/test-status/:id
router.get('/test-status/:id', (req, res) => {
  try {
    const sessionId = req.params.id;

    req.db.get(
      `SELECT id, url, test_type, status, progress, created_at, updated_at, completed_at, error_message 
       FROM test_sessions WHERE id = ?`,
      [sessionId],
      (err, row) => {
        if (err) {
          console.error('Database error:', err);
          return res.status(500).json({ error: 'Failed to fetch test status' });
        }

        if (!row) {
          return res.status(404).json({ error: 'Test session not found' });
        }

        // Get additional test results if completed
        if (row.status === 'completed' || row.status === 'failed') {
          req.db.all(
            `SELECT test_name, status, duration, error_details FROM test_results WHERE session_id = ?`,
            [sessionId],
            (err, results) => {
              if (err) {
                console.error('Database error:', err);
                return res.json(row);
              }

              res.json({
                ...row,
                testResults: results || []
              });
            }
          );
        } else {
          res.json(row);
        }
      }
    );

  } catch (error) {
    console.error('Error fetching test status:', error);
    res.status(500).json({ error: 'Failed to fetch test status' });
  }
});

// GET /api/tests/sessions
router.get('/sessions', (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const offset = parseInt(req.query.offset) || 0;

    req.db.all(
      `SELECT id, url, test_type, status, progress, created_at, updated_at, completed_at 
       FROM test_sessions 
       ORDER BY created_at DESC 
       LIMIT ? OFFSET ?`,
      [limit, offset],
      (err, rows) => {
        if (err) {
          console.error('Database error:', err);
          return res.status(500).json({ error: 'Failed to fetch test sessions' });
        }

        res.json({
          sessions: rows || [],
          pagination: {
            limit,
            offset,
            hasMore: rows && rows.length === limit
          }
        });
      }
    );

  } catch (error) {
    console.error('Error fetching test sessions:', error);
    res.status(500).json({ error: 'Failed to fetch test sessions' });
  }
});

// DELETE /api/tests/session/:id
router.delete('/session/:id', (req, res) => {
  try {
    const sessionId = req.params.id;

    // Delete in transaction to maintain referential integrity
    req.db.serialize(() => {
      req.db.run('BEGIN TRANSACTION');
      
      req.db.run('DELETE FROM accessibility_issues WHERE session_id = ?', [sessionId]);
      req.db.run('DELETE FROM performance_metrics WHERE session_id = ?', [sessionId]);
      req.db.run('DELETE FROM test_results WHERE session_id = ?', [sessionId]);
      req.db.run('DELETE FROM test_sessions WHERE id = ?', [sessionId], function(err) {
        if (err) {
          req.db.run('ROLLBACK');
          console.error('Database error:', err);
          return res.status(500).json({ error: 'Failed to delete test session' });
        }

        if (this.changes === 0) {
          req.db.run('ROLLBACK');
          return res.status(404).json({ error: 'Test session not found' });
        }

        req.db.run('COMMIT');
        res.json({ message: 'Test session deleted successfully' });
      });
    });

  } catch (error) {
    console.error('Error deleting test session:', error);
    res.status(500).json({ error: 'Failed to delete test session' });
  }
});

// POST /api/tests/save-actions
router.post('/save-actions', async (req, res) => {
  try {
    const { name, description, actions, metadata } = req.body;

    // Validate input
    if (!name || !actions || !Array.isArray(actions)) {
      return res.status(400).json({ error: 'Name and actions array are required' });
    }

    const testId = uuidv4();
    
    // Save test actions to database
    const stmt = req.db.prepare(`
      INSERT INTO saved_tests (id, name, description, actions, metadata, created_at)
      VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    `);
    
    stmt.run([
      testId, 
      name, 
      description || '', 
      JSON.stringify(actions), 
      JSON.stringify(metadata || {})
    ], function(err) {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: 'Failed to save test actions' });
      }

      res.json({
        message: 'Test actions saved successfully',
        testId
      });
    });

  } catch (error) {
    console.error('Error saving test actions:', error);
    res.status(500).json({ error: 'Failed to save test actions' });
  }
});

module.exports = router;
