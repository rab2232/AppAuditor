const express = require('express');
const { v4: uuidv4 } = require('uuid');
const ActionService = require('../services/actionService');

const router = express.Router();

// POST /api/actions/execute-action
router.post('/execute-action', async (req, res) => {
  try {
    const { selector, actionType, value, url, options = {} } = req.body;

    // Validate input
    if (!selector || !actionType) {
      return res.status(400).json({ 
        error: 'Selector and actionType are required' 
      });
    }

    const validActions = ['click', 'type', 'select', 'hover', 'scroll', 'wait', 'screenshot'];
    if (!validActions.includes(actionType)) {
      return res.status(400).json({ 
        error: `Invalid actionType. Must be one of: ${validActions.join(', ')}` 
      });
    }

    // If type action, value is required
    if (actionType === 'type' && !value) {
      return res.status(400).json({ 
        error: 'Value is required for type actions' 
      });
    }

    const actionId = uuidv4();
    
    try {
      // Execute the action
      const result = await ActionService.executeAction({
        id: actionId,
        selector,
        actionType,
        value,
        url,
        options
      });

      res.json({
        actionId,
        status: 'success',
        result,
        timestamp: new Date().toISOString()
      });

    } catch (actionError) {
      console.error('Action execution error:', actionError);
      
      res.status(500).json({
        actionId,
        status: 'failed',
        error: actionError.message,
        timestamp: new Date().toISOString()
      });
    }

  } catch (error) {
    console.error('Error executing action:', error);
    res.status(500).json({ 
      error: 'Failed to execute action',
      details: error.message 
    });
  }
});

// POST /api/actions/batch-execute
router.post('/batch-execute', async (req, res) => {
  try {
    const { actions, url, options = {} } = req.body;

    if (!actions || !Array.isArray(actions) || actions.length === 0) {
      return res.status(400).json({ 
        error: 'Actions array is required and must not be empty' 
      });
    }

    const batchId = uuidv4();
    const results = [];

    try {
      // Execute actions sequentially
      for (const [index, action] of actions.entries()) {
        const actionId = uuidv4();
        
        try {
          const result = await ActionService.executeAction({
            id: actionId,
            ...action,
            url: action.url || url,
            options: { ...options, ...action.options }
          });

          results.push({
            index,
            actionId,
            status: 'success',
            result,
            action: action
          });

        } catch (actionError) {
          results.push({
            index,
            actionId,
            status: 'failed',
            error: actionError.message,
            action: action
          });

          // Stop execution on error unless continueOnError is true
          if (!options.continueOnError) {
            break;
          }
        }
      }

      const successCount = results.filter(r => r.status === 'success').length;
      const failureCount = results.filter(r => r.status === 'failed').length;

      res.json({
        batchId,
        status: failureCount === 0 ? 'success' : 'partial',
        summary: {
          total: actions.length,
          executed: results.length,
          successful: successCount,
          failed: failureCount
        },
        results,
        timestamp: new Date().toISOString()
      });

    } catch (batchError) {
      console.error('Batch execution error:', batchError);
      
      res.status(500).json({
        batchId,
        status: 'failed',
        error: batchError.message,
        results,
        timestamp: new Date().toISOString()
      });
    }

  } catch (error) {
    console.error('Error executing batch actions:', error);
    res.status(500).json({ 
      error: 'Failed to execute batch actions',
      details: error.message 
    });
  }
});

// GET /api/actions/available-actions
router.get('/available-actions', (req, res) => {
  try {
    const availableActions = {
      click: {
        description: 'Click on an element',
        parameters: ['selector'],
        optionalParameters: ['button', 'delay']
      },
      type: {
        description: 'Type text into an input field',
        parameters: ['selector', 'value'],
        optionalParameters: ['delay']
      },
      select: {
        description: 'Select an option from a dropdown',
        parameters: ['selector', 'value'],
        optionalParameters: []
      },
      hover: {
        description: 'Hover over an element',
        parameters: ['selector'],
        optionalParameters: ['position']
      },
      scroll: {
        description: 'Scroll the page or an element',
        parameters: ['selector'],
        optionalParameters: ['direction', 'amount']
      },
      wait: {
        description: 'Wait for an element or time',
        parameters: ['selector'],
        optionalParameters: ['timeout', 'state']
      },
      screenshot: {
        description: 'Take a screenshot',
        parameters: [],
        optionalParameters: ['selector', 'fullPage']
      }
    };

    res.json({
      availableActions,
      examples: [
        {
          actionType: 'click',
          selector: '#submit-button',
          description: 'Click the submit button'
        },
        {
          actionType: 'type',
          selector: 'input[name="email"]',
          value: 'user@example.com',
          description: 'Type email into input field'
        },
        {
          actionType: 'wait',
          selector: '.loading-spinner',
          options: { state: 'hidden', timeout: 5000 },
          description: 'Wait for loading spinner to disappear'
        }
      ]
    });

  } catch (error) {
    console.error('Error fetching available actions:', error);
    res.status(500).json({ error: 'Failed to fetch available actions' });
  }
});

// POST /api/actions/validate-selector
router.post('/validate-selector', async (req, res) => {
  try {
    const { selector, url } = req.body;

    if (!selector) {
      return res.status(400).json({ error: 'Selector is required' });
    }

    try {
      const validation = await ActionService.validateSelector(selector, url);
      
      res.json({
        selector,
        isValid: validation.isValid,
        elementCount: validation.elementCount,
        suggestions: validation.suggestions || [],
        timestamp: new Date().toISOString()
      });

    } catch (validationError) {
      res.json({
        selector,
        isValid: false,
        error: validationError.message,
        timestamp: new Date().toISOString()
      });
    }

  } catch (error) {
    console.error('Error validating selector:', error);
    res.status(500).json({ error: 'Failed to validate selector' });
  }
});

module.exports = router;
