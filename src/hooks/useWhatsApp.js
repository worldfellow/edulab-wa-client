import { useState, useEffect, useCallback, useRef } from 'react'
import { templateService, messageService, contactService, broadcastService, analyticsService } from '../services/whatsapp'
import toast from 'react-hot-toast'

// ─── Generic fetch hook ────────────────────────────────────────────────────
export function useFetch(fetchFn, deps = [], options = {}) {
  const [data, setData] = useState(options.initialData ?? null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const mountedRef = useRef(true)

  const execute = useCallback(async (...args) => {
    setLoading(true)
    setError(null)
    try {
      const result = await fetchFn(...args)
      if (mountedRef.current) setData(result)
      return result
    } catch (err) {
      if (mountedRef.current) setError(err.message)
    } finally {
      if (mountedRef.current) setLoading(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  useEffect(() => {
    execute()
    return () => { mountedRef.current = false }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [execute])

  return { data, loading, error, refetch: execute }
}

// ─── Templates ─────────────────────────────────────────────────────────────
export function useTemplates(params) {
  const { data, loading, error, refetch } = useFetch(
    () => templateService.getAll(params),
    [JSON.stringify(params)]
  )

  const createTemplate = useCallback(async (payload) => {
    const toastId = toast.loading('Template submit ho raha hai...')
    try {
      const result = await templateService.create(payload)
      toast.success('Template Meta ko submit ho gaya! Approval mein 24h lag sakte hain.', { id: toastId })
      await refetch()
      return result
    } catch (err) {
      toast.error(err.message, { id: toastId })
      throw err
    }
  }, [refetch])

  const deleteTemplate = useCallback(async (id) => {
    const toastId = toast.loading('Delete ho raha hai...')
    try {
      await templateService.delete(id)
      toast.success('Template delete ho gaya!', { id: toastId })
      await refetch()
    } catch (err) {
      toast.error(err.message, { id: toastId })
    }
  }, [refetch])

  return {
    templates: data?.data || [],
    total: data?.total || 0,
    loading, error, refetch,
    createTemplate, deleteTemplate,
  }
}

// ─── Conversations ─────────────────────────────────────────────────────────
export function useConversationMessages(contactId) {
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)

  const fetchMessages = useCallback(async () => {
    if (!contactId) return
    setLoading(true)
    try {
      const result = await messageService.getConversation(contactId)
      setMessages(result?.messages || [])
    } catch (_) {}
    setLoading(false)
  }, [contactId])

  useEffect(() => { fetchMessages() }, [fetchMessages])

  const sendText = useCallback(async (to, text) => {
    setSending(true)
    try {
      const sent = await messageService.sendText(to, text)
      setMessages(prev => [...prev, {
        id: sent.id || Date.now(),
        direction: 'outbound',
        type: 'text',
        text: { body: text },
        timestamp: new Date().toISOString(),
        status: 'sent',
      }])
      return sent
    } catch (err) {
      toast.error('Message send nahi hua: ' + err.message)
      throw err
    } finally {
      setSending(false)
    }
  }, [])

  const sendTemplate = useCallback(async (to, templateName, lang, components) => {
    setSending(true)
    try {
      const sent = await messageService.sendTemplate(to, templateName, lang, components)
      setMessages(prev => [...prev, {
        id: sent.id || Date.now(),
        direction: 'outbound',
        type: 'template',
        template: { name: templateName },
        timestamp: new Date().toISOString(),
        status: 'sent',
      }])
      toast.success('Template message bhej diya!')
      return sent
    } catch (err) {
      toast.error('Template send nahi hua: ' + err.message)
      throw err
    } finally {
      setSending(false)
    }
  }, [])

  // Append incoming message (called from Socket.io handler in parent)
  const appendMessage = useCallback((msg) => {
    setMessages(prev => {
      if (prev.find(m => m.id === msg.id)) return prev
      return [...prev, msg]
    })
  }, [])

  return { messages, loading, sending, sendText, sendTemplate, appendMessage, refetch: fetchMessages }
}

// ─── Contacts ──────────────────────────────────────────────────────────────
export function useContacts(params) {
  const { data, loading, error, refetch } = useFetch(
    () => contactService.getAll(params),
    [JSON.stringify(params)]
  )

  const createContact = useCallback(async (data) => {
    try {
      const result = await contactService.create(data)
      toast.success('Contact add ho gaya!')
      await refetch()
      return result
    } catch (err) {
      toast.error(err.message)
      throw err
    }
  }, [refetch])

  return {
    contacts: data?.data || [],
    total: data?.total || 0,
    loading, error, refetch, createContact,
  }
}

// ─── Analytics ─────────────────────────────────────────────────────────────
export function useAnalytics(dateRange) {
  const { data, loading, refetch } = useFetch(
    () => analyticsService.getOverview(dateRange),
    [JSON.stringify(dateRange)]
  )
  return { analytics: data, loading, refetch }
}

// ─── Broadcasts ────────────────────────────────────────────────────────────
export function useBroadcasts() {
  const { data, loading, refetch } = useFetch(broadcastService.getAll)

  const createBroadcast = useCallback(async (payload) => {
    const toastId = toast.loading('Broadcast schedule ho raha hai...')
    try {
      const result = await broadcastService.create(payload)
      toast.success('Broadcast schedule ho gaya!', { id: toastId })
      await refetch()
      return result
    } catch (err) {
      toast.error(err.message, { id: toastId })
      throw err
    }
  }, [refetch])

  return {
    broadcasts: data?.data || [],
    loading, refetch, createBroadcast,
  }
}
