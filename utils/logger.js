/**
 * Logger utility using Winston
 * Provides structured logging for the application
 */

const winston = require('winston');
const path = require('path');

// Define log format
const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.splat(),
  winston.format.json()
);

// Console format for development
const consoleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    let msg = `${timestamp} [${level}]: ${message}`;
    if (Object.keys(meta).length > 0) {
      msg += ` ${JSON.stringify(meta, null, 2)}`;
    }
    return msg;
  })
);

// Create logger instance
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: logFormat,
  defaultMeta: { service: 'orion-lead-generation' },
  transports: [
    // Write all logs to console
    new winston.transports.Console({
      format: consoleFormat
    }),
    // Write all logs with importance level of `error` or less to `error.log`
    new winston.transports.File({ 
      filename: path.join(__dirname, '../logs/error.log'), 
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
    // Write all logs to `combined.log`
    new winston.transports.File({ 
      filename: path.join(__dirname, '../logs/combined.log'),
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    })
  ],
  exceptionHandlers: [
    new winston.transports.File({ 
      filename: path.join(__dirname, '../logs/exceptions.log') 
    })
  ],
  rejectionHandlers: [
    new winston.transports.File({ 
      filename: path.join(__dirname, '../logs/rejections.log') 
    })
  ]
});

// Helper functions for common log patterns
logger.apiRequest = (req, additionalInfo = {}) => {
  logger.info('API Request', {
    method: req.method,
    path: req.path,
    ip: req.ip,
    userAgent: req.get('user-agent'),
    ...additionalInfo
  });
};

logger.apiResponse = (req, statusCode, additionalInfo = {}) => {
  logger.info('API Response', {
    method: req.method,
    path: req.path,
    statusCode,
    ...additionalInfo
  });
};

logger.apiError = (req, error, additionalInfo = {}) => {
  logger.error('API Error', {
    method: req.method,
    path: req.path,
    error: error.message,
    stack: error.stack,
    ...additionalInfo
  });
};

logger.ollamaRequest = (prompt, additionalInfo = {}) => {
  logger.info('Ollama Request', {
    promptLength: prompt.length,
    ...additionalInfo
  });
};

logger.ollamaResponse = (response, additionalInfo = {}) => {
  logger.info('Ollama Response', {
    responseLength: response?.length,
    ...additionalInfo
  });
};

logger.googleSheetsOperation = (operation, additionalInfo = {}) => {
  logger.info('Google Sheets Operation', {
    operation,
    ...additionalInfo
  });
};

logger.scrapingOperation = (query, additionalInfo = {}) => {
  logger.info('Scraping Operation', {
    query,
    ...additionalInfo
  });
};

module.exports = logger;
