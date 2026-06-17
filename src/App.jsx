import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Users, 
  CreditCard, 
  ShieldAlert, 
  CalendarRange, 
  FileCheck2, 
  History as HistoryIcon,
  Sun,
  Moon,
  ChevronRight,
  ShieldCheck,
  Settings,
  Database
} from 'lucide-react';

// Import components
import Dashboard from './components/Dashboard';
import Personnel from './components/Personnel';
import Payroll from './components/Payroll';
import Sanctions from './components/Sanctions';
import Convocations from './components/Convocations';
import Tenues from './components/Tenues';
import History from './components/History';
import GradesConfig from './components/GradesConfig';
import Backup from './components/Backup';
import Badging from './components/Badging';
import { initStorage, checkAndCreateDailyBackup, syncAllData } from './utils/storage';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isAuthenticated, setIsAuthenticated] = useState(
    localStorage.getItem('seimei_authenticated') === 'true'
  );
  const [userRole, setUserRole] = useState(
    localStorage.getItem('seimei_user_role') || 'Consultation'
  );
  const [isDarkMode, setIsDarkMode] = useState(true); // Default to a premium dark mode
  const [syncStatus, setSyncStatus] = useState('syncing'); // 'syncing' | 'synced' | 'error'

  // Initialize mock db on startup
  useEffect(() => {
    initStorage();
    checkAndCreateDailyBackup();
    
    // Initial sync with cloud database
    syncAllData()
      .then(() => setSyncStatus('synced'))
      .catch(() => setSyncStatus('error'));

    // Recurring cloud sync every 5 seconds
    const syncInterval = setInterval(() => {
      syncAllData()
        .then(() => setSyncStatus('synced'))
        .catch(() => setSyncStatus('error'));
    }, 5000);

    return () => clearInterval(syncInterval);
  }, []);

  // Update theme class on HTML/body element
  useEffect(() => {
    const root = window.document.documentElement;
    if (isDarkMode) {
      root.classList.add('dark-mode');
    } else {
      root.classList.remove('dark-mode');
    }
  }, [isDarkMode]);

  // Adjust active tab if role changes and role doesn't have access to current tab
  useEffect(() => {
    const allowed = visibleTabs.some(t => t.id === activeTab);
    if (!allowed) {
      setActiveTab('dashboard');
    }
  }, [userRole]);

  // Determine current display username based on role
  const getCurrentUserName = () => {
    const storedName = localStorage.getItem('seimei_admin_name');
    if (storedName) return storedName;
    if (userRole === 'Admin') return 'Administrateur (DG)';
    if (userRole === 'RH') return 'OUEDRAOGO F. (RH)';
    if (userRole === 'Comptabilité') return 'DIALLO A. (Comptable)';
    return 'Consultant Externe';
  };

  // Define tab configuration and permission filters
  const tabs = [
    { id: 'dashboard', label: 'Tableau de bord', icon: <LayoutDashboard size={18} />, component: <Dashboard /> },
    { id: 'personnel', label: 'Membres Personnel', icon: <Users size={18} />, component: <Personnel userRole={userRole} currentUserName={getCurrentUserName()} />, roles: ['Admin', 'RH', 'Consultation'] },
    { id: 'paies', label: 'Gestion Paies', icon: <CreditCard size={18} />, component: <Payroll userRole={userRole} currentUserName={getCurrentUserName()} />, roles: ['Admin', 'Comptabilité', 'Consultation'] },
    { id: 'sanctions', label: 'Avertissements', icon: <ShieldAlert size={18} />, component: <Sanctions userRole={userRole} currentUserName={getCurrentUserName()} />, roles: ['Admin', 'RH', 'Consultation'] },
    { id: 'convocations', label: 'À Convoquer / RDV', icon: <CalendarRange size={18} />, component: <Convocations userRole={userRole} currentUserName={getCurrentUserName()} />, roles: ['Admin', 'RH', 'Consultation'] },
    { id: 'tenues', label: 'Suivi Tenues', icon: <FileCheck2 size={18} />, component: <Tenues userRole={userRole} currentUserName={getCurrentUserName()} />, roles: ['Admin', 'RH', 'Consultation'] },
    { id: 'grades', label: 'Configuration Grades', icon: <Settings size={18} />, component: <GradesConfig userRole={userRole} currentUserName={getCurrentUserName()} />, roles: ['Admin'] },
    { id: 'backup', label: 'Sauvegarde & BDD', icon: <Database size={18} />, component: <Backup userRole={userRole} currentUserName={getCurrentUserName()} />, roles: ['Admin'] },
    { id: 'history', label: 'Journal d\'Audit', icon: <HistoryIcon size={18} />, component: <History />, roles: ['Admin', 'Consultation'] }
  ];

  // Filter tabs that are visible for current role
  const visibleTabs = tabs.filter(tab => !tab.roles || tab.roles.includes(userRole));

  // Get current active component
  const activeComponent = tabs.find(tab => tab.id === activeTab)?.component || <Dashboard />;

  if (!isAuthenticated) {
    return <Badging setIsAuthenticated={setIsAuthenticated} setUserRole={setUserRole} />;
  }

  return (
    <div className="app-container">
      {/* Sidebar Navigation */}
      <aside className="sidebar">
        <div className="sidebar-brand" style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'center', textAlign: 'center', padding: '24px 12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <svg width="22" height="22" viewBox="0 0 100 100" fill="currentColor" style={{ color: 'var(--accent-color)', flexShrink: 0 }}>
              <path d="M 30,20 L 70,20 C 65,35 58,45 50,45 C 42,45 35,35 30,20 Z M 30,80 L 70,80 C 65,65 58,55 50,55 C 42,55 35,65 30,80 Z M 50,45 C 52.7,45 55,47.3 55,50 C 55,52.7 52.7,55 50,55 C 47.3,55 45,52.7 45,50 C 45,47.3 47.3,45 50,45 Z" />
            </svg>
            <span className="sidebar-logo" style={{ fontSize: '18px' }}>SEIMEI</span>
            <span className="sidebar-logo-tag">MGR</span>
          </div>
          <div style={{ fontSize: '9px', textTransform: 'uppercase', letterSpacing: '1.5px', color: 'var(--accent-color)', fontWeight: '800', marginTop: '2px' }}>
            Hôpital de Suna
          </div>
        </div>
        
        <ul className="sidebar-menu">
          {visibleTabs.map(tab => (
            <li key={tab.id}>
              <button 
                className={`sidebar-item-btn ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            </li>
          ))}
        </ul>

        {/* Sidebar Footer - Current Session Info */}
        <div className="sidebar-footer" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div className="user-profile-badge">
            <div className="user-avatar">
              {getCurrentUserName().charAt(0)}
            </div>
            <div className="user-info">
              <span className="user-name">{getCurrentUserName()}</span>
              <span className="user-role">{userRole}</span>
            </div>
          </div>
          
          <button 
            type="button"
            className="btn-secondary" 
            onClick={() => {
              localStorage.removeItem('seimei_authenticated');
              localStorage.removeItem('seimei_user_role');
              localStorage.removeItem('seimei_admin_name');
              setIsAuthenticated(false);
            }}
            style={{ 
              width: '100%', 
              padding: '8px 12px', 
              fontSize: '12px', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center', 
              gap: '6px', 
              background: 'rgba(255, 255, 255, 0.05)', 
              border: '1px solid rgba(255, 255, 255, 0.1)',
              color: '#ebd9c1',
              borderRadius: 'var(--radius-sm)',
              cursor: 'pointer'
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
            Retour au Badgage
          </button>
        </div>
      </aside>

      {/* Main Panel */}
      <div className="main-wrapper">
        {/* Top Header */}
        <header className="top-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h1 className="page-title">
              {tabs.find(t => t.id === activeTab)?.label}
            </h1>
            <ChevronRight size={16} className="text-muted" />
            <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>SEIMEI Manager</span>
          </div>

          <div className="header-actions" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {/* Cloud Sync Status Badge */}
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: 'var(--radius-full)',
              fontSize: '11px',
              fontWeight: 600,
              background: syncStatus === 'synced' ? 'var(--success-bg)' :
                          syncStatus === 'syncing' ? 'var(--info-bg)' : 'var(--danger-bg)',
              color: syncStatus === 'synced' ? 'var(--success)' :
                     syncStatus === 'syncing' ? 'var(--info)' : 'var(--danger)',
              border: `1px solid ${
                syncStatus === 'synced' ? 'rgba(34, 197, 94, 0.2)' :
                syncStatus === 'syncing' ? 'rgba(59, 130, 246, 0.2)' : 'rgba(239, 68, 68, 0.2)'
              }`,
              transition: 'all 0.3s ease'
            }} title="Synchronisation en temps réel avec la base de données cloud">
              <span style={{
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                background: syncStatus === 'synced' ? 'var(--success)' :
                            syncStatus === 'syncing' ? 'var(--info)' : 'var(--danger)',
                display: 'inline-block',
                animation: syncStatus === 'syncing' ? 'pulse 1s infinite' : 'none'
              }}></span>
              {syncStatus === 'synced' ? 'Nuage Synchro ☁️' :
               syncStatus === 'syncing' ? 'Synchronisation... 🔄' : 'Erreur Synchro ⚠️'}
            </div>

            {/* Dark Mode Toggle */}
            <button 
              className="icon-btn" 
              onClick={() => setIsDarkMode(!isDarkMode)}
              title={isDarkMode ? "Passer en Mode Clair" : "Passer en Mode Sombre"}
            >
              {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </header>

        {/* View Component Render */}
        <main className="content-container" key={activeTab}>
          {activeComponent}
        </main>
      </div>
    </div>
  );
}
