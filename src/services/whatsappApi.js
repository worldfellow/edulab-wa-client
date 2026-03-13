// ============================================================
// Meta WhatsApp Cloud API Service
// Docs: https://developers.facebook.com/docs/whatsapp/cloud-api
// ============================================================

import axios from 'axios';

// ⚠️  In production: store these in .env file
// VITE_WA_TOKEN=your_token
// VITE_WA_PHONE_ID=your_phone_number_id
// VITE_WA_BUSINESS_ID=your_business_account_id

const WA_API_VERSION = 'v19.0';
const BASE_URL = `https://graph.facebook.com/${WA_API_VERSION}`;
// Backend URL for custom dashboard APIs
const BACKEND_URL = (typeof import.meta !== 'undefined' ? import.meta.env.VITE_API_BASE_URL : undefined) || process.env.REACT_APP_API_BASE_URL || 'https://communication.edulab.in';

const getToken = () => (typeof import.meta !== 'undefined' ? import.meta.env.VITE_WA_TOKEN : undefined) || process.env.REACT_APP_WA_TOKEN || localStorage.getItem('wa_token') || '';
const getPhoneId = () => (typeof import.meta !== 'undefined' ? import.meta.env.VITE_WA_PHONE_ID : undefined) || process.env.REACT_APP_WA_PHONE_ID || localStorage.getItem('wa_phone_id') || '';
const getBusinessId = () => (typeof import.meta !== 'undefined' ? import.meta.env.VITE_WA_BUSINESS_ID : undefined) || process.env.REACT_APP_WA_BUSINESS_ID || localStorage.getItem('wa_business_id') || '';

const waClient = axios.create({ baseURL: BASE_URL });
waClient.interceptors.request.use(cfg => {
  cfg.headers['Authorization'] = `Bearer ${getToken()}`;
  cfg.headers['Content-Type'] = 'application/json';
  return cfg;
});

const apiClient = axios.create({ baseURL: BACKEND_URL });
apiClient.interceptors.request.use(cfg => {
  const token = localStorage.getItem('wa_token_v2');
  console.log(`API Request: ${cfg.url}, hasToken: ${!!token}`);
  if (token && token !== 'null') {
    cfg.headers['Authorization'] = `Bearer ${token}`;
  }
  cfg.headers['Content-Type'] = 'application/json';
  return cfg;
});

// ─── MESSAGES ───────────────────────────────────────────────

/**
 * Send a plain text message
 */
export const sendTextMessage = async (to, text) => {
  const res = await waClient.post(`/${getPhoneId()}/messages`, {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'text',
    text: { preview_url: false, body: text }
  });
  return res.data;
};

/**
 * Send a template message
 * components: array of header/body/button components with parameters
 */
export const sendTemplateMessage = async (to, templateName, languageCode = 'en', components = []) => {
  const res = await waClient.post(`/${getPhoneId()}/messages`, {
    messaging_product: 'whatsapp',
    to,
    type: 'template',
    template: {
      name: templateName,
      language: { code: languageCode },
      components
    }
  });
  return res.data;
};

/**
 * Send an interactive button message
 */
export const sendButtonMessage = async (to, bodyText, buttons) => {
  const res = await waClient.post(`/${getPhoneId()}/messages`, {
    messaging_product: 'whatsapp',
    to,
    type: 'interactive',
    interactive: {
      type: 'button',
      body: { text: bodyText },
      action: {
        buttons: buttons.map((b, i) => ({
          type: 'reply',
          reply: { id: `btn_${i}`, title: b }
        }))
      }
    }
  });
  return res.data;
};

/**
 * Send a list message (menu style)
 */
export const sendListMessage = async (to, headerText, bodyText, buttonText, sections) => {
  const res = await waClient.post(`/${getPhoneId()}/messages`, {
    messaging_product: 'whatsapp',
    to,
    type: 'interactive',
    interactive: {
      type: 'list',
      header: { type: 'text', text: headerText },
      body: { text: bodyText },
      action: { button: buttonText, sections }
    }
  });
  return res.data;
};

/**
 * Mark a message as read
 */
export const markMessageRead = async (messageId) => {
  const res = await waClient.post(`/${getPhoneId()}/messages`, {
    messaging_product: 'whatsapp',
    status: 'read',
    message_id: messageId
  });
  return res.data;
};

// ─── TEMPLATES ──────────────────────────────────────────────

/**
 * Get all message templates for a specific business account
 */
export const fetchTemplates = async (businessId, token) => {
  console.log("Fetching templates for businessId:", businessId);
  const res = await apiClient.get('/v2/whatsapp/getTemplates', {
    params: { businessId, token }
  });
  return res.data;
};

/**
 * Sync templates from Meta WhatsApp Cloud API to local DB
 */
export const syncTemplatesFromMeta = async (businessId, token, tenant) => {
  const res = await apiClient.post('/v2/whatsapp/syncTemplates', {
    businessId,
    token,
    tenant: tenant || 'default'
  });
  return res.data;
};

/**
 * Create a new template
 */
export const createTemplate = async (templateData, businessId, token) => {
  const res = await apiClient.post('/v2/whatsapp/createTemplate', {
    ...templateData,
    businessId,
    token
  });
  return res.data;
};

/**
 * Delete a template
 */
export const deleteTemplate = async (templateName, businessId, token) => {
  const res = await apiClient.post('/v2/whatsapp/deleteTemplate', {
    name: templateName,
    businessId,
    token
  });
  return res.data;
};

/**
 * Send bulk broadcast messages
 */
export const sendBroadcast = async (data) => {
  const res = await apiClient.post('/v2/whatsapp/broadcast', data);
  return res.data;
};

/**
 * Fetch campaign history
 */
export const fetchCampaigns = async (businessId) => {
  const res = await apiClient.get('/v2/whatsapp/campaigns', {
    params: { businessId }
  });
  return res.data;
};

/**
 * Fetch campaign individual message details (live from whatsapp table)
 */
export const fetchCampaignDetails = async (campaignId) => {
  const res = await apiClient.get(`/v2/whatsapp/campaign-details/${campaignId}`);
  return res.data;
};

/**
 * Fetch analytics data (aggregated from campaigns)
 */
export const fetchAnalytics = async (businessId) => {
  const res = await apiClient.get('/v2/whatsapp/analytics', {
    params: { businessId }
  });
  return res.data;
};

// ─── PHONE NUMBERS ──────────────────────────────────────────

/**
 * Get phone numbers linked to business account
 */
export const getPhoneNumbers = async () => {
  const res = await waClient.get(`/${getBusinessId()}/phone_numbers`, {
    params: { fields: 'display_phone_number,verified_name,quality_rating,status' }
  });
  return res.data;
};

/**
 * Get analytics / message stats
 */
export const getAnalytics = async (startDate, endDate, granularity = 'DAY') => {
  const res = await waClient.get(`/${getBusinessId()}/analytics`, {
    params: {
      start: Math.floor(startDate.getTime() / 1000),
      end: Math.floor(endDate.getTime() / 1000),
      granularity,
      metric_types: ['COST_AND_USAGE'],
    }
  });
  return res.data;
};

// ─── DASHBOARD KPIs ──────────────────────────────────────────

/**
 * Get backend calculated Dashboard KPI Stats
 */
export const getDashboardKPIs = async (businessId) => {
  const res = await apiClient.get('/v2/whatsapp/analytics', { params: { businessId } });
  return res.data;
};

// ─── MEDIA ──────────────────────────────────────────────────

/**
 * Upload media file
 */
export const uploadMedia = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('messaging_product', 'whatsapp');
  formData.append('type', file.type);
  const res = await axios.post(`${BASE_URL}/${getPhoneId()}/media`, formData, {
    headers: { 'Authorization': `Bearer ${getToken()}` }
  });
  return res.data;
};

/**
 * Send image message
 */
export const sendImageMessage = async (to, mediaId, caption = '') => {
  const res = await waClient.post(`/${getPhoneId()}/messages`, {
    messaging_product: 'whatsapp',
    to,
    type: 'image',
    image: { id: mediaId, caption }
  });
  return res.data;
};

// ─── WEBHOOK HELPERS ────────────────────────────────────────

/**
 * Parse incoming webhook payload from Meta
 * Use this in your backend (Node.js), not directly in React
 * Included here for reference/documentation
 */
export const parseWebhookPayload = (body) => {
  try {
    const entry = body?.entry?.[0];
    const changes = entry?.changes?.[0];
    const value = changes?.value;
    const messages = value?.messages || [];
    const statuses = value?.statuses || [];
    const contacts = value?.contacts || [];

    return {
      messages: messages.map(m => ({
        id: m.id,
        from: m.from,
        timestamp: m.timestamp,
        type: m.type,
        text: m.text?.body || '',
        button: m.button?.payload || '',
        interactive: m.interactive || null,
        contact: contacts.find(c => c.wa_id === m.from) || null,
      })),
      statuses: statuses.map(s => ({
        id: s.id,
        status: s.status, // sent | delivered | read | failed
        timestamp: s.timestamp,
        recipientId: s.recipient_id,
      }))
    };
  } catch (err) {
    console.error('Webhook parse error:', err);
    return { messages: [], statuses: [] };
  }
};

export default {
  sendTextMessage, sendTemplateMessage, sendButtonMessage,
  sendListMessage, markMessageRead, fetchTemplates, createTemplate,
  deleteTemplate, getPhoneNumbers, getAnalytics, getDashboardKPIs,
  uploadMedia, sendImageMessage, parseWebhookPayload, sendBroadcast
};
