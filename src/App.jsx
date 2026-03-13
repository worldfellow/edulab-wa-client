import { Toaster } from 'react-hot-toast';
import { AppProvider, useApp } from './context/AppContext';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import Dashboard from './pages/Dashboard';
import Conversations from './pages/Conversations';
import Templates from './pages/Templates';
import Broadcast from './pages/Broadcast';
import BotBuilder from './pages/BotBuilder';
import Analytics from './pages/Analytics';
import Settings from './pages/Settings';
import Login from './pages/Login';

const PAGES = {
  dashboard: Dashboard,
  conversations: Conversations,
  templates: Templates,
  broadcast: Broadcast,
  bot: BotBuilder,
  analytics: Analytics,
  settings: Settings,
};

function AppInner() {
  const { activeNav, isLoggedIn } = useApp();

  if (!isLoggedIn) {
    return (
      <>
        <Login />
        <Toaster position="bottom-right" />
      </>
    );
  }

  const Page = PAGES[activeNav] || (() => (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', flexDirection: 'column', gap: 12, color: 'var(--muted)' }}>
      <div style={{ fontSize: 48 }}>🚧</div>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--white)' }}>Coming Soon</div>
    </div>
  ));

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100%', overflow: 'hidden', background: 'var(--bg)' }}>
      <Sidebar />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <TopBar />
        <div style={{ flex: 1, overflow: 'hidden' }}>
          <Page />
        </div>
      </div>
      <Toaster position="bottom-right" toastOptions={{
        style: { background: 'var(--card)', color: 'var(--text)', border: '1px solid var(--border)', fontFamily: 'var(--font-body)', fontSize: 13 },
        success: { iconTheme: { primary: '#25D366', secondary: '#000' } },
      }} />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppInner />
    </AppProvider>
  );
}
