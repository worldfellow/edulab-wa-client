import { createContext, useContext, useReducer, useEffect, useCallback } from 'react'
import { setAuthToken, authService } from '../services/whatsapp'
import { fetchTemplates } from '../services/whatsappApi'

const AppContext = createContext(null)

const initialState = {
  user: null,
  isAuthenticated: false,
  loading: true,
  conversations: [],
  selectedConvId: null,
  unreadTotal: 0,
  socketConnected: false,
  templates: [],
}

function reducer(state, action) {
  switch (action.type) {
    case 'SET_USER':
      return { ...state, user: action.payload, isAuthenticated: !!action.payload, loading: false }
    case 'SET_LOADING':
      return { ...state, loading: action.payload }
    case 'SET_CONVERSATIONS':
      return {
        ...state,
        conversations: action.payload,
        unreadTotal: action.payload.reduce((s, c) => s + (c.unreadCount || 0), 0),
      }
    case 'UPDATE_CONVERSATION':
      return {
        ...state,
        conversations: state.conversations.map(c =>
          c.id === action.payload.id ? { ...c, ...action.payload } : c
        ),
      }
    case 'ADD_CONVERSATION':
      return { ...state, conversations: [action.payload, ...state.conversations] }
    case 'SELECT_CONV':
      return { ...state, selectedConvId: action.payload }
    case 'SOCKET_STATUS':
      return { ...state, socketConnected: action.payload }
    case 'SET_TEMPLATES':
      return { ...state, templates: action.payload };
    case 'LOGOUT':
      return { ...initialState, loading: false }
    default:
      return state
  }
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState)

  const getTemplates = useCallback(async () => {
    try {
      const res = await fetchTemplates();
      if (res && res.data) {
        dispatch({ type: 'SET_TEMPLATES', payload: res.data });
      }
    } catch (error) {
      console.error('Failed to fetch templates:', error);
    }
  }, []);

  // Check existing session on mount
  useEffect(() => {
    const token = localStorage.getItem('wd_token')
    if (token) {
      setAuthToken(token)
      authService.getProfile()
        .then(user => dispatch({ type: 'SET_USER', payload: user }))
        .catch(() => {
          localStorage.removeItem('wd_token')
          dispatch({ type: 'SET_LOADING', payload: false })
        })
    } else {
      dispatch({ type: 'SET_LOADING', payload: false })
    }
  }, [])

  const login = useCallback(async (credentials) => {
    const { token, user } = await authService.login(credentials)
    localStorage.setItem('wd_token', token)
    setAuthToken(token)
    dispatch({ type: 'SET_USER', payload: user })
    return user
  }, [])

  const logout = useCallback(async () => {
    try { await authService.logout() } catch (_) { }
    localStorage.removeItem('wd_token')
    setAuthToken(null)
    dispatch({ type: 'LOGOUT' })
  }, [])

  return (
    <AppContext.Provider value={{ state, dispatch, login, logout, getTemplates, templates: state.templates, loading: state.loading }}>
      {children}
    </AppContext.Provider>
  )
}

export const useApp = () => {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}
