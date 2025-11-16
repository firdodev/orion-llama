# Orion AI - Lead Generation Platform

Serverless AI-powered lead generation platform using Google Maps and Google Sheets. Built with Llama 3 (via Ollama) and deployed on Vercel.

## 🚀 Features

- 🔍 **Find Leads**: Search Google Maps for up to 50 business leads per query
- 📊 **Google Sheets**: Automatically save leads to spreadsheets
- 🤖 **AI Task Generation**: Natural language to actionable tasks
- 💬 **Smart Workflow**: AI handles finding leads, you handle connecting

## 📦 Quick Start

### Prerequisites

- Node.js 18+
- Ollama installed locally (for development)
- Google Cloud project (for Sheets integration)

### Installation

```bash
cd orion-llama
npm install
cp .env.example .env
```

Edit `.env`:

```bash
OLLAMA_ENDPOINT=http://localhost:11434
```

### Run Locally

```bash
# Terminal 1: Start Ollama
ollama serve
ollama pull llama3

# Terminal 2: Start dev server
npm run dev
```

API available at `http://localhost:3000`

## 📡 API Endpoints

### 1. Generate Tasks

**POST** `/api/generate-todos`

Creates AI-powered task list for lead generation.

```json
{
  "userRequest": "Find 20 coffee shops in Seattle",
  "cofounderName": "Atlas",
  "userName": "John",
  "businessName": "LeadPro"
}
```

Response includes tasks with `action` field:

- `find_leads` - AI will search Google Maps
- `connect_google_sheets` - User needs to connect
- `write_to_sheets` - AI will save leads

### 2. Find Leads

**POST** `/api/find-leads`

Search Google Maps for business leads (max 50).

```json
{
  "searchQuery": "restaurants",
  "location": "New York City",
  "maxResults": 30
}
```

Returns array of leads with:

- Business name, address, phone
- Email, website
- Rating, reviews, category

### 3. Google Sheets - Write

**POST** `/api/google-sheets`

Save leads to Google Sheets.

```json
{
  "leads": [...],
  "spreadsheetId": "your-sheet-id",
  "sheetName": "Leads",
  "accessToken": "oauth-token"
}
```

### 4. Google Sheets - Check

**GET** `/api/google-sheets?spreadsheetId=ID&accessToken=TOKEN`

Verify Google Sheets connection.

## 🔧 Google Sheets Setup

1. Create Google Cloud project
2. Enable Google Sheets API
3. Create OAuth 2.0 credentials
4. Add scopes: `https://www.googleapis.com/auth/spreadsheets`
5. Implement OAuth in your frontend (Expo/React Native)

## 📱 Frontend Integration

Example using Expo:

```javascript
// 1. Find leads
const response = await fetch('https://your-app.vercel.app/api/find-leads', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    searchQuery: 'coffee shops',
    location: 'San Francisco',
    maxResults: 20
  })
});
const { leads } = await response.json();

// 2. Display in table
<FlatList
  data={leads}
  renderItem={({ item }) => (
    <View>
      <Text>{item.businessName}</Text>
      <Text>{item.address}</Text>
      <Text>{item.phone}</Text>
    </View>
  )}
/>;

// 3. Save to Google Sheets
await fetch('https://your-app.vercel.app/api/google-sheets', {
  method: 'POST',
  body: JSON.stringify({
    leads,
    spreadsheetId: 'your-id',
    accessToken: googleToken
  })
});
```

See `LEAD_GENERATION_GUIDE.md` for complete examples.

## 🚀 Deploy to Vercel

```bash
# Install Vercel CLI
npm install -g vercel

# Login
vercel login

# Deploy
vercel --prod
```

Set environment variable in Vercel dashboard:

- `OLLAMA_ENDPOINT` - Your hosted Ollama URL

### Hosting Ollama for Production

Option 1: Cloud VM

```bash
# On DigitalOcean/AWS/GCP
curl https://ollama.ai/install.sh | sh
ollama pull llama3
export OLLAMA_HOST=0.0.0.0:11434
ollama serve
```

Option 2: Use alternative LLM API (Replicate, OpenRouter, Together AI)

## 📊 Lead Data Format

Leads saved to Google Sheets with these columns:

| ID  | Business Name | Address | Phone | Email | Website | Rating | Reviews | Category | Status | Added Date |
| --- | ------------- | ------- | ----- | ----- | ------- | ------ | ------- | -------- | ------ | ---------- |

## 🎯 Example Workflow

1. **User**: "Find 30 plumbers in Boston"
2. **AI creates task**:
   ```json
   {
     "action": "find_leads",
     "taskData": {
       "searchQuery": "plumbers",
       "location": "Boston",
       "maxResults": 30
     }
   }
   ```
3. **Frontend calls** `/api/find-leads`
4. **Displays** 30 leads in table
5. **User clicks** "Save to Sheets"
6. **Frontend calls** `/api/google-sheets`
7. **Done!** Leads saved

## 🔐 Security

- Never commit `.env` files
- Use Vercel environment variables
- Implement rate limiting for production
- Add API authentication as needed

## 📚 Documentation

- `README.md` - This file
- `LEAD_GENERATION_GUIDE.md` - Complete usage guide with React Native examples
- `API_DOCS.md` - Full API reference
- `QUICKSTART.md` - 5-minute setup guide

## 🛠️ Project Structure

```
orion-llama/
├── api/
│   ├── generate-todos.js    # AI task generation
│   ├── find-leads.js         # Google Maps lead finder
│   └── google-sheets.js      # Sheets integration
├── .env.example
├── package.json
├── vercel.json
└── README.md
```

## 📝 License

MIT

## 🆘 Support

For issues or questions:

- Check `LEAD_GENERATION_GUIDE.md` for detailed examples
- Review `API_DOCS.md` for API specifications
- Verify Google OAuth setup
- Ensure Ollama is running and accessible

---

**Orion AI - Find leads faster with AI** 🚀
