/**
 * Local Development Server for Orion Lead Generation
 * This server is for local development only. Production uses Vercel serverless functions.
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const logger = require('./utils/logger');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Request logging middleware
app.use((req, res, next) => {
  logger.apiRequest(req);
  next();
});

// Import API handlers
const generateTodos = require('./api/generate-todos.js');
const findLeads = require('./api/find-leads.js');
const googleSheets = require('./api/google-sheets.js');
const testWorkflow = require('./api/test-workflow.js');
const chat = require('./api/chat.js');

// Health check endpoint
app.get('/', (req, res) => {
  res.json({
    status: 'online',
    service: 'Orion Lead Generation API',
    version: '1.0.0',
    endpoints: [
      'POST /api/chat (Simple chat with Orion - fast, no task generation)',
      'POST /api/generate-todos (Generate tasks for lead generation)', 
      'POST /api/find-leads (Scrape Google Maps for leads)', 
      'POST /api/google-sheets (Save leads to Google Sheets)', 
      'GET /api/google-sheets (Check Google Sheets connection)',
      'POST /api/test-workflow (All-in-one test)'
    ]
  });
});

// API Routes
app.all('/api/chat', (req, res) => {
  return chat.default(req, res);
});

app.all('/api/generate-todos', (req, res) => {
  return generateTodos.default(req, res);
});

app.all('/api/find-leads', (req, res) => {
  return findLeads.default(req, res);
});

app.all('/api/google-sheets', (req, res) => {
  return googleSheets.default(req, res);
});

app.all('/api/test-workflow', (req, res) => {
  return testWorkflow.default(req, res);
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Endpoint not found',
    path: req.path,
    availableEndpoints: [
      'POST /api/chat',
      'POST /api/generate-todos',
      'POST /api/find-leads',
      'POST /api/google-sheets',
      'GET /api/google-sheets',
      'POST /api/test-workflow'
    ]
  });
});

// Error handler
app.use((err, req, res, next) => {
  logger.apiError(req, err);
  res.status(500).json({
    error: 'Internal server error',
    message: err.message
  });
});

// Start server
app.listen(PORT, () => {
  logger.info('Server started', {
    port: PORT,
    environment: process.env.NODE_ENV || 'development',
    ollamaEndpoint: process.env.OLLAMA_ENDPOINT || 'http://localhost:11435'
  });
  console.log(`
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║   🚀 Orion Lead Generation API - Running Locally         ║
║                                                           ║
║   Server:    http://localhost:${PORT}                        ║
║   Status:    ✓ Ready                                      ║
║                                                           ║
║   Endpoints:                                              ║
║   • POST /api/generate-todos                              ║
║   • POST /api/find-leads                                  ║
║   • POST /api/google-sheets                               ║
║   • GET  /api/google-sheets                               ║
║                                                           ║
║   Environment:                                            ║
║   • OLLAMA_ENDPOINT: ${process.env.OLLAMA_ENDPOINT || 'Not set'}   ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
  `);
  console.log('Press Ctrl+C to stop\n');
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('\n👋 Shutting down gracefully...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('\n👋 Shutting down gracefully...');
  process.exit(0);
});
