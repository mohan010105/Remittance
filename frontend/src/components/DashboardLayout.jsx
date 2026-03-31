import { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { supabase } from '../services/supabaseClient';
import ChatWidget from './ChatWidget';

export default function DashboardLayout() {
  const [user, setUser] = useState(null);
  const [userName, setUserName] = useState('');
  const [userRole, setUserRole] = useState('sender');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const loadUser = async () => {
      if (sessionStorage.getItem('mock_admin') === 'true') {
        setUser({ id: 'admin-123', email: 'admin@MJM IntelliPay.com' });
        setUserName('System Administrator');
        setUserRole('admin');
        return;
      }
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setUser(session.user);
        const meta = session.user.user_metadata || {};
        setUserName(meta.full_name || meta.name || session.user.email?.split('@')[0] || 'User');
        setUserRole(meta.role || 'sender');
      }
    };
    loadUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUser(session.user);
        const meta = session.user.user_metadata || {};
        setUserName(meta.full_name || meta.name || session.user.email?.split('@')[0] || 'User');
        setUserRole(meta.role || 'sender');
      } else {
        setUser(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleLogout = async () => {
    sessionStorage.removeItem('mock_admin');
    await supabase.auth.signOut();
    navigate('/login');
  };

  const navItems = userRole === 'admin'
    ? [
        { to: '/dashboard/admin', icon: '📈', label: 'Admin Overview', end: true },
        { to: '/dashboard/admin/fx', icon: '💱', label: 'FX Agent Monitor' },
        { to: '/dashboard/admin/corridors', icon: '🌍', label: 'Corridor Analytics' },
        { to: '/dashboard/admin/routes', icon: '🛣️', label: 'Route Performance' },
        { to: '/dashboard/admin/treasury', icon: '🏦', label: 'Treasury & Liquidity' },
        { to: '/dashboard/admin/fraud', icon: '🛡️', label: 'Fraud Operations' },
      ]
    : [
        { to: '/dashboard', icon: '📊', label: 'Dashboard', end: true },
        { to: '/dashboard/send', icon: '💸', label: 'Send Transactions' },
        { to: '/dashboard/received', icon: '📥', label: 'Received Transactions' },
        { to: '/dashboard/history', icon: '📋', label: 'Transaction History' },
        { to: '/dashboard/new-transfer', icon: '🚀', label: 'New Transfer' },
      ];

  return (
    <div className="dashboard-shell">
      {/* Sidebar */}
      <aside className={`sidebar ${sidebarCollapsed ? 'collapsed' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <div className="logo-icon">
              <img src="/assets/mjm_logo.png" alt="MJM" style={{ width: '100%', height: '100%', borderRadius: '4px', objectFit: 'cover' }} />
            </div>
            {!sidebarCollapsed && <span className="brand-text">MJM IntelliPay</span>}
          </div>
          <button
            className="sidebar-toggle"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            title={sidebarCollapsed ? 'Expand' : 'Collapse'}
          >
            {sidebarCollapsed ? '→' : '←'}
          </button>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? 'active' : ''}`
              }
            >
              <span className="sidebar-icon">{item.icon}</span>
              {!sidebarCollapsed && <span className="sidebar-label">{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-info">
            <div className="user-avatar">
              {userName.charAt(0).toUpperCase()}
            </div>
            {!sidebarCollapsed && (
              <div className="user-details">
                <span className="user-name">{userName}</span>
                {/* <span className="user-role">{userRole}</span> */}
              </div>
            )}
          </div>
          <button className="logout-btn" onClick={handleLogout} title="Logout">
            {sidebarCollapsed ? '🚪' : '🚪 Logout'}
          </button>
        </div>
      </aside>

      {/* Main content area */}
      <div className="dashboard-main">
        <header className="dashboard-header">
          <div className="header-left">
            <h2 className="header-greeting">
              Welcome back, <span className="header-name">{userName}</span>
            </h2>
            <p className="header-subtitle">
              {userRole === 'admin'
                ? 'System orchestration and multi-agent network monitoring'
                : (userRole === 'receiver' ? 'Track incoming transfers & payouts' : 'Manage your global money transfers')}
            </p>
          </div>
          <div className="header-right">
            {userRole === 'admin' && (
              <div className="header-badge" style={{ background: '#3b82f6', color: 'white', borderColor: '#2563eb' }}>
                ⚙️ Admin Orchestrator
              </div>
            )}
          </div>
        </header>

        <main className="dashboard-content">
          <Outlet context={{ user, userName, userRole }} />
        </main>
        <ChatWidget user={user} />
      </div>
    </div>
  );
}
