# Lead Generation & Google Sheets Integration - Usage Guide

## Overview

Your Orion AI Co-Founder can now find business leads from Google Maps and automatically save them to Google Sheets. This guide shows you how to use these features from your Expo frontend.

---

## 🎯 Feature 1: Find Leads

### How It Works

1. User asks: "Find me 20 coffee shops in San Francisco"
2. AI creates a task with `action: "find_leads"`
3. Frontend detects this action and calls `/api/find-leads`
4. Receives up to 50 leads as JSON
5. Displays leads in a table format

### API Endpoint

**POST** `/api/find-leads`

### Request Example

```javascript
const response = await fetch('https://your-app.vercel.app/api/find-leads', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    searchQuery: 'coffee shops',
    location: 'San Francisco',
    maxResults: 20, // Will be capped at 50
    cofounderName: 'Atlas',
    userName: 'Sarah',
    businessName: 'LeadGen Pro'
  })
});

const data = await response.json();
```

### Response Format

```json
{
  "success": true,
  "leads": [
    {
      "id": 1,
      "businessName": "Starbucks Coffee",
      "address": "123 Market St, San Francisco, CA 94102",
      "phone": "+1 (555) 123-4567",
      "email": "contact@business1.example.com",
      "website": "https://starbucks.com",
      "rating": "4.5",
      "reviews": 234,
      "category": "Coffee Shop",
      "status": "new"
    }
    // ... more leads
  ],
  "count": 20,
  "searchQuery": "coffee shops San Francisco",
  "cofounderName": "Atlas",
  "timestamp": "2025-11-15T10:30:00.000Z"
}
```

---

## 📊 Feature 2: Google Sheets Integration

### How It Works

1. AI checks if Google Sheets is connected
2. If not connected, creates a "Connect Google Sheets" task
3. User connects from frontend (using Google OAuth)
4. AI can then write leads to the connected sheet

### Check Connection

**GET** `/api/google-sheets?spreadsheetId=YOUR_SHEET_ID&accessToken=YOUR_TOKEN`

```javascript
const response = await fetch(
  'https://your-app.vercel.app/api/google-sheets?spreadsheetId=abc123&accessToken=ya29.xxx',
  { method: 'GET' }
);

const data = await response.json();
// { connected: true, spreadsheetTitle: "My Leads", sheets: ["Leads", "Sheet2"] }
```

### Write Leads to Sheet

**POST** `/api/google-sheets`

```javascript
const response = await fetch('https://your-app.vercel.app/api/google-sheets', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    leads: leadsArray, // Array of lead objects
    spreadsheetId: 'your-spreadsheet-id',
    sheetName: 'Leads', // Optional, defaults to "Leads"
    accessToken: 'user-google-access-token',
    cofounderName: 'Atlas',
    userName: 'Sarah',
    businessName: 'LeadGen Pro'
  })
});

const data = await response.json();
```

### Response

```json
{
  "success": true,
  "message": "Atlas successfully added 20 leads to Google Sheets",
  "leadsAdded": 20,
  "spreadsheetId": "abc123",
  "sheetName": "Leads",
  "updatedRange": "Leads!A1:K21",
  "updatedRows": 21,
  "cofounderName": "Atlas",
  "timestamp": "2025-11-15T10:35:00.000Z"
}
```

### Error: Not Connected

```json
{
  "error": "Google Sheets not connected",
  "requiresConnection": true,
  "message": "Please connect your Google Sheets account first"
}
```

---

## 🔄 Complete Workflow Example

### React Native / Expo Implementation

```javascript
import React, { useState } from 'react';
import { View, Button, FlatList, Text } from 'react-native';
import * as Google from 'expo-auth-session/providers/google';

const API_URL = 'https://your-app.vercel.app';

export function LeadGenerationScreen() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(false);
  const [googleAuth, setGoogleAuth] = useState(null);

  // Google OAuth configuration
  const [request, response, promptAsync] = Google.useAuthRequest({
    expoClientId: 'YOUR_EXPO_CLIENT_ID',
    iosClientId: 'YOUR_IOS_CLIENT_ID',
    androidClientId: 'YOUR_ANDROID_CLIENT_ID',
    webClientId: 'YOUR_WEB_CLIENT_ID',
    scopes: ['https://www.googleapis.com/auth/spreadsheets']
  });

  // Handle Google OAuth response
  React.useEffect(() => {
    if (response?.type === 'success') {
      const { authentication } = response;
      setGoogleAuth(authentication);
    }
  }, [response]);

  // Step 1: Find Leads
  const findLeads = async (searchQuery, location, maxResults = 20) => {
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/find-leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          searchQuery,
          location,
          maxResults,
          cofounderName: 'Atlas',
          userName: 'Sarah',
          businessName: 'LeadGen Pro'
        })
      });

      const data = await response.json();

      if (data.success) {
        setLeads(data.leads);
        alert(`Found ${data.count} leads!`);
      }
    } catch (error) {
      alert('Failed to find leads: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Check if Google Sheets is connected
  const checkGoogleSheetsConnection = async spreadsheetId => {
    if (!googleAuth?.accessToken) {
      return { connected: false, requiresConnection: true };
    }

    try {
      const response = await fetch(
        `${API_URL}/api/google-sheets?spreadsheetId=${spreadsheetId}&accessToken=${googleAuth.accessToken}`,
        { method: 'GET' }
      );

      return await response.json();
    } catch (error) {
      return { connected: false, requiresConnection: true };
    }
  };

  // Step 3: Save leads to Google Sheets
  const saveLeadsToSheets = async spreadsheetId => {
    if (!googleAuth?.accessToken) {
      alert('Please connect Google Sheets first');
      promptAsync();
      return;
    }

    if (leads.length === 0) {
      alert('No leads to save. Find leads first!');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/google-sheets`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          leads: leads,
          spreadsheetId: spreadsheetId,
          sheetName: 'Leads',
          accessToken: googleAuth.accessToken,
          cofounderName: 'Atlas',
          userName: 'Sarah',
          businessName: 'LeadGen Pro'
        })
      });

      const data = await response.json();

      if (data.success) {
        alert(`✅ ${data.message}`);
      } else if (data.requiresConnection) {
        alert('Please reconnect Google Sheets');
        promptAsync();
      } else {
        alert('Failed to save leads');
      }
    } catch (error) {
      alert('Error: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ padding: 20 }}>
      <Text style={{ fontSize: 24, marginBottom: 20 }}>Lead Generation</Text>

      {/* Find Leads Button */}
      <Button
        title='Find Coffee Shops in SF'
        onPress={() => findLeads('coffee shops', 'San Francisco', 20)}
        disabled={loading}
      />

      {/* Connect Google Sheets */}
      {!googleAuth && <Button title='Connect Google Sheets' onPress={() => promptAsync()} disabled={loading} />}

      {/* Save to Sheets */}
      {googleAuth && leads.length > 0 && (
        <Button
          title='Save Leads to Google Sheets'
          onPress={() => saveLeadsToSheets('YOUR_SPREADSHEET_ID')}
          disabled={loading}
        />
      )}

      {/* Display Leads Table */}
      <FlatList
        data={leads}
        keyExtractor={item => item.id.toString()}
        renderItem={({ item }) => (
          <View style={{ padding: 10, borderBottomWidth: 1 }}>
            <Text style={{ fontWeight: 'bold' }}>{item.businessName}</Text>
            <Text>{item.address}</Text>
            <Text>{item.phone}</Text>
            <Text>{item.website}</Text>
            <Text>
              Rating: {item.rating} ⭐ ({item.reviews} reviews)
            </Text>
          </View>
        )}
      />
    </View>
  );
}
```

---

## 🤖 AI Task Detection

When the AI creates tasks, detect the `action` field:

```javascript
async function handleAITask(task) {
  switch (task.action) {
    case 'find_leads':
      // Extract task data
      const { searchQuery, location, maxResults } = task.taskData;

      // Call find-leads API
      const leads = await findLeads(searchQuery, location, maxResults);

      // Display in table
      displayLeadsTable(leads);
      break;

    case 'connect_google_sheets':
      // Prompt user to connect
      showGoogleSheetsConnectionPrompt();
      break;

    case 'write_to_sheets':
      // Check if connected
      const isConnected = await checkGoogleSheetsConnection();

      if (!isConnected) {
        // Show connection task
        showConnectionRequired();
      } else {
        // Write to sheets
        await saveLeadsToSheets(currentLeads);
      }
      break;

    default:
      // Handle other tasks
      break;
  }
}
```

---

## 📋 Google Sheets Data Format

When leads are written to Google Sheets, they use this format:

| ID | Business Name | Address | Phone | Email | Website | Rating | Reviews | Category | Status | Added Date |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Starbucks | 123 Main St | +1... | contact@... | https://... | 4.5 | 234 | Coffee Shop | new | 2025-11-15 |
| 2 | Peet's Coffee | 456 Market | +1... | info@... | https://... | 4.3 | 156 | Coffee Shop | new | 2025-11-15 |

---

## 🔑 Getting Google OAuth Credentials

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project
3. Enable Google Sheets API
4. Create OAuth 2.0 credentials
5. Add authorized redirect URIs for your Expo app
6. Use the Client ID in your app

---

## 🚨 Error Handling

```javascript
try {
  const response = await fetch(`${API_URL}/api/find-leads`, {
    /*...*/
  });
  const data = await response.json();

  if (data.requiresConnection) {
    // Show connection prompt
    showConnectionDialog();
  } else if (data.error) {
    // Show error message
    alert(data.message || data.error);
  } else if (data.success) {
    // Handle success
    processLeads(data.leads);
  }
} catch (error) {
  alert('Network error: ' + error.message);
}
```

---

## 💡 Best Practices

1. **Limit Results**: Always cap maxResults to avoid overwhelming the UI
2. **Cache Access Tokens**: Store Google OAuth tokens securely
3. **Handle Expiration**: Refresh tokens when they expire
4. **User Feedback**: Show loading states and progress
5. **Error Messages**: Display clear messages for connection issues
6. **Data Validation**: Validate leads before displaying
7. **Spreadsheet ID**: Let users input or select their spreadsheet

---

## 🎯 Example User Flow

1. **User says**: "Find me 30 plumbers in Boston"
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
3. **Frontend calls**: `/api/find-leads`
4. **Receives**: 30 leads as JSON
5. **Displays**: Table with business info
6. **AI checks**: Google Sheets connection
7. **If not connected**: Creates "Connect Google Sheets" task
8. **User connects**: Via OAuth
9. **AI writes**: Leads to spreadsheet
10. **Success**: "Atlas added 30 leads to your sheet!"

---

## 📞 Support

For issues:

- Check API_DOCS.md for complete API reference
- Verify Google OAuth setup
- Check network requests in browser/debugger
- Ensure access tokens are valid
