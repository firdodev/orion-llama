/**
 * Vercel Serverless Function: Complete Workflow Test
 * Tests Ollama AI + Google Maps Scraping + Google Sheets in one endpoint
 */

let logger;
try {
  logger = require('../utils/logger');
} catch (e) {
  logger = {
    info: () => {},
    warn: () => {},
    error: () => {},
    apiError: () => {}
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

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Get OAuth token from Authorization header
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      error: 'Missing or invalid authorization token',
      message: 'Please provide OAuth token in Authorization header as: Bearer YOUR_TOKEN'
    });
  }

  const accessToken = authHeader.replace('Bearer ', '');

  try {
    const {
      cofounderName = 'Orion',
      userName,
      businessName,
      businessContext,
      searchQuery,
      location,
      maxResults = 10
    } = req.body;

    const workflow = {
      step1: null,
      step2: null,
      step3: null
    };

    logger.info('Test workflow started', { 
      searchQuery, 
      location, 
      maxResults,
      userName 
    });

    // STEP 1: Generate AI tasks with Ollama
    logger.info('Step 1: Generating tasks with Ollama...');
    const ollamaEndpoint = process.env.OLLAMA_ENDPOINT || 'http://localhost:11435';
    
    const prompt = `You are ${cofounderName}, an AI co-founder assistant helping ${userName || 'the user'}.

Business Context: ${businessContext || `Find ${searchQuery} in ${location}`}

Generate 3-5 actionable tasks to help with this. Return ONLY a JSON array of tasks.
Each task should have: title, description, priority (high/medium/low), and action (find_leads/write_to_sheets/other).

Example format:
[
  {
    "title": "Find coffee shop leads",
    "description": "Search Google Maps for coffee shops in the specified location",
    "priority": "high",
    "action": "find_leads"
  }
]`;

    try {
      const ollamaResponse = await fetch(`${ollamaEndpoint}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'llama3.2',
          prompt: prompt,
          stream: false
        })
      });

      if (ollamaResponse.ok) {
        const ollamaData = await ollamaResponse.json();
        workflow.step1 = {
          success: true,
          message: 'AI tasks generated',
          response: ollamaData.response
        };
      } else {
        workflow.step1 = {
          success: false,
          error: 'Ollama not responding',
          message: 'Make sure Ollama is running on port 11435'
        };
      }
    } catch (error) {
      workflow.step1 = {
        success: false,
        error: error.message,
        message: 'Ollama connection failed'
      };
    }

    // STEP 2: Scrape Google Maps for leads
    logger.info('Step 2: Scraping leads from Google Maps...');
    
    try {
      const findLeadsResponse = await fetch(`http://localhost:3000/api/find-leads`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          searchQuery: searchQuery,
          location: location,
          maxResults: maxResults
        })
      });

      if (findLeadsResponse.ok) {
        const findLeadsData = await findLeadsResponse.json();
        workflow.step2 = {
          success: true,
          message: `Found ${findLeadsData.count} leads`,
          leadsCount: findLeadsData.count,
          leads: findLeadsData.leads
        };
      } else {
        workflow.step2 = {
          success: false,
          error: 'Failed to fetch leads',
          message: 'Could not scrape Google Maps'
        };
      }
    } catch (error) {
      workflow.step2 = {
        success: false,
        error: error.message,
        message: 'Lead scraping failed'
      };
    }

    const leads = workflow.step2?.leads || [];

    // STEP 3: Save to Google Sheets
    logger.info('Step 3: Saving leads to Google Sheets...');
    
    const title = `${businessName || userName || 'Orion'} - ${searchQuery || 'Leads'} - ${new Date().toLocaleDateString()}`;
    
    // Create new spreadsheet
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
            title: 'Leads'
          }
        }]
      })
    });

    if (!createResponse.ok) {
      const errorData = await createResponse.json();
      workflow.step3 = {
        success: false,
        error: 'Failed to create spreadsheet',
        message: errorData.error?.message
      };
    } else {
      const newSpreadsheet = await createResponse.json();
      const spreadsheetId = newSpreadsheet.spreadsheetId;

      // Prepare data
      const headers = [
        'ID', 'Business Name', 'Address', 'Phone', 'Email', 
        'Website', 'Rating', 'Reviews', 'Category', 'Status', 'Date Added'
      ];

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
        new Date().toISOString().split('T')[0]
      ]);

      const values = [headers, ...rows];

      // Append data
      const appendResponse = await fetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Leads!A1:append?valueInputOption=RAW`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ values })
        }
      );

      if (!appendResponse.ok) {
        const errorData = await appendResponse.json();
        workflow.step3 = {
          success: false,
          error: 'Failed to write data',
          message: errorData.error?.message
        };
      } else {
        const result = await appendResponse.json();
        workflow.step3 = {
          success: true,
          message: `${cofounderName} successfully added ${leads.length} leads to Google Sheets`,
          leadsAdded: leads.length,
          spreadsheetId: spreadsheetId,
          sheetUrl: `https://docs.google.com/spreadsheets/d/${spreadsheetId}`,
          updatedRange: result.updates?.updatedRange,
          updatedRows: result.updates?.updatedRows
        };
      }
    }

    // Return complete workflow result
    logger.info('Workflow completed successfully', {
      aiTasksGenerated: workflow.step1?.success || false,
      leadsFound: workflow.step2?.leadsCount || 0,
      savedToSheets: workflow.step3?.success || false
    });

    return res.status(200).json({
      success: true,
      message: 'Complete workflow executed',
      cofounderName: cofounderName,
      userName: userName,
      businessContext: businessContext || `${searchQuery} in ${location}`,
      timestamp: new Date().toISOString(),
      workflow: workflow,
      summary: {
        aiTasksGenerated: workflow.step1?.success || false,
        leadsFound: workflow.step2?.leadsCount || 0,
        savedToSheets: workflow.step3?.success || false,
        sheetUrl: workflow.step3?.sheetUrl || null
      }
    });

  } catch (error) {
    logger.apiError(req, error, { endpoint: 'test-workflow' });
    return res.status(500).json({
      success: false,
      error: 'Workflow failed',
      message: error.message
    });
  }
}
