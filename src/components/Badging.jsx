import React, { useState, useEffect } from 'react';
import { 
  Clock, 
  UserCheck, 
  LogIn, 
  Search, 
  UserPlus, 
  AlertCircle, 
  CheckCircle2, 
  Timer,
  ChevronRight,
  LogOut,
  User
} from 'lucide-react';
import { STORAGE_KEYS, getData, saveData, logAction, getWeekString, syncAllData } from '../utils/storage';

export default function Badging({ setIsAuthenticated, setUserRole }) {
  // Tabs
  const [activeTab, setActiveTab] = useState('badge'); // 'badge' | 'register' | 'admin'

  // Data States
  const [members, setMembers] = useState([]);
  const [grades, setGrades] = useState([]);
  const [shifts, setShifts] = useState([]);

  // Clock state
  const [currentTime, setCurrentTime] = useState(new Date());

  // Logged-in Ninja state
  const [loggedMember, setLoggedMember] = useState(() => {
    const stored = localStorage.getItem('seimei_logged_member');
    try {
      return stored ? JSON.parse(stored) : null;
    } catch (e) {
      return null;
    }
  });

  // Ninja Login form state
  const [ninjaLoginForm, setNinjaLoginForm] = useState({
    username: '',
    password: ''
  });
  const [ninjaLoginError, setNinjaLoginError] = useState('');

  // Register Form State (Fonction removed, defaults to "Collaborateur")
  const [registerForm, setRegisterForm] = useState({
    nom: '',
    prenom: '',
    grade: '',
    username: '',
    password: ''
  });
  const [registerSuccess, setRegisterSuccess] = useState('');
  const [registerError, setRegisterError] = useState('');

  // Admin/Manager Login State
  const [loginForm, setLoginForm] = useState({
    username: '',
    password: ''
  });
  const [loginError, setLoginError] = useState('');

  // Status message for actions
  const [statusMessage, setStatusMessage] = useState(null); // { type: 'success'|'error', text: '' }

  // Load initial data
  const loadData = () => {
    setMembers(getData(STORAGE_KEYS.MEMBERS) || []);
    const loadedGrades = getData(STORAGE_KEYS.GRADES) || [];
    setGrades(loadedGrades);
    setShifts(getData(STORAGE_KEYS.SHIFTS) || []);

    if (loadedGrades.length > 0 && !registerForm.grade) {
      setRegisterForm(prev => ({ ...prev, grade: loadedGrades[0].name }));
    }
  };

  useEffect(() => {
    loadData();
    
    // Initial sync with cloud database
    syncAllData().then(() => loadData()).catch(err => console.error(err));

    // Recurring cloud sync every 5 seconds
    const cloudInterval = setInterval(() => {
      syncAllData().then(() => loadData()).catch(err => console.error(err));
    }, 5000);

    // Ticking Clock
    const clockInterval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    
    return () => {
      clearInterval(cloudInterval);
      clearInterval(clockInterval);
    };
  }, []);

  // Update member data if changed in localstorage
  useEffect(() => {
    if (loggedMember) {
      const dbMembers = getData(STORAGE_KEYS.MEMBERS) || [];
      const updated = dbMembers.find(m => m.id === loggedMember.id);
      if (updated && JSON.stringify(updated) !== JSON.stringify(loggedMember)) {
        setLoggedMember(updated);
        localStorage.setItem('seimei_logged_member', JSON.stringify(updated));
      }
    }
  }, [members]);



  // Clock-in allowed check (18h30 - 03h00)
  const isBadgingTimeAllowed = (date) => {
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const totalMinutes = hours * 60 + minutes;
    
    const minAllowed = 18 * 60 + 30; // 18h30 = 1110 minutes
    const maxAllowed = 3 * 60;       // 03h00 = 180 minutes
    
    return totalMinutes >= minAllowed || totalMinutes < maxAllowed;
  };

  // Calculate elapsed time
  const getElapsedTime = (startISO) => {
    const start = new Date(startISO);
    const diffMs = currentTime.getTime() - start.getTime();
    if (diffMs < 0) return '00h 00m 00s';
    
    const diffHrs = Math.floor(diffMs / 3600000);
    const diffMins = Math.floor((diffMs % 3600000) / 60000);
    const diffSecs = Math.floor((diffMs % 60000) / 1000);
    
    return `${String(diffHrs).padStart(2, '0')}h ${String(diffMins).padStart(2, '0')}m ${String(diffSecs).padStart(2, '0')}s`;
  };

  // Clock in handler
  const handleClockIn = () => {
    if (!loggedMember) return;

    if (!isBadgingTimeAllowed(currentTime)) {
      setStatusMessage({ 
        type: 'error', 
        text: "La prise de service est refusée. Le badgage est autorisé uniquement de 18h30 à 03h00 du matin." 
      });
      return;
    }

    const activeShift = shifts.find(s => s.memberId === loggedMember.id && !s.end);
    if (activeShift) {
      setStatusMessage({ type: 'error', text: "Vous êtes déjà en service." });
      return;
    }

    const newShift = {
      id: `SHF-${Date.now()}`,
      memberId: loggedMember.id,
      memberName: `${loggedMember.prenom} ${loggedMember.nom}`,
      grade: loggedMember.grade,
      start: new Date().toISOString(),
      end: null,
      duration: 0,
      week: getWeekString(new Date())
    };

    const updatedShifts = [newShift, ...shifts];
    saveData(STORAGE_KEYS.SHIFTS, updatedShifts);
    setShifts(updatedShifts);
    
    logAction(newShift.memberName, 'Badgage', `Début de service.`);
    setStatusMessage({ type: 'success', text: "Service débuté ! Bon travail." });
    
    setTimeout(() => setStatusMessage(null), 5000);
  };

  // Clock out handler
  const handleClockOut = async (activeShift) => {
    if (!loggedMember) return;

    const endTime = new Date();
    const startTime = new Date(activeShift.start);
    const diffMs = endTime.getTime() - startTime.getTime();
    const duration = Math.max(0.01, diffMs / 3600000); // duration in decimal hours

    const updatedShift = {
      ...activeShift,
      end: endTime.toISOString(),
      duration: Number(duration.toFixed(2))
    };

    const updatedShifts = shifts.map(s => {
      if (s.id === activeShift.id) {
        return updatedShift;
      }
      return s;
    });

    saveData(STORAGE_KEYS.SHIFTS, updatedShifts);
    setShifts(updatedShifts);
    
    logAction(loggedMember.prenom + ' ' + loggedMember.nom, 'Badgage', `Fin de service. Durée : ${duration.toFixed(2)}h.`);
    
    // Sum member completed hours for current week
    const currentWeek = activeShift.week;
    const completedHours = updatedShifts
      .filter(s => s.memberId === loggedMember.id && s.week === currentWeek && s.end)
      .reduce((sum, s) => sum + (s.duration || 0), 0);

    setStatusMessage({ 
      type: 'success', 
      text: `Service terminé (durée : ${duration.toFixed(2)}h).` 
    });

    setTimeout(() => setStatusMessage(null), 5000);
  };

  // Ninja Member Login
  const handleNinjaLogin = (e) => {
    e.preventDefault();
    setNinjaLoginError('');
    setStatusMessage(null);

    const user = ninjaLoginForm.username.trim().toLowerCase();
    const pass = ninjaLoginForm.password;

    if (!user || !pass) {
      setNinjaLoginError("Veuillez remplir tous les champs.");
      return;
    }

    const found = members.find(
      m => m.username?.toLowerCase() === user && m.password === pass
    );

    if (!found) {
      setNinjaLoginError("Identifiant ou mot de passe incorrect.");
      return;
    }

    if (found.statut === 'En attente') {
      setNinjaLoginError("Votre compte est en attente de validation par un responsable.");
      return;
    }

    if (found.statut === 'Exclu' || found.statut === 'Démissionnaire') {
      setNinjaLoginError("Votre compte est désactivé.");
      return;
    }

    // Success login
    setLoggedMember(found);
    localStorage.setItem('seimei_logged_member', JSON.stringify(found));
    setNinjaLoginForm({ username: '', password: '' });
  };

  // Ninja Logout
  const handleNinjaLogout = () => {
    localStorage.removeItem('seimei_logged_member');
    setLoggedMember(null);
    setStatusMessage(null);
  };

  // Member self-registration
  const handleRegister = (e) => {
    e.preventDefault();
    setRegisterSuccess('');
    setRegisterError('');

    if (!registerForm.prenom || !registerForm.nom) {
      setRegisterError("Veuillez remplir le prénom et le nom.");
      return;
    }

    // Check duplicate full name
    const duplicate = members.find(
      m => m.prenom.toLowerCase().trim() === registerForm.prenom.toLowerCase().trim() && 
           m.nom.toLowerCase().trim() === registerForm.nom.toLowerCase().trim()
    );

    if (duplicate) {
      setRegisterError("Un collaborateur avec ce nom et prénom est déjà enregistré.");
      return;
    }

    // Generate unique username (prenom.nom, accent-normalized, lowercase, deduplicated)
    const cleanPrenom = registerForm.prenom.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
    const cleanNom = registerForm.nom.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
    const baseUsername = `${cleanPrenom}.${cleanNom}`;
    let generatedUsername = baseUsername;
    let counter = 1;
    while (members.some(m => m.username?.toLowerCase() === generatedUsername)) {
      generatedUsername = `${baseUsername}${counter}`;
      counter++;
    }

    // Generate random 8-character password using readable mixed-case alphanumeric characters
    const chars = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let generatedPassword = "";
    for (let i = 0; i < 8; i++) {
      generatedPassword += chars.charAt(Math.floor(Math.random() * chars.length));
    }

    const ids = members.map(m => {
      const num = parseInt(m.id.replace('MEM-', ''), 10);
      return isNaN(num) ? 0 : num;
    });
    const maxId = ids.length > 0 ? Math.max(...ids) : 0;
    const newId = `MEM-${String(maxId + 1).padStart(3, '0')}`;

    const newMember = {
      id: newId,
      nom: registerForm.nom.toUpperCase().trim(),
      prenom: registerForm.prenom.trim(),
      grade: registerForm.grade,
      fonction: 'Collaborateur', // default
      username: generatedUsername,
      password: generatedPassword,
      dateEntree: new Date().toISOString().slice(0, 10),
      statut: 'En attente', // Demands approval
      privilege: 'Aucun',
      observations: 'Inscription autonome via le portail.',
      tenue: { remise: false, dateRemise: '', recuperee: false, dateRecuperation: '', observations: '' }
    };

    const updatedMembers = [...members, newMember];
    saveData(STORAGE_KEYS.MEMBERS, updatedMembers);
    setMembers(updatedMembers);

    logAction('Système', 'Inscription', `Nouvelle demande d'inscription ninja : ${newMember.prenom} ${newMember.nom}.`);

    setRegisterSuccess(
      `Demande d'inscription enregistrée pour ${newMember.prenom} ${newMember.nom} !\n\n` +
      `Notez précieusement vos identifiants de badgage (actifs après validation du compte) :\n` +
      `• Identifiant : ${generatedUsername}\n` +
      `• Sceau Secret (Mot de passe) : ${generatedPassword}`
    );
    
    // Reset form
    setRegisterForm({
      nom: '',
      prenom: '',
      grade: grades.length > 0 ? grades[0].name : '',
      username: '',
      password: ''
    });
  };

  // Administration/Manager Login
  const handleAdminLogin = (e) => {
    e.preventDefault();
    setLoginError('');

    const user = loginForm.username.trim().toLowerCase();
    const pass = loginForm.password;

    let role = null;
    let displayName = '';

    if (user === 'admin' && pass === 'seimei2026') {
      role = 'Admin';
      displayName = 'Administrateur (DG)';
    } else if (user === 'rh' && pass === 'seimeirh') {
      role = 'RH';
      displayName = 'OUEDRAOGO F. (RH)';
    } else if (user === 'compta' && pass === 'seimeicompta') {
      role = 'Comptabilité';
      displayName = 'DIALLO A. (Comptable)';
    } else {
      // Check members database for Gérant / Cogérant privilege
      const matchedMember = members.find(
        m => m.username?.toLowerCase() === user && m.password === pass
      );
      
      if (matchedMember) {
        if (matchedMember.privilege === 'Gérant' || matchedMember.privilege === 'Cogérant') {
          role = 'Admin'; // Give administrator role
          displayName = `${matchedMember.prenom} ${matchedMember.nom}`;
        } else {
          setLoginError("Votre compte n'a pas les privilèges d'accès à l'administration.");
          return;
        }
      }
    }

    if (role) {
      localStorage.setItem('seimei_authenticated', 'true');
      localStorage.setItem('seimei_user_role', role);
      localStorage.setItem('seimei_admin_name', displayName);
      setUserRole(role);
      setIsAuthenticated(true);
      logAction(displayName, 'Connexion', 'Accès autorisé à la console de gestion.');
    } else if (!loginError) {
      setLoginError("Identifiants de gestion incorrects.");
    }
  };

  // Filter Shifts
  const currentOnDuty = shifts.filter(s => !s.end);
  const activeShift = loggedMember ? shifts.find(s => s.memberId === loggedMember.id && !s.end) : null;

  // Personal week shifts history for logged member
  const currentWeekCode = getWeekString(currentTime);
  const myWeekShifts = loggedMember ? shifts.filter(s => s.memberId === loggedMember.id && s.week === currentWeekCode && s.end) : [];
  const myWeekHoursTotal = myWeekShifts.reduce((sum, s) => sum + (s.duration || 0), 0);

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--bg-secondary)',
      backgroundImage: 'radial-gradient(circle at 10% 20%, var(--bg-tertiary) 0%, transparent 40%)',
      padding: '20px',
      color: 'var(--text-primary)',
      transition: 'background var(--transition-normal)'
    }}>
      <div style={{
        width: '100%',
        maxWidth: '1100px',
        display: 'grid',
        gridTemplateColumns: '1fr 1.2fr',
        gap: '30px',
        background: 'var(--bg-primary)',
        borderRadius: 'var(--radius-lg)',
        boxShadow: 'var(--shadow-lg), var(--shadow-glow)',
        border: '2px solid var(--border-color)',
        overflow: 'hidden',
        minHeight: '650px'
      }} className="badging-container">
        
        {/* Left Panel: Clock, Info & Active list */}
        <div style={{
          background: '#1e150f',
          color: '#ebd9c1',
          padding: '40px 30px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          borderRight: '1px solid var(--border-color)',
          backgroundImage: 'linear-gradient(to bottom, rgba(0,0,0,0.1), rgba(0,0,0,0.5))'
        }}>
          <div>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '30px' }}>
              <svg width="28" height="28" viewBox="0 0 100 100" fill="currentColor" style={{ color: 'var(--accent-color)' }}>
                <path d="M 30,20 L 70,20 C 65,35 58,45 50,45 C 42,45 35,35 30,20 Z M 30,80 L 70,80 C 65,65 58,55 50,55 C 42,55 35,65 30,80 Z M 50,45 C 52.7,45 55,47.3 55,50 C 55,52.7 52.7,55 50,55 C 47.3,55 45,52.7 45,50 C 45,47.3 47.3,45 50,45 Z" />
              </svg>
              <div>
                <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 900, tracking: '1px', margin: 0 }}>
                  SEIMEI SÉCURITÉ
                </h1>
                <span style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '2px', color: 'var(--accent-color)', fontWeight: 800 }}>
                  Portail Clinique de Suna
                </span>
              </div>
            </div>

            {/* Digital Clock */}
            <div style={{ 
              background: 'rgba(0,0,0,0.2)', 
              borderRadius: 'var(--radius-md)', 
              padding: '24px', 
              textAlign: 'center',
              border: '1px solid rgba(255,255,255,0.05)',
              marginBottom: '35px'
            }}>
              <div style={{ display: 'flex', justifyService: 'center', alignItems: 'center', gap: '8px', color: 'var(--accent-color)', marginBottom: '4px' }}>
                <Clock size={16} />
                <span style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 600 }}>Heure Locale</span>
              </div>
              <div style={{ 
                fontFamily: 'var(--font-display)', 
                fontSize: '46px', 
                fontWeight: 800, 
                color: '#fff',
                textShadow: '0 0 10px rgba(45, 212, 191, 0.3)',
                letterSpacing: '2px'
              }}>
                {currentTime.toLocaleTimeString('fr-FR')}
              </div>
              <div style={{ fontSize: '13px', color: '#a6937c', marginTop: '6px', textTransform: 'capitalize' }}>
                {currentTime.toLocaleDateString('fr-FR', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
              </div>
            </div>

            {/* Currently Working list */}
            <div>
              <h3 style={{ fontSize: '12px', textTransform: 'uppercase', letterSpacing: '1px', color: '#a6937c', marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}>
                <Timer size={14} style={{ color: 'var(--accent-color)' }} />
                Ninjas en Service ({currentOnDuty.length})
              </h3>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '250px', overflowY: 'auto', paddingRight: '5px' }}>
                {currentOnDuty.length > 0 ? (
                  currentOnDuty.map(s => {
                    const m = members.find(mem => mem.id === s.memberId) || {};
                    return (
                      <div key={s.id} style={{
                        background: 'rgba(255, 255, 255, 0.03)',
                        border: '1px solid rgba(255,255,255,0.05)',
                        borderRadius: 'var(--radius-md)',
                        padding: '12px 15px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}>
                        <div>
                          <div style={{ fontWeight: 600, color: '#fff', fontSize: '14px' }}>{s.memberName}</div>
                          <div style={{ fontSize: '11px', color: '#a6937c' }}>{s.grade}</div>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                          <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--accent-color)' }}>
                            {getElapsedTime(s.start)}
                          </span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '9px', color: 'var(--success)' }}>
                            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--success)', display: 'inline-block', boxShadow: '0 0 6px var(--success)', animation: 'pulse 1.5s infinite' }}></span>
                            Actif
                          </span>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div style={{ textAlign: 'center', padding: '25px 10px', color: '#7c6c59', border: '1px dashed rgba(255,255,255,0.05)', borderRadius: 'var(--radius-md)', fontSize: '13px' }}>
                    Aucun ninja en service actuellement.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Footer note */}
          <div style={{ fontSize: '10px', color: '#7c6c59', marginTop: '20px', textAlign: 'center' }}>
            Hôpital de Suna &copy; 2026. Tous droits réservés.
          </div>
        </div>

        {/* Right Panel: Interactive Forms */}
        <div style={{ padding: '40px 35px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          
          {/* Tab Selection */}
          <div>
            <div style={{
              display: 'flex',
              background: 'var(--bg-secondary)',
              borderRadius: 'var(--radius-md)',
              padding: '4px',
              marginBottom: '30px',
              border: '1px solid var(--border-color)'
            }}>
              <button 
                type="button"
                onClick={() => { setActiveTab('badge'); setStatusMessage(null); }}
                style={{
                  flex: 1,
                  padding: '10px 12px',
                  border: 'none',
                  borderRadius: 'var(--radius-sm)',
                  background: activeTab === 'badge' ? 'var(--bg-primary)' : 'transparent',
                  color: activeTab === 'badge' ? 'var(--text-primary)' : 'var(--text-secondary)',
                  fontWeight: 600,
                  fontSize: '13px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  boxShadow: activeTab === 'badge' ? 'var(--shadow-sm)' : 'none',
                  transition: 'all var(--transition-fast)'
                }}
              >
                <Clock size={16} />
                <span>Pointer (Badge)</span>
              </button>
              
              <button 
                type="button"
                onClick={() => { setActiveTab('register'); setRegisterSuccess(''); setRegisterError(''); }}
                style={{
                  flex: 1,
                  padding: '10px 12px',
                  border: 'none',
                  borderRadius: 'var(--radius-sm)',
                  background: activeTab === 'register' ? 'var(--bg-primary)' : 'transparent',
                  color: activeTab === 'register' ? 'var(--text-primary)' : 'var(--text-secondary)',
                  fontWeight: 600,
                  fontSize: '13px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  boxShadow: activeTab === 'register' ? 'var(--shadow-sm)' : 'none',
                  transition: 'all var(--transition-fast)'
                }}
              >
                <UserPlus size={16} />
                <span>S'inscrire</span>
              </button>

              <button 
                type="button"
                onClick={() => { setActiveTab('admin'); setLoginError(''); }}
                style={{
                  flex: 1,
                  padding: '10px 12px',
                  border: 'none',
                  borderRadius: 'var(--radius-sm)',
                  background: activeTab === 'admin' ? 'var(--bg-primary)' : 'transparent',
                  color: activeTab === 'admin' ? 'var(--text-primary)' : 'var(--text-secondary)',
                  fontWeight: 600,
                  fontSize: '13px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  boxShadow: activeTab === 'admin' ? 'var(--shadow-sm)' : 'none',
                  transition: 'all var(--transition-fast)'
                }}
              >
                <LogIn size={16} />
                <span>Administration</span>
              </button>
            </div>

            {/* TAB CONTENT 1: BADGE IN/OUT (SECURITIZED FOR LOGGED MEMBER) */}
            {activeTab === 'badge' && (
              <div>
                {!loggedMember ? (
                  /* NINJA LOGIN CARD */
                  <form onSubmit={handleNinjaLogin}>
                    <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 800, marginBottom: '8px' }}>
                      Connexion Badgage Ninja
                    </h2>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '24px' }}>
                      Connectez-vous pour accéder à votre console de pointage personnelle.
                    </p>

                    {ninjaLoginError && (
                      <div style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '12px',
                        padding: '15px',
                        borderRadius: 'var(--radius-md)',
                        background: 'var(--danger-bg)',
                        color: 'var(--danger)',
                        border: '1px solid rgba(239, 68, 68, 0.2)',
                        fontSize: '13px',
                        fontWeight: 500,
                        marginBottom: '20px'
                      }}>
                        <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
                        <div>{ninjaLoginError}</div>
                      </div>
                    )}

                    <div className="form-group" style={{ marginBottom: '15px' }}>
                      <label className="form-label">Identifiant Ninja</label>
                      <input 
                        type="text" 
                        className="form-control"
                        placeholder="Identifiant"
                        value={ninjaLoginForm.username}
                        onChange={(e) => setNinjaLoginForm({...ninjaLoginForm, username: e.target.value})}
                        required
                      />
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                        💡 Membres existants : votre prénom en minuscules (ex: `takeo` / `kaito`)
                      </div>
                    </div>

                    <div className="form-group" style={{ marginBottom: '25px' }}>
                      <label className="form-label">Sceau Secret (Mot de passe)</label>
                      <input 
                        type="password" 
                        className="form-control"
                        placeholder="Mot de passe"
                        value={ninjaLoginForm.password}
                        onChange={(e) => setNinjaLoginForm({...ninjaLoginForm, password: e.target.value})}
                        required
                      />
                    </div>

                    <button type="submit" className="btn-primary" style={{ width: '100%', padding: '12px', justifyContent: 'center' }}>
                      Se Connecter
                    </button>
                  </form>
                ) : (
                  /* PERSONAL CLOCK CONSOLE FOR LOGGED NINJA */
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
                      <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 800, margin: 0 }}>
                        Espace de Pointage
                      </h2>
                      
                      <button 
                        onClick={handleNinjaLogout}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--danger)',
                          fontSize: '12px',
                          fontWeight: 600,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}
                        title="Se déconnecter de ma session ninja"
                      >
                        <LogOut size={14} /> Deconnexion
                      </button>
                    </div>

                    <div style={{
                      background: 'var(--bg-secondary)',
                      borderRadius: 'var(--radius-md)',
                      padding: '20px',
                      border: '1px solid var(--border-color)',
                      marginBottom: '20px'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                        <div style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '50%',
                          background: 'var(--accent-light)',
                          color: 'var(--accent-color)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 700
                        }}>
                          {loggedMember.prenom.charAt(0)}
                        </div>
                        <div>
                          <h4 style={{ fontSize: '15px', fontWeight: 700, margin: 0 }}>
                            {loggedMember.prenom} {loggedMember.nom}
                          </h4>
                          <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                            Grade : <strong>{loggedMember.grade}</strong>
                          </span>
                        </div>
                      </div>
                    </div>

                    {statusMessage && (
                      <div style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '12px',
                        padding: '15px',
                        borderRadius: 'var(--radius-md)',
                        background: statusMessage.type === 'success' ? 'var(--success-bg)' : 'var(--danger-bg)',
                        color: statusMessage.type === 'success' ? 'var(--success)' : 'var(--danger)',
                        border: `1px solid ${statusMessage.type === 'success' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)'}`,
                        fontSize: '13px',
                        fontWeight: 500,
                        marginBottom: '20px'
                      }}>
                        {statusMessage.type === 'success' ? <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: '2px' }} /> : <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />}
                        <div>{statusMessage.text}</div>
                      </div>
                    )}

                    {/* Clock console button */}
                    <div style={{
                      background: 'rgba(255, 255, 255, 0.2)',
                      borderRadius: 'var(--radius-md)',
                      padding: '24px',
                      border: '1px solid var(--border-color)',
                      textAlign: 'center',
                      marginBottom: '24px'
                    }}>
                      {activeShift ? (
                        <div>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: 'var(--warning)', fontWeight: 600, fontSize: '13px', marginBottom: '18px', padding: '6px 12px', background: 'var(--warning-bg)', borderRadius: 'var(--radius-full)' }}>
                            <Timer size={14} />
                            <span>En service depuis : {getElapsedTime(activeShift.start)}</span>
                          </div>
                          
                          <button 
                            type="button" 
                            onClick={() => handleClockOut(activeShift)}
                            style={{ 
                              width: '100%', 
                              padding: '14px', 
                              fontWeight: 700, 
                              fontSize: '15px',
                              justifyContent: 'center',
                              background: 'var(--danger)',
                              color: '#fff',
                              borderRadius: 'var(--radius-md)',
                              border: 'none',
                              cursor: 'pointer',
                              boxShadow: '0 4px 10px rgba(185, 28, 28, 0.2)',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px'
                            }}
                          >
                            <LogOut size={16} /> Finir son service (Terminer)
                          </button>
                        </div>
                      ) : (
                        <div>
                          <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '18px' }}>
                            Vous n'êtes pas en service.
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                              ⚠️ Prise de service possible de <strong>18h30 à 03h00</strong>.
                            </div>
                          </div>
                          
                          <button 
                            type="button" 
                            onClick={handleClockIn}
                            style={{ 
                              width: '100%', 
                              padding: '14px', 
                              fontWeight: 700, 
                              fontSize: '15px',
                              justifyContent: 'center',
                              background: 'var(--accent-color)',
                              color: '#fff',
                              borderRadius: 'var(--radius-md)',
                              border: 'none',
                              cursor: 'pointer',
                              boxShadow: '0 4px 10px rgba(26, 128, 118, 0.2)',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px'
                            }}
                          >
                            <LogIn size={16} /> Prendre son service (Démarrer)
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Stats for current week */}
                    <div>
                      <h4 style={{ fontSize: '11px', textTransform: 'uppercase', letterSpacing: '1px', color: 'var(--text-secondary)', marginBottom: '10px', fontWeight: 700 }}>
                        Mon Pointage de la Semaine ({currentWeekCode})
                      </h4>
                      <div style={{ background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', padding: '12px 15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px', border: '1px solid var(--border-color)', marginBottom: '12px' }}>
                        <span>Heures cumulées :</span>
                        <strong style={{ color: 'var(--accent-color)', fontSize: '15px' }}>{myWeekHoursTotal.toFixed(2)} h</strong>
                      </div>
                      
                      {myWeekShifts.length > 0 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', maxHeight: '120px', overflowY: 'auto' }}>
                          {myWeekShifts.map(s => (
                            <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--text-muted)', padding: '4px 0', borderBottom: '1px dashed var(--border-color)' }}>
                              <span>Le {new Date(s.end).toLocaleDateString('fr-FR')}</span>
                              <span>{s.duration.toFixed(2)} h</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB CONTENT 2: REGISTER (FONCTION REMOVED) */}
            {activeTab === 'register' && (
              <form onSubmit={handleRegister}>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 800, marginBottom: '8px' }}>
                  Formulaire d'Inscription Ninja
                </h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '24px' }}>
                  Inscrivez-vous pour rejoindre l'effectif SEIMEI. Votre accès doit être validé par un responsable.
                </p>

                {registerSuccess && (
                  <div style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '12px',
                    padding: '15px',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--success-bg)',
                    color: 'var(--success)',
                    border: '1px solid rgba(16, 185, 129, 0.2)',
                    fontSize: '13px',
                    fontWeight: 500,
                    marginBottom: '20px',
                    whiteSpace: 'pre-line'
                  }}>
                    <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
                    <div>{registerSuccess}</div>
                  </div>
                )}

                {registerError && (
                  <div style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '12px',
                    padding: '15px',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--danger-bg)',
                    color: 'var(--danger)',
                    border: '1px solid rgba(239, 68, 68, 0.2)',
                    fontSize: '13px',
                    fontWeight: 500,
                    marginBottom: '20px'
                  }}>
                    <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
                    <div>{registerError}</div>
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '15px' }}>
                  <div className="form-group">
                    <label className="form-label">Prénom *</label>
                    <input 
                      type="text" 
                      className="form-control"
                      placeholder="Naruto"
                      value={registerForm.prenom}
                      onChange={(e) => setRegisterForm({...registerForm, prenom: e.target.value})}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Nom *</label>
                    <input 
                      type="text" 
                      className="form-control"
                      placeholder="Uzumaki"
                      value={registerForm.nom}
                      onChange={(e) => setRegisterForm({...registerForm, nom: e.target.value})}
                      required
                    />
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: '15px' }}>
                  <label className="form-label">Grade</label>
                  <select 
                    className="form-control"
                    value={registerForm.grade}
                    onChange={(e) => setRegisterForm({...registerForm, grade: e.target.value})}
                    required
                  >
                    {grades.map(g => (
                      <option key={g.id} value={g.name}>{g.name}</option>
                    ))}
                  </select>
                </div>

                <button type="submit" className="btn-primary" style={{ width: '100%', padding: '12px', justifyContent: 'center' }}>
                  Valider mon Inscription
                </button>
              </form>
            )}

            {/* TAB CONTENT 3: ADMIN/MANAGER LOGIN */}
            {activeTab === 'admin' && (
              <form onSubmit={handleAdminLogin}>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 800, marginBottom: '8px' }}>
                  Accès Administration
                </h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '24px' }}>
                  Connectez-vous pour gérer le personnel, les paies et auditer les comptes.
                </p>

                {loginError && (
                  <div style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '12px',
                    padding: '15px',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--danger-bg)',
                    color: 'var(--danger)',
                    border: '1px solid rgba(239, 68, 68, 0.2)',
                    fontSize: '13px',
                    fontWeight: 500,
                    marginBottom: '20px'
                  }}>
                    <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
                    <div>{loginError}</div>
                  </div>
                )}

                <div className="form-group" style={{ marginBottom: '15px' }}>
                  <label className="form-label">Identifiant</label>
                  <input 
                    type="text" 
                    className="form-control"
                    placeholder="Nom d'utilisateur"
                    value={loginForm.username}
                    onChange={(e) => setLoginForm({...loginForm, username: e.target.value})}
                    required
                  />
                </div>

                <div className="form-group" style={{ marginBottom: '25px' }}>
                  <label className="form-label">Sceau Secret (Mot de passe)</label>
                  <input 
                    type="password" 
                    className="form-control"
                    placeholder="Mot de passe"
                    value={loginForm.password}
                    onChange={(e) => setLoginForm({...loginForm, password: e.target.value})}
                    required
                  />
                </div>

                <button type="submit" className="btn-primary" style={{ width: '100%', padding: '12px', justifyContent: 'center', marginBottom: '20px' }}>
                  Se connecter
                </button>

                {/* Info block with default credentials */}
                <div style={{
                  background: 'var(--bg-secondary)',
                  border: '1px dashed var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  padding: '15px',
                  fontSize: '11px',
                  color: 'var(--text-secondary)'
                }}>
                  <div style={{ fontWeight: 700, marginBottom: '6px', color: 'var(--text-primary)' }}>
                    🔑 Identifiants d'accès par défaut :
                  </div>
                  <ul style={{ paddingLeft: '15px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <li><strong>DG (Admin)</strong> : ID `admin` / Password `seimei2026`</li>
                    <li><strong>RH</strong> : ID `rh` / Password `seimeirh`</li>
                    <li><strong>Comptabilité</strong> : ID `compta` / Password `seimeicompta`</li>
                  </ul>
                </div>
              </form>
            )}

          </div>

          {/* Suna Medical Emblem */}
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', opacity: 0.35, marginTop: '30px' }}>
            <span style={{ fontSize: '11px', fontWeight: 600, letterSpacing: '1px' }}>HÔPITAL DE SUNAGAKURE</span>
          </div>

        </div>

      </div>
    </div>
  );
}
