# Orion AI Co-Founder - Quick Start Guide

Get your AI business partner up and running in 5 minutes!

## ⚡ Quick Setup

### 1. Install Ollama (Local Development)

**macOS/Linux:**

```bash
curl https://ollama.ai/install.sh | sh
```

**Windows:** Download from [ollama.ai](https://ollama.ai)

### 2. Pull Llama 3

```bash
ollama pull llama3
```

### 3. Start Ollama

```bash
ollama serve
```

### 4. Clone & Install

```bash
cd orion-llama
npm install
cp .env.example .env
```

### 5. Start Development Server

```bash
npm run dev
```

Your API is now running at `http://localhost:3000`! 🎉

---

## 🧪 Test the API

### Using curl

**Generate Tasks:**

```bash
curl -X POST http://localhost:3000/api/generate-todos \
  -H "Content-Type: application/json" \
  -d '{
    "userRequest": "Prepare for investor pitch",
    "cofounderName": "Atlas",
    "userName": "Alex",
    "businessName": "StartupCo"
  }'
```

**Execute Task:**

```bash
curl -X POST http://localhost:3000/api/execute-task \
  -H "Content-Type: application/json" \
  -d '{
    "taskId": 1,
    "taskTitle": "Schedule investor meeting",
    "integrations": ["email"],
    "cofounderName": "Atlas"
  }'
```

### Using JavaScript

```javascript
// Generate tasks
const response = await fetch('http://localhost:3000/api/generate-todos', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    userRequest: 'Launch marketing campaign',
    cofounderName: 'Atlas',
    businessName: 'MyStartup'
  })
});

const data = await response.json();
console.log(data.todos);
```

---

## 🚀 Deploy to Vercel (Production)

### Option 1: One-Click Deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/yourusername/orion-llama)

### Option 2: CLI Deploy

```bash
# Install Vercel CLI
npm install -g vercel

# Login
vercel login

# Deploy
vercel --prod
```

### Option 3: GitHub Integration

1. Push to GitHub
2. Import in Vercel dashboard
3. Deploy automatically on push

---

## ⚙️ Configure Integrations

### Slack Integration

1. Go to [api.slack.com/apps](https://api.slack.com/apps)
2. Create new app → "Incoming Webhooks"
3. Activate and create webhook
4. Copy webhook URL
5. Add to `.env`:
   ```
   SLACK_WEBHOOK_URL=https://hooks.slack.com/services/YOUR/WEBHOOK
   ```

### Discord Integration

1. Open Discord → Server Settings → Integrations
2. Create Webhook → Copy URL
3. Add to `.env`:
   ```
   DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/YOUR/WEBHOOK
   ```

### Microsoft Teams

1. Teams channel → Connectors → Incoming Webhook
2. Configure → Copy URL
3. Add to `.env`:
   ```
   TEAMS_WEBHOOK_URL=https://outlook.office.com/webhook/YOUR/WEBHOOK
   ```

---

## 🏗️ Production Ollama Setup

Vercel can't run Ollama, so you need a separate server:

### Option 1: DigitalOcean Droplet ($6/month)

```bash
# SSH into your droplet
ssh root@your-droplet-ip

# Install Ollama
curl https://ollama.ai/install.sh | sh

# Pull model
ollama pull llama3

# Run with external access
export OLLAMA_HOST=0.0.0.0:11434
ollama serve

# Keep it running (use tmux or systemd)
```

Set in Vercel:

```
OLLAMA_ENDPOINT=http://your-droplet-ip:11434
```

### Option 2: Replicate API (Easier, Paid)

Use Replicate instead of self-hosted Ollama:

1. Sign up at [replicate.com](https://replicate.com)
2. Get API token
3. Modify `api/generate-todos.js` to use Replicate API
4. Add to Vercel:
   ```
   REPLICATE_API_TOKEN=your_token
   ```

---

## 📱 Integrate with Expo

### Install in your Expo project:

```bash
# In your Expo project directory
npm install axios
```

### Copy the integration code:

Copy `examples/expo-integration.js` to your Expo project and customize:

```javascript
import { useOrionCofounder } from './utils/orion-integration';

function MyApp() {
  const orion = useOrionCofounder({
    cofounderName: 'Atlas',
    userName: 'Your Name',
    businessName: 'Your Company'
  });

  // Use orion.generateTodos(), orion.completeTask(), etc.
}
```

---

## 🔧 Environment Variables

### Development (.env)

```bash
OLLAMA_ENDPOINT=http://localhost:11434
SLACK_WEBHOOK_URL=https://hooks.slack.com/...
DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/...
TEAMS_WEBHOOK_URL=https://outlook.office.com/webhook/...
```

### Production (Vercel)

```bash
# Set via CLI
vercel env add OLLAMA_ENDPOINT production
# Enter: http://your-server-ip:11434

vercel env add SLACK_WEBHOOK_URL production
# Enter: https://hooks.slack.com/...
```

Or set in Vercel Dashboard → Project Settings → Environment Variables

---

## 🐛 Troubleshooting

### Ollama not responding

```bash
# Check if Ollama is running
curl http://localhost:11434/api/tags

# Should return list of models
```

### CORS errors in Expo

Already configured! CORS headers are set in all endpoints.

### Task generation returns error

Check:

1. Ollama is running
2. Model is pulled (`ollama pull llama3`)
3. `OLLAMA_ENDPOINT` is correct in `.env`

### Integrations not working

Verify environment variables:

```bash
# In terminal
echo $SLACK_WEBHOOK_URL
```

In Vercel:

```bash
vercel env ls
```

---

## 📚 Next Steps

1. **Customize the AI**: Edit prompts in `api/generate-todos.js`
2. **Add features**: Implement community API, analytics, etc.
3. **Build UI**: Use `examples/expo-integration.js` as template
4. **Add auth**: Implement API key or JWT authentication
5. **Scale**: Add caching, rate limiting, database

---

## 🎯 Example Use Cases

### Fundraising

```javascript
await orion.generateTodos('We need to raise Series A funding, target $5M from top VCs');
```

### Product Launch

```javascript
await orion.generateTodos('Launch new mobile app feature next month with full marketing campaign');
```

### Marketing

```javascript
await orion.generateTodos('Increase social media engagement and grow Twitter followers');
```

### Sales

```javascript
await orion.generateTodos('Generate 50 qualified leads for enterprise sales this quarter');
```

---

## 💡 Pro Tips

1. **Be Specific**: More context = better tasks

   ```javascript
   ❌ "Do marketing"
   ✅ "Launch LinkedIn campaign targeting CTOs in fintech, budget $5K"
   ```

2. **Track History**: Include business history for context-aware responses

3. **Use Categories**: Filter tasks by category in your UI

4. **Automate What You Can**: Check `aiCanAutomate` flag

5. **Respect Dependencies**: Execute tasks in the right order

---

## 🆘 Need Help?

- 📖 [Full Documentation](./README.md)
- 🔌 [API Reference](./API_DOCS.md)
- 💬 [GitHub Issues](https://github.com/yourusername/orion-llama/issues)
- 🌐 [Community Discord](https://discord.gg/yourserver)

---

Happy building! 🚀
