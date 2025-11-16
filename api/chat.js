/**
 * Vercel Serverless Function: Chat with Orion
 * Simple chat endpoint for general conversation without task generation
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
    ollamaRequest: () => {},
    ollamaResponse: () => {}
  };
}

export default async function handler(req, res) {
  // Enable CORS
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
      message,
      userMessage,
      cofounderName = 'Orion',
      userName,
      businessName,
      businessData,
      conversationHistory = []
    } = req.body;

    const chatMessage = message || userMessage;

    if (!chatMessage) {
      logger.warn('Missing message parameter');
      return res.status(400).json({
        error: 'message is required',
        hint: 'Send: { "message": "your message here" }'
      });
    }

    logger.info('Chat request', {
      userName,
      businessName,
      hasBusinessData: !!businessData,
      messageLength: chatMessage.length
    });

    // Get Ollama endpoint
    const ollamaEndpoint = process.env.OLLAMA_ENDPOINT || 'http://localhost:11435';

    // Build context
    let contextSection = `You are ${cofounderName}, an AI co-founder assistant specialized in lead generation.`;

    if (userName) {
      contextSection += ` You're chatting with ${userName}.`;
    }

    if (businessName) {
      contextSection += ` Their business is ${businessName}.`;
    }

    // Add business data context if provided
    if (businessData && typeof businessData === 'object') {
      contextSection += `\n\nBusiness Information:\n`;
      Object.entries(businessData).forEach(([key, value]) => {
        if (value) {
          contextSection += `- ${key}: ${JSON.stringify(value)}\n`;
        }
      });
    }

    // Add conversation history if provided
    let historyContext = '';
    if (conversationHistory.length > 0) {
      historyContext = '\n\nPrevious conversation:\n';
      conversationHistory.slice(-5).forEach(msg => {
        historyContext += `${msg.role === 'user' ? userName || 'User' : cofounderName}: ${msg.content}\n`;
      });
      historyContext += '\n';
    }

    const prompt = `${contextSection}${historyContext}
You are a business assistant that helps with lead generation, task management, and calendar scheduling.

DETECT USER INTENT and respond accordingly:

1. LEAD GENERATION - Finding businesses/companies:
   Keywords: "find", "search", "get", "show me" + business types (restaurants, shops, software companies, etc.)
   Response: "GENERATE_LEADS: [business type]|[location]"
   Examples:
   - "Find coffee shops in Helsinki" → "GENERATE_LEADS: coffee shops|Helsinki"
   - "Get me software companies in Espoo" → "GENERATE_LEADS: software companies|Espoo"

2. TASK CREATION - Work items, todos, action items:
   Keywords: "need to", "should do", "task", "todo", "reminder", "don't forget", "action item"
   Response: "CREATE_TASKS: [task1]|[priority1]|[category1]; [task2]|[priority2]|[category2]"
   Examples:
   - "I need to call the client and send proposal" → "CREATE_TASKS: Call the client|high|communication; Send proposal|high|sales"
   - "Remind me to review budget" → "CREATE_TASKS: Review budget|medium|finance"
   - "Add task to update website" → "CREATE_TASKS: Update website|medium|development"

3. CALENDAR EVENTS - Meetings, calls, schedules:
   Keywords: "schedule", "meeting", "call", "appointment", "book", "calendar", "remind me at"
   Response: "CREATE_EVENT: [title]|[time/date]|[duration]|[type]|[description]"
   Examples:
   - "Schedule a meeting with team tomorrow at 2pm" → "CREATE_EVENT: Team meeting|tomorrow 2pm|1 hour|meeting|Team sync"
   - "Book a call with John on Friday" → "CREATE_EVENT: Call with John|Friday|30 minutes|call|"
   - "Remind me about the presentation at 3pm" → "CREATE_EVENT: Presentation|today 3pm|0|reminder|"

4. GREETINGS (hi, hello, how are you):
   Respond warmly and mention your capabilities: leads, tasks, and calendar.

5. QUESTIONS ABOUT CAPABILITIES:
   Explain: "I help you find business leads, create tasks, and schedule events. What would you like to do?"

6. OTHER REQUESTS:
   Say: "I can help you find business leads, create tasks, or schedule events. What would you like me to do?"

User: "${chatMessage}"

Response:`

    logger.ollamaRequest(prompt, { messageLength: chatMessage.length });

    // Call Ollama with optimized settings for speed
    const ollamaResponse = await fetch(`${ollamaEndpoint}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'llama3',
        prompt: prompt,
        stream: false,
        options: {
          temperature: 0.3,
          top_p: 0.9,
          num_predict: 100,
          stop: ['\n\n', `${userName}:`, 'User:', '\n']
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
        success: false,
        error: 'Failed to get response from Ollama',
        details: errorText,
        fallbackResponse: "I'm having trouble connecting right now. Please make sure Ollama is running."
      });
    }

    const ollamaData = await ollamaResponse.json();
    let aiResponse = ollamaData.response.trim();
    
    // Remove quotes if present (Ollama sometimes wraps responses in quotes)
    if (aiResponse.startsWith('"') && aiResponse.endsWith('"')) {
      aiResponse = aiResponse.slice(1, -1);
    }

    logger.ollamaResponse(aiResponse, { responseLength: aiResponse.length });

    // Check if this is a lead generation request
    if (aiResponse.includes('GENERATE_LEADS:')) {
      const leadData = aiResponse.replace('GENERATE_LEADS:', '').trim();
      const [searchQuery, location] = leadData.split('|').map(s => s.trim());

      logger.info('Lead generation request detected - executing workflow', { searchQuery, location });

      // Get OAuth token from Authorization header
      const authHeader = req.headers.authorization;
      const accessToken = authHeader ? authHeader.replace('Bearer ', '') : null;

      try {
        // STEP 1: Find leads - Use dynamic import
        logger.info('Step 1: Finding leads from Google Maps...');
        
        // Dynamic import for ES modules
        const findLeadsModule = await import('./find-leads.js');
        const findLeadsHandler = findLeadsModule.default;
        
        // Create mock request/response objects
        const mockReq = {
          method: 'POST',
          body: {
            searchQuery: searchQuery || 'businesses',
            location: location || '',
            maxResults: 50,
            cofounderName: cofounderName,
            userName: userName,
            businessName: businessName
          },
          headers: {}
        };
        
        let leadsData = null;
        const mockRes = {
          setHeader: () => {},
          status: (code) => ({
            json: (data) => { leadsData = data; return mockRes; },
            end: () => {}
          })
        };
        
        await findLeadsHandler(mockReq, mockRes);
        
        if (!leadsData || !leadsData.success) {
          throw new Error('Failed to find leads');
        }
        
        const leads = leadsData.leads || [];

        logger.info('Leads found', { count: leads.length });

        // STEP 2: Save to Google Sheets (if token provided)
        let sheetUrl = null;
        let sheetError = null;

        if (accessToken && leads.length > 0) {
          try {
            logger.info('Step 2: Saving to Google Sheets...', { 
              hasToken: !!accessToken, 
              tokenLength: accessToken.length,
              leadsCount: leads.length 
            });
            const title = `${businessName || userName || 'Orion'} - ${searchQuery} - ${new Date().toLocaleDateString()}`;

            // Create new spreadsheet
            const createResponse = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${accessToken}`,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({
                properties: { title: title },
                sheets: [{ properties: { title: 'Leads' } }]
              })
            });

            logger.info('Google Sheets create response', { 
              status: createResponse.status, 
              ok: createResponse.ok 
            });

            if (!createResponse.ok) {
              const errorData = await createResponse.json();
              logger.error('Google Sheets create failed', { 
                status: createResponse.status,
                error: errorData 
              });
              throw new Error(`Google Sheets API error: ${JSON.stringify(errorData)}`);
            }

            if (createResponse.ok) {
              const newSpreadsheet = await createResponse.json();
              const spreadsheetId = newSpreadsheet.spreadsheetId;

              // Prepare data
              const headers = ['ID', 'Business Name', 'Address', 'Phone', 'Email', 'Website', 'Rating', 'Reviews', 'Category', 'Status', 'Date Added'];
              const rows = leads.map(lead => [
                lead.id || '', lead.businessName || '', lead.address || '', lead.phone || '',
                lead.email || '', lead.website || '', lead.rating || '', lead.reviews || '',
                lead.category || '', lead.status || 'new', new Date().toISOString().split('T')[0]
              ]);

              // Append data
              const appendResponse = await fetch(
                `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Leads!A1:append?valueInputOption=RAW`,
                {
                  method: 'POST',
                  headers: {
                    Authorization: `Bearer ${accessToken}`,
                    'Content-Type': 'application/json'
                  },
                  body: JSON.stringify({ values: [headers, ...rows] })
                }
              );

              if (appendResponse.ok) {
                sheetUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}`;
                logger.info('Leads saved to Google Sheets', { spreadsheetId });
              }
            }
          } catch (sheetErr) {
            logger.error('Failed to save to Google Sheets', { error: sheetErr.message });
            sheetError = sheetErr.message;
          }
        }

        // Return complete response with leads
        const responseMessage = sheetUrl 
          ? `Great! I found ${leads.length} ${searchQuery}${location ? ` in ${location}` : ''} and saved them to Google Sheets.`
          : `I found ${leads.length} ${searchQuery}${location ? ` in ${location}` : ''}. ${!accessToken ? 'Connect Google Sheets to save them automatically.' : ''}`;

        return res.status(200).json({
          success: true,
          action: 'generate_leads',
          searchQuery: searchQuery || 'businesses',
          location: location || '',
          response: responseMessage,
          message: responseMessage,
          leads: leads,
          leadsCount: leads.length,
          sheetUrl: sheetUrl,
          sheetError: sheetError,
          conversationHistory: [
            ...conversationHistory,
            { role: 'user', content: chatMessage },
            { role: 'assistant', content: responseMessage }
          ],
          metadata: {
            cofounderName: cofounderName,
            userName: userName,
            businessName: businessName,
            timestamp: new Date().toISOString()
          }
        });

      } catch (workflowError) {
        logger.error('Lead generation workflow failed', { error: workflowError.message });
        
        return res.status(200).json({
          success: false,
          action: 'generate_leads',
          error: workflowError.message,
          response: `Sorry, I couldn't complete the lead generation: ${workflowError.message}`,
          message: `Sorry, I couldn't complete the lead generation: ${workflowError.message}`,
          conversationHistory: [
            ...conversationHistory,
            { role: 'user', content: chatMessage },
            { role: 'assistant', content: `Sorry, I couldn't complete the lead generation: ${workflowError.message}` }
          ],
          metadata: {
            cofounderName: cofounderName,
            userName: userName,
            businessName: businessName,
            timestamp: new Date().toISOString()
          }
        });
      }
    }

    // Check if this is a task creation request
    if (aiResponse.includes('CREATE_TASKS:')) {
      const taskData = aiResponse.replace('CREATE_TASKS:', '').trim();
      const taskItems = taskData.split(';').map(t => t.trim()).filter(t => t);
      
      const tasks = taskItems.map((item, index) => {
        const [title, priority = 'medium', category = 'general'] = item.split('|').map(s => s.trim());
        return {
          id: `task_${Date.now()}_${index}`,
          title: title || 'Untitled task',
          description: '',
          priority: priority.toLowerCase(),
          dueDate: null,
          category: category.toLowerCase(),
          completed: false,
          createdAt: new Date().toISOString()
        };
      });

      logger.info('Tasks created', { taskCount: tasks.length });

      const responseMessage = `I've created ${tasks.length} task${tasks.length > 1 ? 's' : ''} for you: ${tasks.map(t => t.title).join(', ')}`;

      return res.status(200).json({
        success: true,
        action: 'create_tasks',
        tasks: tasks,
        taskCount: tasks.length,
        response: responseMessage,
        message: responseMessage,
        conversationHistory: [
          ...conversationHistory,
          { role: 'user', content: chatMessage },
          { role: 'assistant', content: responseMessage }
        ],
        metadata: {
          cofounderName: cofounderName,
          userName: userName,
          businessName: businessName,
          timestamp: new Date().toISOString()
        }
      });
    }

    // Check if this is a calendar event request
    if (aiResponse.includes('CREATE_EVENT:')) {
      const eventData = aiResponse.replace('CREATE_EVENT:', '').trim();
      const [title, time, duration = '30 minutes', type = 'meeting', description = ''] = eventData.split('|').map(s => s.trim());
      
      const event = {
        id: `event_${Date.now()}`,
        title: title || 'Untitled event',
        description: description,
        time: time || 'Not specified',
        duration: duration,
        type: type.toLowerCase(),
        attendees: [],
        createdAt: new Date().toISOString()
      };

      logger.info('Calendar event created', { eventTitle: event.title });

      const responseMessage = `I've scheduled "${event.title}" for ${event.time}${event.duration !== '0' ? ` (${event.duration})` : ''}`;

      return res.status(200).json({
        success: true,
        action: 'create_event',
        events: [event],
        eventCount: 1,
        response: responseMessage,
        message: responseMessage,
        conversationHistory: [
          ...conversationHistory,
          { role: 'user', content: chatMessage },
          { role: 'assistant', content: responseMessage }
        ],
        metadata: {
          cofounderName: cofounderName,
          userName: userName,
          businessName: businessName,
          timestamp: new Date().toISOString()
        }
      });
    }

    // Regular conversation response
    logger.info('Chat completed successfully', {
      userName,
      responseLength: aiResponse.length
    });

    return res.status(200).json({
      success: true,
      action: 'chat',
      response: aiResponse,
      message: aiResponse,
      conversationHistory: [
        ...conversationHistory,
        { role: 'user', content: chatMessage },
        { role: 'assistant', content: aiResponse }
      ],
      metadata: {
        cofounderName: cofounderName,
        userName: userName,
        businessName: businessName,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    logger.apiError(req, error, { endpoint: 'chat' });
    return res.status(500).json({
      success: false,
      error: 'Failed to process chat message',
      message: error.message,
      fallbackResponse: "Sorry, I'm having trouble right now. Please try again."
    });
  }
}
