import { format, formatDistanceToNow, isToday, isYesterday } from 'date-fns'

/**
 * Timestamp ko readable format mein convert karo
 */
export function formatTime(timestamp) {
  if (!timestamp) return ''
  const date = new Date(timestamp)
  if (isToday(date)) return format(date, 'h:mm a')
  if (isYesterday(date)) return 'Kal'
  return format(date, 'dd MMM')
}

export function formatDateTime(timestamp) {
  if (!timestamp) return ''
  return format(new Date(timestamp), 'MMM d, yyyy h:mm a')
}

export function timeAgo(timestamp) {
  if (!timestamp) return ''
  return formatDistanceToNow(new Date(timestamp), { addSuffix: true })
}

/**
 * Phone number format karo
 * "919876543210" → "+91 98765 43210"
 */
export function formatPhone(phone) {
  if (!phone) return ''
  const cleaned = phone.replace(/\D/g, '')
  if (cleaned.startsWith('91') && cleaned.length === 12) {
    return `+91 ${cleaned.slice(2, 7)} ${cleaned.slice(7)}`
  }
  return `+${cleaned}`
}

/**
 * Number ko compact form mein show karo
 * 12847 → "12.8K"
 */
export function compactNumber(n) {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M'
  if (n >= 1_000) return (n / 1_000).toFixed(1) + 'K'
  return String(n)
}

/**
 * Template variable placeholder replace karo
 * "Namaste {{1}}, aapka order {{2}} hai" → "Namaste Rahul, aapka order #123 hai"
 */
export function fillTemplate(text, vars = []) {
  return vars.reduce(
    (t, val, i) => t.replace(`{{${i + 1}}}`, val),
    text
  )
}

/**
 * Status color map
 */
export const STATUS_COLORS = {
  Approved: { color: '#25D366', bg: 'rgba(37,211,102,0.1)' },
  approved: { color: '#25D366', bg: 'rgba(37,211,102,0.1)' },
  Pending:  { color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' },
  pending:  { color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' },
  Rejected: { color: '#ef4444', bg: 'rgba(239,68,68,0.1)' },
  rejected: { color: '#ef4444', bg: 'rgba(239,68,68,0.1)' },
  sent:     { color: '#94a3b8', bg: 'rgba(148,163,184,0.1)' },
  delivered:{ color: '#3b82f6', bg: 'rgba(59,130,246,0.1)' },
  read:     { color: '#25D366', bg: 'rgba(37,211,102,0.1)' },
  failed:   { color: '#ef4444', bg: 'rgba(239,68,68,0.1)' },
}

export const CATEGORY_COLORS = {
  Utility:        { color: '#3b82f6', bg: 'rgba(59,130,246,0.1)' },
  Marketing:      { color: '#f97316', bg: 'rgba(249,115,22,0.1)' },
  Authentication: { color: '#a855f7', bg: 'rgba(168,85,247,0.1)' },
}

/**
 * Avatar initials nikalo
 */
export function getInitials(name = '') {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
}

/**
 * Name se deterministic avatar color
 */
const AVATAR_COLORS = ['#25D366','#3b82f6','#f97316','#a855f7','#ec4899','#06b6d4','#f59e0b']
export function getAvatarColor(name = '') {
  const code = [...name].reduce((acc, c) => acc + c.charCodeAt(0), 0)
  return AVATAR_COLORS[code % AVATAR_COLORS.length]
}

/**
 * Debounce utility
 */
export function debounce(fn, delay) {
  let timer
  return (...args) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), delay)
  }
}
