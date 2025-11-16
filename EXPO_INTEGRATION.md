# Expo React Native Integration for Orion AI Lead Generation

## Overview
Integrate the Orion AI backend with your existing Expo app. The app already has voice input working - you just need to change how it handles requests.

## Backend Endpoints

### 1. `/api/chat` - Simple Chat (Fast, No Task Generation)
Use this for general conversation like "Hi", "How are you?", "What can you do?"

```javascript
const response = await fetch(`${API_BASE_URL}/api/chat`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    message: "Hi, how are you?",
    cofounderName: 'Orion',
    userName: user?.name
  })
});
const data = await response.json();
// data.response contains the chat reply
```

### 2. `/api/generate-todos` - Analyze for Lead Generation
Use this to check if user wants to generate leads and get tasks.

```javascript
const response = await fetch(`${API_BASE_URL}/api/generate-todos`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    businessContext: "Find coffee shops in NYC",
    cofounderName: 'Orion',
    userName: user?.name
  })
});
const data = await response.json();
// data.tasks contains the action plan
```

### 3. `/api/test-workflow` - Execute Full Lead Generation
Use this after confirming user wants leads.

## Changes Needed

### 1. Replace Gemini API with Llama Backend

**Current (Gemini):**
```javascript
// Remove this
import { GoogleGenerativeAI } from '@google/generative-ai';
const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
```

**New (Llama via Backend):**
```javascript
const API_BASE_URL = __DEV__ ? 'http://localhost:3000' : 'https://your-app.vercel.app';

// Main AI conversation handler
const askOrion = async (userMessage) => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/generate-todos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        cofounderName: 'Orion',
        userName: user?.name || 'User',
        businessContext: userMessage
      })
    });
    
    const data = await response.json();
    
    // Check if it's a lead generation request
    const isLeadGeneration = data.tasks?.some(t => 
      t.action === 'find_leads' || 
      t.taskData?.searchQuery
    );
    
    if (!isLeadGeneration) {
      // Cannot handle this request
      return {
        canHandle: false,
        response: "I cannot do that at the moment. For the moment, I can generate leads for your business. What type of businesses would you like to find?",
        suggestions: [
          "Find coffee shops in NYC",
          "Search for restaurants in Chicago",
          "Get gym leads in Los Angeles"
        ]
      };
    }
    
    // Can handle - return tasks
    return {
      canHandle: true,
      tasks: data.tasks,
      aiResponse: data.response
    };
    
  } catch (error) {
    console.error('Orion API error:', error);
    return {
      canHandle: false,
      response: "I'm having trouble connecting. Please check if the backend server is running."
    };
  }
};
```

### 2. Update Voice Input Handler

**Keep your existing voice input UI - just change the handler:**

```javascript
const handleVoiceInput = async (transcribedText) => {
  // Your existing voice transcription works fine
  // Just change what happens after transcription
  
  setLoading(true);
  setCurrentMessage(transcribedText);
  
  // Call Llama backend instead of Gemini
  const result = await askOrion(transcribedText);
  
  if (!result.canHandle) {
    // Show limitation message
    setMessages(prev => [...prev, {
      role: 'assistant',
      content: result.response,
      suggestions: result.suggestions,
      timestamp: new Date()
    }]);
    setLoading(false);
    return;
  }
  
  // Lead generation request - show tasks
  setMessages(prev => [...prev, {
    role: 'assistant',
    content: "I'll help you find those leads. Here's what I'm going to do:",
    tasks: result.tasks,
    timestamp: new Date()
  }]);
  
  // Execute the workflow
  await executeLeadGeneration(result.tasks);
  
  setLoading(false);
};
```

### 3. Lead Generation Workflow

```javascript
const executeLeadGeneration = async (tasks) => {
  // Extract search query and location from tasks
  const leadTask = tasks.find(t => t.action === 'find_leads');
  const searchQuery = leadTask?.taskData?.searchQuery || 'businesses';
  const location = leadTask?.taskData?.location || '';
  
  try {
    // Update UI: Step 1 - AI Planning
    setWorkflowStep({
      current: 1,
      total: 3,
      message: 'Orion is analyzing your request...',
      status: 'loading'
    });
    
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    setWorkflowStep({
      current: 1,
      total: 3,
      message: 'AI tasks generated',
      status: 'complete'
    });
    
    // Update UI: Step 2 - Finding Leads
    setWorkflowStep({
      current: 2,
      total: 3,
      message: 'Searching Google Maps for leads...',
      status: 'loading'
    });
    
    // Get OAuth token
    const token = await getGoogleAccessToken();
    
    // Call the complete workflow
    const response = await fetch(`${API_BASE_URL}/api/test-workflow`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        cofounderName: 'Orion',
        userName: user?.name,
        businessName: user?.businessName,
        searchQuery: searchQuery,
        location: location,
        maxResults: 10
      })
    });
    
    const data = await response.json();
    
    setWorkflowStep({
      current: 2,
      total: 3,
      message: `Found ${data.summary.leadsFound} leads`,
      status: 'complete'
    });
    
    // Update UI: Step 3 - Saving to Sheets
    setWorkflowStep({
      current: 3,
      total: 3,
      message: 'Saving to Google Sheets...',
      status: 'loading'
    });
    
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    setWorkflowStep({
      current: 3,
      total: 3,
      message: 'Leads saved successfully',
      status: 'complete'
    });
    
    // Show results
    setLeads(data.workflow.step2.leads);
    setSheetUrl(data.workflow.step3.sheetUrl);
    
    // Add success message
    setMessages(prev => [...prev, {
      role: 'assistant',
      content: `Great! I found ${data.summary.leadsFound} leads and saved them to Google Sheets.`,
      leads: data.workflow.step2.leads,
      sheetUrl: data.workflow.step3.sheetUrl,
      timestamp: new Date()
    }]);
    
  } catch (error) {
    console.error('Workflow error:', error);
    setWorkflowStep({
      current: 0,
      total: 3,
      message: 'Failed to generate leads',
      status: 'error'
    });
    
    setMessages(prev => [...prev, {
      role: 'assistant',
      content: 'Sorry, something went wrong. Please try again.',
      error: error.message,
      timestamp: new Date()
    }]);
  }
};
```

### 4. UI Components to Add

**Progress Steps Component:**
```javascript
const ProgressSteps = ({ step }) => {
  if (!step || step.current === 0) return null;
  
  return (
    <View style={styles.progressContainer}>
      {[1, 2, 3].map((num) => (
        <View key={num} style={styles.stepContainer}>
          <View style={[
            styles.stepCircle,
            num < step.current && styles.stepComplete,
            num === step.current && styles.stepActive,
          ]}>
            {num < step.current ? (
              <Text style={styles.checkmark}>✓</Text>
            ) : num === step.current && step.status === 'loading' ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.stepNumber}>{num}</Text>
            )}
          </View>
          <Text style={styles.stepLabel}>
            {num === 1 ? 'AI Analysis' : num === 2 ? 'Find Leads' : 'Save to Sheets'}
          </Text>
        </View>
      ))}
    </View>
  );
};
```

**Task List Component:**
```javascript
const TaskList = ({ tasks }) => {
  if (!tasks || tasks.length === 0) return null;
  
  return (
    <View style={styles.taskList}>
      {tasks.map((task, index) => (
        <View key={index} style={styles.taskItem}>
          <View style={[
            styles.priorityBadge,
            { backgroundColor: task.priority === 'high' ? '#ff4444' : task.priority === 'medium' ? '#ffaa00' : '#44ff44' }
          ]}>
            <Text style={styles.priorityText}>{task.priority}</Text>
          </View>
          <View style={styles.taskContent}>
            <Text style={styles.taskTitle}>{task.title}</Text>
            <Text style={styles.taskDescription}>{task.description}</Text>
          </View>
        </View>
      ))}
    </View>
  );
};
```

**Leads Table Component:**
```javascript
const LeadsTable = ({ leads, sheetUrl }) => {
  if (!leads || leads.length === 0) return null;
  
  return (
    <View style={styles.leadsContainer}>
      <Text style={styles.leadsTitle}>Found {leads.length} Leads</Text>
      <ScrollView style={styles.leadsScroll}>
        {leads.map((lead, index) => (
          <TouchableOpacity 
            key={index} 
            style={styles.leadCard}
            onPress={() => setExpandedLead(expandedLead === index ? null : index)}
          >
            <Text style={styles.leadName}>{lead.businessName}</Text>
            <Text style={styles.leadAddress}>{lead.address}</Text>
            {expandedLead === index && (
              <View style={styles.leadDetails}>
                <Text>Phone: {lead.phone}</Text>
                <Text>Email: {lead.email}</Text>
                <Text>Website: {lead.website}</Text>
                <Text>Rating: {lead.rating} ⭐ ({lead.reviews} reviews)</Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </ScrollView>
      
      {sheetUrl && (
        <TouchableOpacity 
          style={styles.sheetButton}
          onPress={() => Linking.openURL(sheetUrl)}
        >
          <Text style={styles.sheetButtonText}>Open in Google Sheets</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};
```

### 5. Update Message Rendering

**In your chat message renderer, add cases for new message types:**

```javascript
const renderMessage = (message) => {
  return (
    <View style={styles.messageContainer}>
      <Text style={styles.messageText}>{message.content}</Text>
      
      {/* Show AI-generated tasks */}
      {message.tasks && <TaskList tasks={message.tasks} />}
      
      {/* Show suggestion buttons */}
      {message.suggestions && (
        <View style={styles.suggestions}>
          {message.suggestions.map((suggestion, index) => (
            <TouchableOpacity 
              key={index}
              style={styles.suggestionButton}
              onPress={() => handleVoiceInput(suggestion)}
            >
              <Text style={styles.suggestionText}>{suggestion}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
      
      {/* Show leads table */}
      {message.leads && (
        <LeadsTable leads={message.leads} sheetUrl={message.sheetUrl} />
      )}
    </View>
  );
};
```

### 6. Google OAuth Setup (Keep your existing Expo Auth)

Your existing Google OAuth with Expo AuthSession should work fine. Just make sure you have these scopes:

```javascript
const [request, response, promptAsync] = Google.useAuthRequest({
  expoClientId: 'YOUR_CLIENT_ID',
  iosClientId: 'YOUR_IOS_CLIENT_ID',
  androidClientId: 'YOUR_ANDROID_CLIENT_ID',
  webClientId: 'YOUR_WEB_CLIENT_ID',
  scopes: [
    'https://www.googleapis.com/auth/spreadsheets',
    'https://www.googleapis.com/auth/drive.file'
  ],
});
```

### 7. State Management

Add these states to your component:

```javascript
const [workflowStep, setWorkflowStep] = useState({ current: 0, total: 3 });
const [leads, setLeads] = useState([]);
const [sheetUrl, setSheetUrl] = useState(null);
const [expandedLead, setExpandedLead] = useState(null);
```

## Summary of Changes

### What to Remove:
- ❌ All Gemini API imports and code
- ❌ Google Generative AI SDK

### What to Add:
- ✅ API calls to your backend (`http://localhost:3000`)
- ✅ Task showcase UI component
- ✅ Progress steps component
- ✅ Leads table component
- ✅ Error handling for unsupported requests
- ✅ Workflow execution logic

### What to Keep:
- ✅ Your existing voice input UI
- ✅ Your existing Google OAuth with Expo AuthSession
- ✅ Your existing chat interface
- ✅ Your existing UI/UX design

## Testing

1. Make sure backend is running: `npm run dev` in orion-llama folder
2. Make sure Ollama is running: `ollama serve --port 11435`
3. Test voice input: "Find coffee shops in New York City"
4. Check that tasks are displayed
5. Check progress steps show correctly
6. Verify leads appear in table
7. Test "Open in Google Sheets" button

## Example User Flow

1. User presses microphone button (existing)
2. User says: "Find restaurants in Chicago"
3. Voice is transcribed (existing)
4. App calls `/api/generate-todos` with transcription
5. Llama generates tasks → Display tasks in UI
6. App calls `/api/test-workflow` to execute
7. Show progress: Step 1/3, Step 2/3, Step 3/3
8. Display leads in table
9. Show "Open in Google Sheets" button

## Backend URL Configuration

```javascript
const getApiUrl = () => {
  if (__DEV__) {
    // For iOS simulator
    if (Platform.OS === 'ios') {
      return 'http://localhost:3000';
    }
    // For Android emulator
    if (Platform.OS === 'android') {
      return 'http://10.0.2.2:3000';
    }
    // For physical device - use your computer's IP
    return 'http://192.168.1.XXX:3000'; // Replace with your IP
  }
  
  // Production
  return 'https://your-app.vercel.app';
};
```
