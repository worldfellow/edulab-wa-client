import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { fetchTemplates } from '../services/whatsappApi';
import * as authApi from '../services/authApi';
import toast from 'react-hot-toast';

const AppContext = createContext(null);

export const AppProvider = ({ children }) => {
  // Try to load accounts from storage, or fallback to migrating old single account
  const storedAccounts = localStorage.getItem('wa_accounts');
  const oldSingleAcct = {
    id: 'default_1',
    name: 'Default Account',
    token: localStorage.getItem('wa_token') || '',
    phoneId: localStorage.getItem('wa_phone_id') || '',
    businessId: localStorage.getItem('wa_business_id') || '',
    phoneNumber: localStorage.getItem('wa_phone_number') || '',
  };

  const initialAccounts = storedAccounts ? JSON.parse(storedAccounts) : 
    (oldSingleAcct.token && oldSingleAcct.phoneId) ? [oldSingleAcct] : [];

  const [accounts, setAccounts] = useState(initialAccounts);
  
  const [activeAccountId, setActiveAccountId] = useState(
    localStorage.getItem('wa_active_account_id') || (initialAccounts.length > 0 ? initialAccounts[0].id : null)
  );

  // Derive the active credentials for backward compatibility
  const credentials = accounts.find(a => a.id === activeAccountId) || {
    token: '', phoneId: '', businessId: '', phoneNumber: ''
  };

  const [isConfigured, setIsConfigured] = useState(false);
  const [templates, setTemplates] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeNav, setActiveNav] = useState('dashboard');
  const [theme, setTheme] = useState(localStorage.getItem('wd_theme') || 'dark');
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('wa_user') || 'null'));
  const [token, setToken] = useState(localStorage.getItem('wa_token_v2') || '');
  const [refreshToken, setRefreshToken] = useState(localStorage.getItem('wa_refresh_token') || '');

  // Sync theme with HTML attribute
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('wd_theme', theme);
  }, [theme]);

  useEffect(() => {
    const { token, phoneId, businessId } = credentials;
    setIsConfigured(!!(token && phoneId && businessId));
  }, [credentials]);

  // Sync credentials across tabs (also syncs accounts)
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === 'wa_accounts') {
        const newAccounts = JSON.parse(e.newValue || '[]');
        setAccounts(newAccounts);
      }
      if (e.key === 'wa_active_account_id') {
        setActiveAccountId(e.newValue);
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const data = await authApi.login(email, password);
      // Normalize response shape (some backends wrap in data or return tokens differently)
      const user = data.user || data.data?.user || data?.userData || null;
      const accessToken = data.tokens?.access?.token || data.data?.tokens?.access?.token || data.accessToken || data.token || '';
      const refreshToken = data.tokens?.refresh?.token || data.data?.tokens?.refresh?.token || data.refreshToken || '';

      if (!user || !accessToken) {
        toast.error('Login failed: invalid response from server');
        return false;
      }

      localStorage.setItem('wa_user', JSON.stringify(user));
      localStorage.setItem('wa_token_v2', accessToken);
      localStorage.setItem('wa_refresh_token', refreshToken);
      setUser(user);
      setToken(accessToken);
      setRefreshToken(refreshToken);
      toast.success('Welcome back!');
      return true;
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
      return false;
    } finally {
      setLoading(false);
    }
  };

  const register = async (name, email, password) => {
    setLoading(true);
    try {
      const data = await authApi.register(name, email, password);
      const user = data.user || data.data?.user || data?.userData || null;
      const accessToken = data.tokens?.access?.token || data.data?.tokens?.access?.token || data.accessToken || data.token || '';
      const refreshToken = data.tokens?.refresh?.token || data.data?.tokens?.refresh?.token || data.refreshToken || '';

      if (!user || !accessToken) {
        toast.error('Registration failed: invalid response from server');
        return false;
      }

      localStorage.setItem('wa_user', JSON.stringify(user));
      localStorage.setItem('wa_token_v2', accessToken);
      localStorage.setItem('wa_refresh_token', refreshToken);
      setUser(user);
      setToken(accessToken);
      setRefreshToken(refreshToken);
      toast.success('Registration successful!');
      return true;
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
      return false;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      if (refreshToken) {
        await authApi.logout(refreshToken);
      }
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      setUser(null);
      setToken('');
      setRefreshToken('');
      localStorage.removeItem('wa_user');
      localStorage.removeItem('wa_token_v2');
      localStorage.removeItem('wa_refresh_token');
      toast.success('Logged out');
    }
  };

  const toggleTheme = () => setTheme(p => p === 'dark' ? 'light' : 'dark');

  const saveCredentials = (creds) => {
    // If we're updating the currently active account via the old saveCredentials approach:
    setAccounts(prev => {
      let updated = [...prev];
      if (activeAccountId) {
        updated = updated.map(a => a.id === activeAccountId ? { ...a, ...creds } : a);
      } else {
        // No accounts yet, create first one
        const newAcct = { id: `acct_${Date.now()}`, name: 'My Account', ...creds };
        updated = [newAcct];
        setActiveAccountId(newAcct.id);
        localStorage.setItem('wa_active_account_id', newAcct.id);
      }
      localStorage.setItem('wa_accounts', JSON.stringify(updated));
      return updated;
    });
    
    // Also save to generic old storage for safety if something relies on it
    localStorage.setItem('wa_token', creds.token);
    localStorage.setItem('wa_phone_id', creds.phoneId);
    localStorage.setItem('wa_business_id', creds.businessId);
    localStorage.setItem('wa_phone_number', creds.phoneNumber || '');
    
    toast.success('Credentials saved!');
  };

  const switchAccount = (accountId) => {
    setActiveAccountId(accountId);
    localStorage.setItem('wa_active_account_id', accountId);
    
    // Update old generic storage keys for anything that strictly reads local storage initially
    const targetAccount = accounts.find(a => a.id === accountId);
    if (targetAccount) {
      localStorage.setItem('wa_token', targetAccount.token);
      localStorage.setItem('wa_phone_id', targetAccount.phoneId);
      localStorage.setItem('wa_business_id', targetAccount.businessId);
      localStorage.setItem('wa_phone_number', targetAccount.phoneNumber || '');
    }
    toast.success('Switched Account!');
    // Trigger template reload on switch
    getTemplates();
  };

  const addNewAccount = (accountData) => {
    const newId = `acct_${Date.now()}`;
    const newAcct = { id: newId, ...accountData };
    setAccounts(prev => {
      const updated = [...prev, newAcct];
      localStorage.setItem('wa_accounts', JSON.stringify(updated));
      return updated;
    });
    switchAccount(newId);
  };
  
  const deleteAccount = (accountId) => {
    setAccounts(prev => {
      const updated = prev.filter(a => a.id !== accountId);
      localStorage.setItem('wa_accounts', JSON.stringify(updated));
      if (accountId === activeAccountId && updated.length > 0) {
        switchAccount(updated[0].id);
      } else if (updated.length === 0) {
        setActiveAccountId(null);
        localStorage.removeItem('wa_active_account_id');
      }
      return updated;
    });
    toast.success('Account deleted');
  };

  const getTemplates = useCallback(async () => {
    if (!user || !credentials.businessId || !credentials.token) {
      console.log('getTemplates skipped:', { hasUser: !!user, hasBizId: !!credentials.businessId, hasToken: !!credentials.token });
      setTemplates([]);
      return;
    }
    console.log('getTemplates fetching for', credentials.businessId);
    setLoading(true);
    try {
      const data = await fetchTemplates(credentials.businessId, credentials.token);
      setTemplates(data?.data || []);
    } catch (err) {
      console.error('getTemplates error:', err);
      toast.error('Templates fetch failed: ' + (err.response?.data?.error?.message || err.message));
    } finally {
      setLoading(false);
    }
  }, [credentials.businessId, credentials.token, user]);

  useEffect(() => {
    if (user && isConfigured) {
      getTemplates();
    } else {
      setTemplates([]); // Clear templates if account is not configured or not logged in
    }
  }, [isConfigured, activeAccountId, getTemplates, user]);

  // Mock conversations (replace with real DB/Socket data)
  useEffect(() => {
    setConversations([
      {
        id: '1', name: 'Rahul Sharma', phone: '+919876543210', lastMsg: 'Lecture reschedule ho gaya?', time: '11:32 AM', unread: 3, status: 'active', messages: [
          { id: 'm1', from: 'bot', text: 'Namaste Rahul! 👋 Aapka lecture reschedule ho gaya hai. Naya time: Mar 10 at 2 PM', time: '10:00 AM', type: 'template' },
          { id: 'm2', from: 'user', text: 'Lecture reschedule ho gaya?', time: '11:30 AM' },
          { id: 'm3', from: 'bot', text: 'Haan Rahul ji! Naya time 2 PM hai aaj.', time: '11:31 AM' },
          { id: 'm4', from: 'user', text: 'Lecture reschedule ho gaya?', time: '11:32 AM' },
        ]
      },
      {
        id: '2', name: 'Priya Mehta', phone: '+918765432109', lastMsg: 'Assignment submit ho gaya ✓', time: '10:45 AM', unread: 0, status: 'resolved', messages: [
          { id: 'm1', from: 'bot', text: 'Priya, aapka assignment successfully submit ho gaya! 🎉', time: '10:40 AM', type: 'template' },
          { id: 'm2', from: 'user', text: 'Assignment submit ho gaya ✓', time: '10:45 AM' },
        ]
      },
      {
        id: '3', name: 'Amit Kumar', phone: '+917654321098', lastMsg: 'Exam form kab bharna hai?', time: '9:20 AM', unread: 1, status: 'active', messages: [
          { id: 'm1', from: 'user', text: 'Exam form kab bharna hai?', time: '9:20 AM' },
        ]
      },
      {
        id: '4', name: 'Sneha Patel', phone: '+916543210987', lastMsg: 'Thanks!', time: 'Yesterday', unread: 0, status: 'resolved', messages: [
          { id: 'm1', from: 'bot', text: 'Viva session confirm hua aapka! 📅', time: 'Yesterday', type: 'template' },
          { id: 'm2', from: 'user', text: 'Thanks!', time: 'Yesterday' },
        ]
      },
      {
        id: '5', name: 'Vikram Singh', phone: '+915432109876', lastMsg: 'Viva session confirm hua?', time: 'Yesterday', unread: 2, status: 'active', messages: [
          { id: 'm1', from: 'user', text: 'Viva session confirm hua?', time: 'Yesterday' },
          { id: 'm2', from: 'user', text: 'Please reply karo', time: 'Yesterday' },
        ]
      },
    ]);
  }, []);

  return (
    <AppContext.Provider value={{
      accounts, activeAccountId, switchAccount, addNewAccount, deleteAccount,
      credentials, saveCredentials, isConfigured,
      templates, getTemplates, loading,
      conversations, setConversations,
      activeNav, setActiveNav,
      theme, toggleTheme,
      user, token, login, logout, register, isLoggedIn: !!user
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);
