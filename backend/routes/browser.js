const express = require('express');
const { chromium } = require('playwright');
const router = express.Router();

// Store active browser sessions
const browserSessions = new Map();

// POST /api/browser/start - Start a new browser session
router.post('/start', async (req, res) => {
  try {
    const { sessionId, url = 'https://ctfiler.onrender.com' } = req.body;
    
    // Launch browser
    const browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    
    const context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    });
    
    const page = await context.newPage();
    
    // Store session
    browserSessions.set(sessionId, { browser, context, page, actions: [] });
    
    // Navigate to URL
    await page.goto(url, { waitUntil: 'networkidle' });
    
    // Take screenshot
    const screenshot = await page.screenshot({ 
      encoding: 'base64',
      fullPage: false 
    });
    
    res.json({
      success: true,
      sessionId,
      screenshot: `data:image/png;base64,${screenshot}`,
      url: page.url(),
      title: await page.title()
    });
    
  } catch (error) {
    console.error('Browser start error:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/browser/action - Perform an action
router.post('/action', async (req, res) => {
  try {
    const { sessionId, action, selector, value, coordinates } = req.body;
    
    const session = browserSessions.get(sessionId);
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }
    
    const { page } = session;
    let result = {};
    
    switch (action) {
      case 'click':
        if (coordinates) {
          await page.mouse.click(coordinates.x, coordinates.y);
        } else if (selector) {
          await page.click(selector);
        }
        break;
        
      case 'type':
        if (selector && value) {
          await page.fill(selector, value);
        }
        break;
        
      case 'navigate':
        await page.goto(value, { waitUntil: 'networkidle' });
        break;
        
      case 'scroll':
        await page.mouse.wheel(0, coordinates?.y || 100);
        break;
        
      case 'hover':
        if (selector) {
          await page.hover(selector);
        }
        break;
        
      default:
        return res.status(400).json({ error: 'Unknown action' });
    }
    
    // Wait a moment for page to update
    await page.waitForTimeout(500);
    
    // Take new screenshot
    const screenshot = await page.screenshot({ 
      encoding: 'base64',
      fullPage: false 
    });
    
    // Record action
    const actionRecord = {
      id: Date.now().toString(),
      timestamp: Date.now(),
      action,
      selector,
      value,
      coordinates,
      url: page.url()
    };
    
    session.actions.push(actionRecord);
    
    res.json({
      success: true,
      screenshot: `data:image/png;base64,${screenshot}`,
      url: page.url(),
      title: await page.title(),
      action: actionRecord
    });
    
  } catch (error) {
    console.error('Browser action error:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/browser/screenshot/:sessionId - Get current screenshot
router.get('/screenshot/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const session = browserSessions.get(sessionId);
    
    if (!session) {
      return res.status(404).json({ error: 'Session not found' });
    }
    
    const screenshot = await session.page.screenshot({ 
      encoding: 'base64',
      fullPage: false 
    });
    
    res.json({
      screenshot: `data:image/png;base64,${screenshot}`,
      url: session.page.url(),
      title: await session.page.title()
    });
    
  } catch (error) {
    console.error('Screenshot error:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/browser/actions/:sessionId - Get recorded actions
router.get('/actions/:sessionId', (req, res) => {
  const { sessionId } = req.params;
  const session = browserSessions.get(sessionId);
  
  if (!session) {
    return res.status(404).json({ error: 'Session not found' });
  }
  
  res.json({ actions: session.actions });
});

// DELETE /api/browser/:sessionId - Close browser session
router.delete('/:sessionId', async (req, res) => {
  try {
    const { sessionId } = req.params;
    const session = browserSessions.get(sessionId);
    
    if (session) {
      await session.browser.close();
      browserSessions.delete(sessionId);
    }
    
    res.json({ success: true });
    
  } catch (error) {
    console.error('Browser close error:', error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
