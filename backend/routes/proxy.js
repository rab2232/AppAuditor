const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const router = express.Router();

// Proxy endpoint to bypass X-Frame-Options
router.use('/proxy/:url(*)', (req, res, next) => {
  const targetUrl = decodeURIComponent(req.params.url);
  
  // Validate URL
  try {
    new URL(targetUrl);
  } catch (error) {
    return res.status(400).json({ error: 'Invalid URL' });
  }

  // Create proxy middleware
  const proxy = createProxyMiddleware({
    target: targetUrl,
    changeOrigin: true,
    pathRewrite: {
      '^/api/proxy/.*': '', // Remove the proxy path
    },
    onProxyRes: (proxyRes, req, res) => {
      // Remove X-Frame-Options to allow iframe embedding
      delete proxyRes.headers['x-frame-options'];
      delete proxyRes.headers['X-Frame-Options'];
      
      // Remove Content Security Policy that might block framing
      delete proxyRes.headers['content-security-policy'];
      delete proxyRes.headers['Content-Security-Policy'];
      
      // Add CORS headers
      proxyRes.headers['Access-Control-Allow-Origin'] = '*';
      proxyRes.headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, OPTIONS';
      proxyRes.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization';
    },
    onError: (err, req, res) => {
      console.error('Proxy error:', err);
      res.status(500).json({ error: 'Proxy request failed' });
    }
  });

  proxy(req, res, next);
});

module.exports = router;
