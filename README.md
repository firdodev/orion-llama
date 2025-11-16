# Orion AI Co-Founder - Lead Generation Platform

Serverless backend API for the **Orion AI Lead Generation Platform** - Your AI-powered assistant for finding and managing business leads using Google Maps and Google Sheets integration. Built with Llama 3 via Ollama and deployed on Vercel.

## 🚀 What is Orion?

Orion is an AI-powered lead generation platform where you create your personalized AI co-founder that specializes in:

- 🔍 **Find Leads**: Search Google Maps to find up to 50 business leads per search
- � **Google Sheets Integration**: Automatically save leads to your Google Sheets
- 🤖 **AI Task Management**: Intelligent task breakdown and execution
- 💬 **Natural Language**: Just tell your AI what leads you need

## 🌟 Key Features

## 🌟 Key Features

- **AI-Powered Lead Finding**: Search Google Maps and get up to 50 leads instantly
- **Google Sheets Integration**: Automatically save leads to spreadsheets
- **Smart Task Generation**: AI breaks down your requests into actionable tasks
- **Business Context Awareness**: AI remembers your business details
- **Serverless Architecture**: Deployed on Vercel for zero-config scaling
- **CORS Enabled**: Ready to be consumed by React Native/Expo apps

## 📋 Prerequisites

### For Local Development:

1. **Node.js** (v18 or higher)
2. **Ollama** installed locally
   - Install from: https://ollama.ai
   - Pull Llama 3: `ollama pull llama3`
   - Start Ollama: `ollama serve`

### For Production:

1. **Vercel Account** (free tier works)
2. **Hosted Ollama Instance** or LLM API endpoint
   - Option 1: Deploy Ollama on a cloud VM (AWS, DigitalOcean, etc.)
   - Option 2: Use a managed LLM API (OpenRouter, Replicate, etc.)

## 🛠️ Installation

1. **Clone/Navigate to this directory**

   ```bash
   cd orion-llama
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Set up environment variables**

   ```bash
   cp .env.example .env
   ```

   Edit `.env` and configure your endpoints:

   ```env
   OLLAMA_ENDPOINT=http://localhost:11434  # For local development
   # Add other API keys as needed
   ```

## 🏃 Running Locally

1. **Start Ollama** (in a separate terminal)

   ```bash
   ollama serve
   ```

2. **Ensure Llama 3 is available**

   ```bash
   ollama pull llama3
   ```

3. **Start the development server**

   ```bash
   npm run dev
   ```

   The API will be available at `http://localhost:3000`

## 📡 API Endpoints

### `POST /api/generate-todos`

Generate tasks for lead generation based on user request.

**Request Body:**

```json
{
  "userRequest": "Find me 30 restaurants in New York City",
  "model": "llama3",
  "cofounderName": "Atlas",
  "userName": "Sarah Chen",
  "businessName": "LeadGen Pro",
  "businessDescription": "Lead generation service",
  "businessHistory": "Helping businesses find customers since 2024"
}
```

**Response:**

```json
{
  "success": true,
  "todos": [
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
  ],
  "metadata": {
    "model": "llama3",
    "cofounderName": "Atlas",
    "userName": "Sarah Chen",
    "businessName": "LeadGen Pro",
    "userRequest": "Find me 30 restaurants in New York City",
    "timestamp": "2025-11-15T10:30:00.000Z"
  }
}
```

### `POST /api/find-leads`

Find business leads from Google Maps.

**Request Body:**

```json
{
  "searchQuery": "coffee shops",
  "location": "San Francisco",
  "maxResults": 20,
  "cofounderName": "Atlas",
  "userName": "Sarah Chen",
  "businessName": "LeadGen Pro"
}
```

**Response:**

```json
{
  "success": true,
  "leads": [
    {
      "id": 1,
      "businessName": "Starbucks Coffee",
      "address": "123 Market St, San Francisco, CA",
      "phone": "+1 (555) 123-4567",
      "email": "contact@business1.example.com",
      "website": "https://starbucks.com",
      "rating": "4.5",
      "reviews": 234,
      "category": "Coffee Shop",
      "status": "new"
    }
  ],
  "count": 20,
  "searchQuery": "coffee shops San Francisco",
  "cofounderName": "Atlas",
  "timestamp": "2025-11-15T10:30:00.000Z"
}
```

### `POST /api/google-sheets`

Write leads to Google Sheets.

**Request Body:**

```json
{
  "leads": [
    /* array of lead objects */
  ],
  "spreadsheetId": "your-spreadsheet-id",
  "sheetName": "Leads",
  "accessToken": "google-oauth-token",
  "cofounderName": "Atlas",
  "userName": "Sarah Chen",
  "businessName": "LeadGen Pro"
}
```

**Response:**

```json
{
  "success": true,
  "message": "Atlas successfully added 20 leads to Google Sheets",
  "leadsAdded": 20,
  "spreadsheetId": "abc123",
  "sheetName": "Leads",
  "updatedRows": 21,
  "timestamp": "2025-11-15T10:35:00.000Z"
}
```

### `GET /api/google-sheets`

Check Google Sheets connection status.

**Query Parameters:**

- `spreadsheetId`: Your Google Sheet ID
- `accessToken`: Google OAuth access token

**Response:**

```json
{
  "connected": true,
  "spreadsheetTitle": "My Leads",
  "sheets": ["Leads", "Sheet2"],
  "message": "Google Sheets connected successfully"
}
```

## 🚀 Deploying to Vercel

### Option 1: Vercel CLI (Recommended)

1. **Install Vercel CLI**

   ```bash
   npm install -g vercel
   ```

2. **Login to Vercel**

   ```bash
   vercel login
   ```

3. **Deploy**

   ```bash
   vercel --prod
   ```

4. **Set environment variables in Vercel**

   ```bash
   vercel env add OLLAMA_ENDPOINT
   # Enter your production Ollama endpoint URL

   # Add other environment variables as needed
   vercel env add EMAIL_API_KEY
   vercel env add SLACK_WEBHOOK_URL
   # etc.
   ```

### Option 2: Vercel Dashboard

1. Go to [vercel.com](https://vercel.com)
2. Click "New Project"
3. Import this repository
4. Add environment variables in the project settings:
   - `OLLAMA_ENDPOINT`: Your hosted Ollama URL
   - Optional: `EMAIL_API_KEY`, `MAILCHIMP_API_KEY`, etc.
5. Deploy!

## 🔧 Hosting Ollama for Production

Since Vercel serverless functions can't run Ollama locally, you need to host it separately:

### Option 1: Cloud VM (Recommended)

1. **Spin up a VM** (AWS EC2, DigitalOcean Droplet, Google Cloud VM)

   - Minimum: 2GB RAM, 2 vCPUs
   - Recommended: 4GB+ RAM for better performance

2. **Install Ollama**

   ```bash
   curl https://ollama.ai/install.sh | sh
   ```

3. **Pull Llama 3**

   ```bash
   ollama pull llama3
   ```

4. **Configure Ollama to accept remote connections**

   ```bash
   # Set environment variable
   export OLLAMA_HOST=0.0.0.0:11434

   # Run Ollama
   ollama serve
   ```

5. **Set up firewall** to allow port 11434

6. **Update Vercel environment variable**
   ```
   OLLAMA_ENDPOINT=http://your-vm-ip:11434
   ```

### Option 2: Use Alternative LLM APIs

If hosting Ollama is not feasible, modify the API to use:

- **Replicate**: https://replicate.com (has Llama models)
- **OpenRouter**: https://openrouter.ai
- **Together AI**: https://together.ai

## 📱 Using with Expo/React Native

Example implementation for your Expo app:

```javascript
// Define your AI co-founder configuration
const cofounderConfig = {
  cofounderName: "Atlas",
  userName: "Sarah Chen",
  businessName: "TechVenture Inc",
  businessDescription: "AI-powered analytics platform for e-commerce businesses",
  businessHistory: "Founded in 2024, currently at $50K MRR with 150 customers."
};

// Generate to-do list from user request
async function generateTodoList(userInput, conversationContext = "") {
  const response = await fetch('https://your-vercel-app.vercel.app/api/generate-todos', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      userRequest: userInput,
      model: 'llama3',
      ...cofounderConfig,
      conversationContext
    })
  });

  const data = await response.json();
  return data.todos;
}

// Complete a task and trigger integrations
async function completeTask(task) {
  const response = await fetch('https://your-vercel-app.vercel.app/api/execute-task', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      taskId: task.id,
      taskTitle: task.title,
      integrations: task.integrations,
      cofounderName: cofounderConfig.cofounderName,
      userName: cofounderConfig.userName,
      businessName: cofounderConfig.businessName,
      metadata: {
        email: 'sarah@techventure.com',
        category: task.category
      }
    })
  });

  const data = await response.json();
  return data;
}

// Example: Using in a React Native component
function OrionChat() {
  const [todos, setTodos] = useState([]);
  const [conversationHistory, setConversationHistory] = useState("");

  const handleUserMessage = async (message) => {
    // Add to conversation context
    const newContext = conversationHistory + `\nUser: ${message}`;
    setConversationHistory(newContext);

    // Get AI co-founder response
    const newTodos = await generateTodoList(message, newContext);
    setTodos(newTodos);

    // Update context with AI response
    const aiResponse = `\nAtlas: I've created ${newTodos.length} tasks to help with that.`;
    setConversationHistory(newContext + aiResponse);
  };

  const handleTaskComplete = async (task) => {
    if (task.assignedTo === 'ai' && task.aiCanAutomate) {
      // AI can handle this automatically
      await completeTask(task);
      // Update UI to show task completed
    } else {
      // Human needs to complete this
      // Just mark as done in UI
    }
  };

  return (
    // Your UI components here
  );
}
```

## 🔌 Supported Integrations

The `/api/execute-task` endpoint supports the following integrations for your AI co-founder:

### Communication Platforms

- **Slack**: Send notifications and updates to Slack channels
- **Discord**: Post messages to Discord channels with rich embeds
- **Microsoft Teams**: Send adaptive cards to Teams channels
- **Email**: Send email notifications via your email service

### Productivity Tools

- **Calendar**: Create and manage calendar events (Google Calendar, etc.)
- **Mailchimp**: Trigger marketing automation and campaigns

### Custom Integrations

- **Webhook**: Integrate with any custom service via webhooks

### Setting Up Integrations

Each integration requires specific environment variables:

```bash
# Slack
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/YOUR/WEBHOOK/URL

# Discord
DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/YOUR/WEBHOOK/URL

# Microsoft Teams
TEAMS_WEBHOOK_URL=https://outlook.office.com/webhook/YOUR/WEBHOOK/URL

# Email (e.g., SendGrid, AWS SES, Resend)
EMAIL_API_KEY=your_email_api_key_here

# Calendar (e.g., Google Calendar API)
CALENDAR_API_KEY=your_calendar_api_key_here

# Mailchimp
MAILCHIMP_API_KEY=your_mailchimp_api_key_here
```

### Webhook Setup Examples

**Slack Webhook:**

1. Go to your Slack workspace settings
2. Create an "Incoming Webhook" app
3. Select the channel for notifications
4. Copy the webhook URL

**Discord Webhook:**

1. Go to your Discord server settings
2. Navigate to Integrations → Webhooks
3. Create a new webhook
4. Copy the webhook URL

**Teams Webhook:**

1. Go to your Teams channel
2. Click "..." → Connectors
3. Configure "Incoming Webhook"
4. Copy the webhook URL

## 🛡️ Security Notes

- Never commit `.env` files to git
- Use Vercel's environment variable system for production secrets
- Consider adding API authentication for production use
- Rate limit the endpoints if needed

## 📝 License

MIT

## 🤝 Contributing

Feel free to open issues or submit PRs!

## 📚 Resources

- [Ollama Documentation](https://github.com/ollama/ollama)
- [Vercel Serverless Functions](https://vercel.com/docs/functions)
- [Expo Documentation](https://docs.expo.dev)
- [Llama 3 Model](https://ollama.com/library/llama3)
