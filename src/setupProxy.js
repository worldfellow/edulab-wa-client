const { createProxyMiddleware } = require('http-proxy-middleware');

const API_BASE_URL = process.env.VITE_API_BASE_URL || process.env.REACT_APP_API_BASE_URL || 'https://communication.edulab.in';

module.exports = function(app) {
  app.use(
    ['/api', '/v2'],
    createProxyMiddleware({
      target: API_BASE_URL,
      changeOrigin: true,
    })
  );
};
