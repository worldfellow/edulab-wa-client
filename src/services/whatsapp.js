/**
 * WhatsApp Cloud API Service
 * Sare API calls yahan se hote hain — backend proxy ke through
 * 
 * Meta Docs: https://developers.facebook.com/docs/whatsapp/cloud-api
 * 
 * NOTE: Access Token aur sensitive credentials SIRF backend mein rakho.
 * Frontend sirf apne Node.js backend se baat karta hai.
 */

import axios from 'axios'

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'https://communication.edulab.in'

const api = axios.create({
  baseURL: `${API_BASE}/api`,
  headers: { 'Content-Type': 'application/json' },
})

// ─── Auth Token (JWT from your backend login) ──────────────────────────────
export const setAuthToken = (token) => {
  if (token) api.defaults.headers.common['Authorization'] = `Bearer ${token}`
  else delete api.defaults.headers.common['Authorization']
}

// ─── Response interceptor for error handling ──────────────────────────────
api.interceptors.response.use(
  res => res.data,
  err => {
    const msg = err.response?.data?.message || err.message || 'Kuch galat hua'
    return Promise.reject(new Error(msg))
  }
)

// ══════════════════════════════════════════════════════════════
//  TEMPLATES  — Meta WhatsApp Cloud API /message_templates
// ══════════════════════════════════════════════════════════════

export const templateService = {
  /** Saare templates fetch karo */
  getAll: (params = {}) =>
    api.get('/templates', { params }),

  /** Ek template ka detail */
  getById: (id) =>
    api.get(`/templates/${id}`),

  /**
   * Naya template create karo
   * Meta pe submit hoga approval ke liye
   * @param {Object} payload - { name, category, language, components }
   */
  create: (payload) =>
    api.post('/templates', payload),

  /** Template delete karo (Meta se bhi delete hoga) */
  delete: (id) =>
    api.delete(`/templates/${id}`),

  /** Template edit/update karo */
  update: (id, payload) =>
    api.put(`/templates/${id}`, payload),
}

// ══════════════════════════════════════════════════════════════
//  MESSAGES  — Meta WhatsApp Cloud API /messages
// ══════════════════════════════════════════════════════════════

export const messageService = {
  /**
   * Text message bhejo
   * @param {string} to - Phone number with country code (e.g. "919876543210")
   * @param {string} text
   */
  sendText: (to, text) =>
    api.post('/messages/send', { to, type: 'text', text }),

  /**
   * Approved template message bhejo
   * @param {string} to
   * @param {string} templateName
   * @param {string} languageCode - e.g. "en", "hi"
   * @param {Array}  components   - template variables
   */
  sendTemplate: (to, templateName, languageCode = 'en', components = []) =>
    api.post('/messages/send', {
      to,
      type: 'template',
      template: { name: templateName, language: { code: languageCode }, components },
    }),

  /**
   * Image message bhejo
   * @param {string} to
   * @param {string} imageUrl - publicly accessible URL
   * @param {string} caption
   */
  sendImage: (to, imageUrl, caption = '') =>
    api.post('/messages/send', { to, type: 'image', image: { link: imageUrl, caption } }),

  /**
   * Document/PDF bhejo
   */
  sendDocument: (to, docUrl, filename, caption = '') =>
    api.post('/messages/send', { to, type: 'document', document: { link: docUrl, filename, caption } }),

  /**
   * Interactive buttons bhejo
   */
  sendButtons: (to, bodyText, buttons) =>
    api.post('/messages/send', {
      to, type: 'interactive',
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
    }),

  /**
   * Message mark as read
   */
  markRead: (messageId) =>
    api.post('/messages/read', { message_id: messageId }),

  /** Conversation history fetch karo */
  getConversation: (contactId, params = {}) =>
    api.get(`/conversations/${contactId}/messages`, { params }),
}

// ══════════════════════════════════════════════════════════════
//  CONTACTS
// ══════════════════════════════════════════════════════════════

export const contactService = {
  getAll: (params = {}) =>
    api.get('/contacts', { params }),

  getById: (id) =>
    api.get(`/contacts/${id}`),

  create: (data) =>
    api.post('/contacts', data),

  update: (id, data) =>
    api.put(`/contacts/${id}`, data),

  delete: (id) =>
    api.delete(`/contacts/${id}`),

  /** CSV se bulk import */
  bulkImport: (formData) =>
    api.post('/contacts/import', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),
}

// ══════════════════════════════════════════════════════════════
//  BROADCASTS
// ══════════════════════════════════════════════════════════════

export const broadcastService = {
  getAll: () =>
    api.get('/broadcasts'),

  /**
   * Broadcast create karo
   * @param {Object} payload - { name, templateId, contactIds, scheduledAt }
   */
  create: (payload) =>
    api.post('/broadcasts', payload),

  getStats: (id) =>
    api.get(`/broadcasts/${id}/stats`),

  cancel: (id) =>
    api.post(`/broadcasts/${id}/cancel`),
}

// ══════════════════════════════════════════════════════════════
//  ANALYTICS
// ══════════════════════════════════════════════════════════════

export const analyticsService = {
  getOverview: (dateRange) =>
    api.get('/analytics/overview', { params: dateRange }),

  getMessageStats: (dateRange) =>
    api.get('/analytics/messages', { params: dateRange }),

  getTemplateStats: () =>
    api.get('/analytics/templates'),
}

// ══════════════════════════════════════════════════════════════
//  AUTH
// ══════════════════════════════════════════════════════════════

export const authService = {
  login: (credentials) =>
    api.post('/auth/login', credentials),

  logout: () =>
    api.post('/auth/logout'),

  getProfile: () =>
    api.get('/auth/me'),
}

export default api
