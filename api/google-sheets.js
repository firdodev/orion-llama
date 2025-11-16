/**
 * Vercel Serverless Function: Google Sheets Integration
 * Handles writing leads to Google Sheets using OAuth tokens from frontend
 */

let logger;
try {
  logger = require('../utils/logger');
} catch (e) {
  logger = {
    info: () => {},
    warn: () => {},
    error: () => {},
    apiError: () => {},
    googleSheetsOperation: () => {}
  };
}

export default async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization'
  );

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  // Get OAuth token from Authorization header
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    logger.warn('Missing or invalid authorization token');
    return res.status(401).json({
      success: false,
      error: 'Missing or invalid authorization token',
      message: 'Please provide OAuth token in Authorization header as: Bearer YOUR_TOKEN'
    });
  }

  const accessToken = authHeader.replace('Bearer ', '');

  logger.info('Google Sheets request', { 
    method: req.method,
    hasToken: !!accessToken
  });

  if (req.method === 'POST') {
    return await writeLeadsToSheet(req, res, accessToken);
  } else if (req.method === 'GET') {
    return await checkSheetConnection(req, res, accessToken);
  } else {
    return res.status(405).json({ error: 'Method not allowed' });
  }
}

/**
 * Write leads to Google Sheet
 */
async function writeLeadsToSheet(req, res, accessToken) {
  try {
    const {
      leads,
      spreadsheetId,
      sheetName = 'Leads',
      cofounderName = 'Orion',
      userName,
      businessName
    } = req.body;

    if (!leads || !Array.isArray(leads) || leads.length === 0) {
      return res.status(400).json({ 
        success: false,
        error: 'leads array is required and must not be empty' 
      });
    }

    let finalSpreadsheetId = spreadsheetId;

    // Create new spreadsheet if no ID provided
    if (!finalSpreadsheetId) {
      const title = `${businessName || userName || 'Orion'} - Leads - ${new Date().toLocaleDateString()}`;
      
      const createResponse = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          properties: {
            title: title
          },
          sheets: [{
            properties: {
              title: sheetName
            }
          }]
        })
      });

      if (!createResponse.ok) {
        const errorData = await createResponse.json();
        return res.status(createResponse.status).json({
          success: false,
          error: 'Failed to create new spreadsheet',
          message: errorData.error?.message || 'Unable to create spreadsheet',
          details: errorData
        });
      }

      const newSpreadsheet = await createResponse.json();
      finalSpreadsheetId = newSpreadsheet.spreadsheetId;
    }

    // Prepare data for Google Sheets
    // First row is headers
    const headers = [
      'ID',
      'Business Name',
      'Address',
      'Phone',
      'Email',
      'Website',
      'Rating',
      'Reviews',
      'Category',
      'Status',
      'Added Date'
    ];

    // Convert leads to rows
    const rows = leads.map(lead => [
      lead.id || '',
      lead.businessName || '',
      lead.address || '',
      lead.phone || '',
      lead.email || '',
      lead.website || '',
      lead.rating || '',
      lead.reviews || '',
      lead.category || '',
      lead.status || 'new',
      new Date().toISOString().split('T')[0] // Date only
    ]);

    // Combine headers and data
    const values = [headers, ...rows];

    // First, verify the spreadsheet exists and is accessible
    const checkResponse = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${finalSpreadsheetId}`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      }
    );

    if (!checkResponse.ok) {
      const errorData = await checkResponse.json();
      
      if (checkResponse.status === 404) {
        return res.status(404).json({
          success: false,
          error: 'Spreadsheet not found',
          message: 'The spreadsheet ID does not exist.',
          details: `Spreadsheet ID: ${finalSpreadsheetId}`
        });
      }

      if (checkResponse.status === 401 || checkResponse.status === 403) {
        return res.status(401).json({
          success: false,
          error: 'Access denied',
          message: 'Your token does not have permission to access this spreadsheet.',
          details: errorData.error?.message,
          requiredScopes: ['https://www.googleapis.com/auth/spreadsheets']
        });
      }

      throw new Error(`Google Sheets API error: ${checkResponse.status} - ${JSON.stringify(errorData)}`);
    }

    // Google Sheets API endpoint for appending
    const apiUrl = `https://sheets.googleapis.com/v4/spreadsheets/${finalSpreadsheetId}/values/${sheetName}!A1:append`;

    // Make request to Google Sheets API
    const response = await fetch(`${apiUrl}?valueInputOption=RAW`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        values: values
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`Failed to append data: ${response.status} - ${JSON.stringify(errorData)}`);
    }

    const result = await response.json();

    return res.status(200).json({
      success: true,
      message: `${cofounderName} successfully added ${leads.length} leads to Google Sheets`,
      leadsAdded: leads.length,
      spreadsheetId: finalSpreadsheetId,
      sheetName: sheetName,
      updatedRange: result.updates?.updatedRange,
      updatedRows: result.updates?.updatedRows,
      sheetUrl: `https://docs.google.com/spreadsheets/d/${finalSpreadsheetId}`,
      cofounderName: cofounderName,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Error writing to Google Sheets', { 
      error: error.message,
      leadsCount: leads?.length
    });
    return res.status(500).json({
      success: false,
      error: 'Failed to write leads to Google Sheets',
      message: error.message
    });
  }
}

/**
 * Check if Google Sheets is connected
 */
async function checkSheetConnection(req, res, accessToken) {
  try {
    // Test the token by listing user's spreadsheets
    const response = await fetch(
      'https://www.googleapis.com/drive/v3/files?q=mimeType="application/vnd.google-apps.spreadsheet"&pageSize=5',
      {
        headers: {
          Authorization: `Bearer ${accessToken}`
        }
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      
      if (response.status === 401 || response.status === 403) {
        return res.status(401).json({
          success: false,
          connected: false,
          error: 'Authentication failed',
          message: 'Your OAuth token is invalid or expired',
          details: errorData.error?.message
        });
      }

      throw new Error(`Google API error: ${response.status} - ${JSON.stringify(errorData)}`);
    }

    const data = await response.json();

    logger.googleSheetsOperation('check-connection', { 
      success: true, 
      sheetsCount: data.files?.length 
    });

    return res.status(200).json({
      success: true,
      connected: true,
      message: 'Google Sheets API is accessible',
      recentSheets: data.files || [],
      tokenValid: true
    });
  } catch (error) {
    logger.error('Error checking Google Sheets connection', { 
      error: error.message 
    });
    return res.status(200).json({
      success: false,
      connected: false,
      message: 'Failed to verify Google Sheets connection',
      error: error.message
    });
  }
}
