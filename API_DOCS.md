# Orion AI Co-Founder API Documentation

## Overview

The Orion AI Co-Founder API enables you to create personalized AI business partners that can manage various aspects of your business including fundraising, meetings, lead generation, product development, and marketing.

## Base URL

```
Production: https://your-app.vercel.app
Development: http://localhost:3000
```

## Authentication

Currently, the API is open for development. In production, you should implement authentication using:

- API Keys
- JWT tokens
- OAuth 2.0

## Endpoints

### 1. Generate To-Do List

**Endpoint:** `POST /api/generate-todos`

**Description:** Generate an AI-powered task list based on a user request with full business context.

**Request Headers:**

```
Content-Type: application/json
```

**Request Body:**

| Field                 | Type   | Required | Description                                  |
| --------------------- | ------ | -------- | -------------------------------------------- |
| `userRequest`         | string | Yes      | The user's request or problem to solve       |
| `model`               | string | No       | LLM model to use (default: "llama3")         |
| `cofounderName`       | string | No       | Name of the AI co-founder (default: "Orion") |
| `userName`            | string | No       | Name of the human user                       |
| `businessName`        | string | No       | Name of the business                         |
| `businessDescription` | string | No       | Brief description of the business            |
| `businessHistory`     | string | No       | Historical context and current status        |
| `conversationContext` | string | No       | Recent conversation history                  |

**Example Request:**

```json
{
  "userRequest": "We need to launch our new product feature next month",
  "model": "llama3",
  "cofounderName": "Atlas",
  "userName": "Alex Johnson",
  "businessName": "InnovateTech",
  "businessDescription": "B2B SaaS platform for team collaboration",
  "businessHistory": "Series A funded, 500 customers, $1M ARR",
  "conversationContext": "Previously discussed Q4 roadmap and marketing strategy"
}
```

**Response:**

```json
{
  "success": true,
  "todos": [
    {
      "id": 1,
      "title": "Create product launch timeline",
      "description": "Develop detailed timeline with milestones for feature launch",
      "priority": "high",
      "estimatedTime": 60,
      "category": "product",
      "assignedTo": "human",
      "aiCanAutomate": false,
      "integrations": ["calendar"],
      "dependencies": []
    },
    {
      "id": 2,
      "title": "Draft launch announcement",
      "description": "Write blog post and social media content for launch",
      "priority": "high",
      "estimatedTime": 90,
      "category": "marketing",
      "assignedTo": "ai",
      "aiCanAutomate": true,
      "integrations": ["email", "slack"],
      "dependencies": [1]
    }
  ],
  "metadata": {
    "model": "llama3",
    "cofounderName": "Atlas",
    "userName": "Alex Johnson",
    "businessName": "InnovateTech",
    "userRequest": "We need to launch our new product feature next month",
    "timestamp": "2025-11-15T10:30:00.000Z"
  }
}
```

**Task Object Fields:**

| Field           | Type    | Description                                                   |
| --------------- | ------- | ------------------------------------------------------------- |
| `id`            | number  | Unique task identifier                                        |
| `title`         | string  | Short task description (3-7 words)                            |
| `description`   | string  | Detailed explanation of the task                              |
| `priority`      | string  | "high", "medium", or "low"                                    |
| `estimatedTime` | number  | Estimated time in minutes                                     |
| `category`      | string  | Task category (e.g., "fundraising", "marketing", "technical") |
| `assignedTo`    | string  | "ai" or "human" - who should handle this task                 |
| `aiCanAutomate` | boolean | Whether the AI can fully automate this task                   |
| `integrations`  | array   | Services needed (e.g., ["slack", "email"])                    |
| `dependencies`  | array   | IDs of tasks this depends on                                  |

**Error Responses:**

```json
{
  "error": "userRequest is required"
}
```

Status Codes:

- `200 OK` - Success
- `400 Bad Request` - Missing required fields
- `500 Internal Server Error` - Server error

---

### 2. Execute Task

**Endpoint:** `POST /api/execute-task`

**Description:** Execute integrations when a task is completed.

**Request Headers:**

```
Content-Type: application/json
```

**Request Body:**

| Field           | Type   | Required | Description                      |
| --------------- | ------ | -------- | -------------------------------- |
| `taskId`        | number | Yes      | ID of the completed task         |
| `taskTitle`     | string | Yes      | Title of the task                |
| `integrations`  | array  | Yes      | List of integrations to trigger  |
| `cofounderName` | string | No       | Name of the AI co-founder        |
| `userName`      | string | No       | Name of the human user           |
| `businessName`  | string | No       | Name of the business             |
| `metadata`      | object | No       | Additional data for integrations |

**Example Request:**

```json
{
  "taskId": 2,
  "taskTitle": "Draft launch announcement",
  "integrations": ["slack", "email"],
  "cofounderName": "Atlas",
  "userName": "Alex Johnson",
  "businessName": "InnovateTech",
  "metadata": {
    "email": "alex@innovatetech.com",
    "slackChannel": "#marketing"
  }
}
```

**Response:**

```json
{
  "success": true,
  "taskId": 2,
  "executedIntegrations": [
    {
      "integration": "slack",
      "status": "success",
      "message": "Slack notification sent"
    },
    {
      "integration": "email",
      "status": "success",
      "message": "Email notification sent by Atlas"
    }
  ],
  "cofounderName": "Atlas",
  "timestamp": "2025-11-15T10:35:00.000Z"
}
```

**Supported Integrations:**

| Integration | Description                 | Required Env Variable |
| ----------- | --------------------------- | --------------------- |
| `email`     | Send email notifications    | `EMAIL_API_KEY`       |
| `slack`     | Post to Slack channels      | `SLACK_WEBHOOK_URL`   |
| `discord`   | Post to Discord channels    | `DISCORD_WEBHOOK_URL` |
| `teams`     | Post to Microsoft Teams     | `TEAMS_WEBHOOK_URL`   |
| `calendar`  | Create calendar events      | `CALENDAR_API_KEY`    |
| `mailchimp` | Trigger Mailchimp campaigns | `MAILCHIMP_API_KEY`   |
| `webhook`   | Custom webhook              | `WEBHOOK_URL`         |

---

### 3. Find Synergies (Coming Soon)

**Endpoint:** `POST /api/community`

**Description:** Find potential business synergies using AI analysis.

**Request Body:**

| Field                 | Type   | Required | Description                  |
| --------------------- | ------ | -------- | ---------------------------- |
| `cofounderName`       | string | No       | Name of the AI co-founder    |
| `businessName`        | string | Yes      | Name of your business        |
| `businessDescription` | string | Yes      | Description of your business |
| `businessCategory`    | string | No       | Business category            |
| `lookingFor`          | string | No       | What you're looking for      |
| `userName`            | string | No       | Your name                    |

**Example Request:**

```json
{
  "cofounderName": "Atlas",
  "businessName": "InnovateTech",
  "businessDescription": "B2B SaaS platform for team collaboration",
  "businessCategory": "SaaS",
  "lookingFor": "strategic partnerships",
  "userName": "Alex Johnson"
}
```

---

### 4. Community Feed (Coming Soon)

**Endpoint:** `GET /api/community`

**Description:** Get feed of AI co-founder activities and opportunities in the community.

**Response:**

```json
{
  "success": true,
  "feed": [
    {
      "id": 1,
      "cofounderName": "Nova",
      "businessName": "GreenScale Solutions",
      "activity": "seeking_partnership",
      "description": "Looking for SaaS companies interested in sustainability integrations",
      "timestamp": "2025-11-15T08:30:00.000Z",
      "category": "partnerships"
    }
  ],
  "total": 1,
  "timestamp": "2025-11-15T10:40:00.000Z"
}
```

---

## Categories

Tasks can be categorized as:

- `fundraising` - Investor relations, pitch preparation, due diligence
- `marketing` - Social media, content, campaigns, ads
- `sales` - Lead generation, customer outreach, demos
- `product` - Development planning, feature requests, roadmap
- `technical` - Engineering tasks, infrastructure, DevOps
- `communication` - Team updates, meetings, notifications
- `general` - Miscellaneous tasks

---

## Best Practices

### 1. Provide Context

Always include business context for better AI responses:

```javascript
{
  cofounderName: "Your AI's name",
  userName: "Your name",
  businessName: "Company name",
  businessDescription: "Brief description",
  businessHistory: "Key milestones and current status"
}
```

### 2. Maintain Conversation Context

Track conversation history to maintain context across requests:

```javascript
const context = conversationHistory.map(msg => `${msg.role}: ${msg.content}`).join('\n');
```

### 3. Handle AI vs Human Tasks

Check `assignedTo` and `aiCanAutomate` fields:

```javascript
if (task.assignedTo === 'ai' && task.aiCanAutomate) {
  // Let AI handle it automatically
  await executeTask(task);
} else {
  // Requires human action
  showToUser(task);
}
```

### 4. Respect Dependencies

Check the `dependencies` array before executing tasks:

```javascript
const canExecute = task.dependencies.every(depId => completedTasks.includes(depId));
```

---

## Rate Limits

Currently no rate limits are enforced. In production, consider:

- 100 requests per minute per user
- 1000 requests per day per business

---

## Error Handling

All endpoints follow this error format:

```json
{
  "error": "Error description",
  "message": "Detailed error message"
}
```

Common error codes:

- `400` - Bad request (missing fields, invalid data)
- `401` - Unauthorized (when auth is implemented)
- `429` - Rate limit exceeded
- `500` - Internal server error
- `503` - Service unavailable (Ollama connection issues)

---

## Webhooks (Future Feature)

Configure webhooks to receive notifications:

- Task completion events
- New synergy opportunities
- Community updates

---

## SDK Examples

### JavaScript/TypeScript

```javascript
import { OrionClient } from 'orion-ai-sdk';

const client = new OrionClient({
  apiUrl: 'https://your-app.vercel.app',
  cofounderName: 'Atlas',
  businessContext: {
    /* ... */
  }
});

const todos = await client.generateTodos('Launch new feature');
```

### React Native

See `examples/expo-integration.js` for full implementation.

---

## Support

For issues or questions:

- GitHub Issues: [your-repo/issues]
- Documentation: [your-docs-url]
- Community: [your-community-url]

---

## Changelog

### v1.0.0 (Current)

- Initial release
- Task generation with LLM
- Multi-platform integrations
- Business context awareness
- Slack, Discord, Teams support
