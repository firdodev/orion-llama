/**
 * Vercel Serverless Function: Generate AI-powered To-Do List
 * Connects to Ollama (local or remote) to generate task checklists from user prompts
 */

// Logger will be undefined in Vercel, only works in local dev with server.js
let logger;
try {
  logger = require('../utils/logger');
} catch (e) {
  logger = {
    info: () => {},
    warn: () => {},
    error: () => {},
    apiError: () => {},
    ollamaResponse: () => {}
  };
}

export default async function handler(req, res) {
  // Enable CORS for Expo app
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    logger.warn('Invalid method', { method: req.method, path: req.path });
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const {
      userRequest,
      businessContext, // Also accept businessContext from Expo
      model = 'llama3',
      cofounderName = 'Orion',
      userName,
      businessName,
      businessDescription,
      businessHistory,
      conversationContext
    } = req.body;

    // Accept either userRequest or businessContext
    const requestText = userRequest || businessContext;

    if (!requestText) {
      logger.warn('Missing userRequest or businessContext parameter');
      return res.status(400).json({ 
        error: 'userRequest or businessContext is required',
        received: req.body 
      });
    }

    logger.info('Generate todos request', { 
      userName, 
      businessName, 
      requestLength: requestText.length 
    });

    // Get Ollama endpoint from environment variable or use default
    const ollamaEndpoint = process.env.OLLAMA_ENDPOINT || 'http://localhost:11434';

    // Build context section for the prompt
    let contextSection = `You are ${cofounderName}, an AI co-founder assistant in the Orion platform.`;

    if (userName) {
      contextSection += ` You are working with ${userName}.`;
    }

    if (businessName) {
      contextSection += ` The business is called "${businessName}".`;
    }

    if (businessDescription) {
      contextSection += ` Business description: ${businessDescription}`;
    }

    if (businessHistory) {
      contextSection += `\n\nBusiness history and context:\n${businessHistory}`;
    }

    if (conversationContext) {
      contextSection += `\n\nRecent conversation context:\n${conversationContext}`;
    }

    // Craft the prompt for the LLM
    const prompt = `${contextSection}

As an AI co-founder specialized in lead generation, you help businesses find and manage leads.

Special Capabilities:
1. Lead Generation: I can search Google Maps and find business leads (max 50 per search)
2. Google Sheets: I can write lead data to Google Sheets (requires user to connect their account first)

When given a lead generation request, you should:
1. Analyze what type of businesses the user wants to find
2. Extract the search query and location
3. Create a task to find leads with specific search parameters
4. If user wants to save leads, check if Google Sheets is connected
5. Create connection task if needed, then create task to write leads to sheet
6. Return a structured JSON array of tasks

Each task should have:
- id: unique number
- title: short task description (3-7 words)
- description: detailed explanation of what needs to be done
- priority: "high", "medium", or "low"
- estimatedTime: estimated time in minutes
- category: "lead_generation" or "setup"
- assignedTo: "ai" or "human" (who should handle this task)
- aiCanAutomate: boolean (true if AI can fully automate this)
- action: specific action to perform ("find_leads", "connect_google_sheets", or "write_to_sheets")
- taskData: data needed for the action (e.g., {searchQuery: "restaurants", location: "New York", maxResults: 20})
- integrations: ["google_sheets"] if Google Sheets is needed
- dependencies: array of task IDs this task depends on (empty array if none)

User request: "${requestText}"

Return ONLY valid JSON array, no additional text. Example format:
[
  {
    "id": 1,
    "title": "Find restaurant leads in NYC",
    "description": "Search Google Maps for restaurant businesses in New York City",
    "priority": "high",
    "estimatedTime": 5,
    "category": "lead_generation",
    "assignedTo": "ai",
    "aiCanAutomate": true,
    "action": "find_leads",
    "taskData": {
      "searchQuery": "restaurants",
      "location": "New York City",
      "maxResults": 30
    },
    "integrations": ["google_sheets"],
    "dependencies": []
  },
  {
    "id": 2,
    "title": "Connect Google Sheets",
    "description": "Connect your Google Sheets account to save lead data",
    "priority": "high",
    "estimatedTime": 3,
    "category": "setup",
    "assignedTo": "human",
    "aiCanAutomate": false,
    "action": "connect_google_sheets",
    "taskData": {},
    "integrations": ["google_sheets"],
    "dependencies": []
  },
  {
    "id": 3,
    "title": "Save leads to Google Sheets",
    "description": "Write the found leads to your connected Google Sheet",
    "priority": "medium",
    "estimatedTime": 2,
    "category": "lead_generation",
    "assignedTo": "ai",
    "aiCanAutomate": true,
    "action": "write_to_sheets",
    "taskData": {},
    "integrations": ["google_sheets"],
    "dependencies": [1, 2]
  }
]`;

    // Call Ollama API
    const ollamaResponse = await fetch(`${ollamaEndpoint}/api/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: model,
        prompt: prompt,
        stream: false,
        options: {
          temperature: 0.7,
          top_p: 0.9
        }
      })
    });

    if (!ollamaResponse.ok) {
      const errorText = await ollamaResponse.text();
      logger.error('Ollama API error', { 
        endpoint: ollamaEndpoint, 
        status: ollamaResponse.status,
        error: errorText 
      });
      return res.status(500).json({
        error: 'Failed to generate todos from LLM',
        details: errorText
      });
    }

    const ollamaData = await ollamaResponse.json();
    const llmOutput = ollamaData.response;

    logger.ollamaResponse(llmOutput, { model });

    // Parse the LLM response to extract JSON
    let todos;
    try {
      // Try to find JSON array in the response
      const jsonMatch = llmOutput.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        todos = JSON.parse(jsonMatch[0]);
      } else {
        // Fallback: parse the entire response
        todos = JSON.parse(llmOutput);
      }
    } catch (parseError) {
      logger.error('Failed to parse LLM output', { 
        error: parseError.message,
        output: llmOutput.substring(0, 200)
      });
      // Return a fallback structure
      todos = [
        {
          id: 1,
          title: 'Review AI response',
          description: `The AI generated a response but it wasn't in the expected format. Raw output: ${llmOutput.substring(
            0,
            200
          )}...`,
          priority: 'medium',
          estimatedTime: 10,
          category: 'general',
          assignedTo: 'human',
          aiCanAutomate: false,
          integrations: [],
          dependencies: []
        }
      ];
    }

    logger.info('Todos generated successfully', { 
      todosCount: todos.length,
      userName,
      businessName
    });

    return res.status(200).json({
      success: true,
      tasks: todos, // Return as 'tasks' for compatibility with Expo
      todos: todos, // Also keep 'todos' for backward compatibility
      metadata: {
        model: model,
        cofounderName: cofounderName,
        userName: userName,
        businessName: businessName,
        userRequest: requestText,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    logger.apiError(req, error, { endpoint: 'generate-todos' });
    return res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
}
