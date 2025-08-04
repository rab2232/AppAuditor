const express = require('express');
const fetch = require('node-fetch');
const router = express.Router();

// Simple fetch-based proxy to bypass X-Frame-Options
router.get('/*', async (req, res) => {
  try {
    // Extract the target URL from the path
    const targetUrl = req.originalUrl.replace('/api/proxy/', '');
    
    console.log('Proxy request for:', targetUrl);
    
    // Validate URL
    try {
      new URL(targetUrl);
    } catch (error) {
      return res.status(400).json({ error: 'Invalid URL' });
    }

    // Fetch the content
    const response = await fetch(targetUrl, {
      method: req.method,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });

    // Get the content
    const content = await response.text();
    
    // Set headers to allow iframe embedding
    res.set({
      'Content-Type': response.headers.get('content-type') || 'text/html',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      // Explicitly remove X-Frame-Options
      'X-Frame-Options': undefined
    });

    // Send the content
    res.send(content);
    
  } catch (error) {
    console.error('Proxy error:', error.message);
    res.status(500).json({ error: 'Proxy request failed: ' + error.message });
  }
});

module.exports = router;
