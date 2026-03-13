# WhatsDash — WhatsApp Cloud API Dashboard

Production-ready React dashboard for Meta WhatsApp Cloud API.

## 📁 Project Structure

```
src/
├── services/
│   └── whatsappApi.js      ← All Meta WhatsApp Cloud API calls
├── context/
│   └── AppContext.js        ← Global state (credentials, templates, conversations)
├── components/
│   ├── Sidebar.jsx          ← Collapsible navigation sidebar
│   └── TopBar.jsx           ← Top header with live clock + API status
├── pages/
│   ├── Dashboard.jsx        ← Analytics overview, charts, recent activity
│   ├── Conversations.jsx    ← Live chat window with real send functionality
│   ├── Templates.jsx        ← Template list, create, delete (Meta API)
│   ├── Broadcast.jsx        ← Step-by-step broadcast campaign wizard
│   ├── BotBuilder.jsx       ← Visual flow builder (drag & drop nodes)
│   ├── Analytics.jsx        ← Hourly charts, template performance
│   └── Settings.jsx         ← API credentials, webhook config, .env guide
└── App.jsx                  ← Main app with routing
```

## 🚀 Setup & Run

### 1. Install dependencies
```bash
npm install
```

### 2. Create .env file
```
REACT_APP_WA_TOKEN=your_permanent_access_token
REACT_APP_WA_PHONE_ID=your_phone_number_id
REACT_APP_WA_BUSINESS_ID=your_whatsapp_business_account_id
```

### 3. Start dev server
```bash
npm start
```

## 🔑 Meta WhatsApp Cloud API Setup

### Step 1: Facebook Developer Account
1. Go to https://developers.facebook.com
2. Create a new App → Business type

### Step 2: Add WhatsApp Product
1. App Dashboard → Add Product → WhatsApp
2. Create a WhatsApp Business Account (WABA)

### Step 3: Get Credentials
- **Phone Number ID**: WhatsApp → API Setup → Phone Number ID
- **Business Account ID**: WhatsApp → API Setup → WhatsApp Business Account ID
- **Access Token**: System Users → Generate Token (whatsapp_business_messaging permission)

### Step 4: Webhook Setup (Node.js Backend required)
```javascript
// Express webhook handler
app.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  if (mode === 'subscribe' && token === process.env.WA_WEBHOOK_SECRET) {
    res.status(200).send(challenge);
  } else {
    res.sendStatus(403);
  }
});

app.post('/webhook', (req, res) => {
  const body = req.body;
  if (body.object === 'whatsapp_business_account') {
    // Process incoming messages here
    // Use parseWebhookPayload from whatsappApi.js
  }
  res.sendStatus(200);
});
```

## 📋 Features

| Feature | Status | Description |
|---------|--------|-------------|
| Dashboard | ✅ | Analytics, charts, recent activity |
| Conversations | ✅ | Chat window, send messages via API |
| Templates | ✅ | List, create, delete via Meta API |
| Broadcast | ✅ | Step-by-step campaign wizard |
| Bot Builder | ✅ | Visual flow canvas with node types |
| Analytics | ✅ | Hourly traffic, template performance |
| Settings | ✅ | API config, webhook setup guide |

## 🔌 API Methods (whatsappApi.js)

```javascript
import { sendTextMessage, sendTemplateMessage, getTemplates, createTemplate } from './services/whatsappApi';

// Send text
await sendTextMessage('+919876543210', 'Hello!');

// Send template
await sendTemplateMessage('+919876543210', 'lecture_reschedule', 'en', [
  { type: 'body', parameters: [{ type: 'text', text: 'Rahul' }] }
]);

// Get all templates
const templates = await getTemplates();

// Create template
await createTemplate({
  name: 'my_template',
  category: 'UTILITY',
  language: 'en',
  components: [{ type: 'BODY', text: 'Hello {{1}}!' }]
});
```

## 🌐 Backend (Node.js) - Required for Webhooks

Incoming WhatsApp messages dikhane ke liye ek Node.js backend chahiye:
- Express server webhook ke liye
- Socket.io real-time updates ke liye
- MongoDB conversations store karne ke liye

Backend code alag se banwao — frontend is backend se `http://localhost:5000` pe connect hoga (proxy already set hai package.json mein).
