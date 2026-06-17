// LocalStorage Management and Seed Data for SEIMEI Manager
const ECHO_TOKEN = 'qDHY5q3qgDBQRDAN01CC';
const ECHO_BASE_URL = 'https://api.echovalue.dev/kv/default';

const STORAGE_KEYS = {
  MEMBERS: 'seimei_members',
  PAYROLL: 'seimei_payroll',
  SANCTIONS: 'seimei_sanctions',
  CONVOCATIONS: 'seimei_convocations',
  HISTORY: 'seimei_history',
  GRADES: 'seimei_grades',
  TREASURY: 'seimei_treasury',
  SHIFTS: 'seimei_shifts',
};

// Initial default grades
const DEFAULT_GRADES = [
  { id: 'GRD-001', name: 'Stagiaire', baseSalary: 100000, hourlyRate: 1500 },
  { id: 'GRD-002', name: 'Aspirant', baseSalary: 200000, hourlyRate: 2000 },
  { id: 'GRD-003', name: 'Intervenant', baseSalary: 275000, hourlyRate: 2250 },
  { id: 'GRD-004', name: 'Adepte', baseSalary: 350000, hourlyRate: 2500 },
  { id: 'GRD-005', name: 'Expert', baseSalary: 500000, hourlyRate: 3000 },
  { id: 'GRD-006', name: 'Chef de section', baseSalary: 650000, hourlyRate: 3500 }
];

// Initial members list - All set to Actif and cleaned of contact details
const INITIAL_MEMBERS = [
  {
    id: 'MEM-001',
    nom: 'GODA',
    prenom: 'Takeo',
    grade: 'Adepte',
    fonction: 'Cogérant',
    dateEntree: '2026-01-10',
    statut: 'Actif',
    privilege: 'Cogérant',
    observations: 'Collaborateur de confiance.'
  },
  {
    id: 'MEM-002',
    nom: 'GAÏA',
    prenom: 'Artel',
    grade: 'Stagiaire',
    fonction: 'Collaborateur',
    dateEntree: '2026-03-01',
    statut: 'Actif',
    privilege: 'Aucun',
    observations: 'En formation.'
  },
  {
    id: 'MEM-003',
    nom: 'CHIIKETSU',
    prenom: 'Kaito',
    grade: 'Aspirant',
    fonction: 'Cogérant',
    dateEntree: '2026-02-15',
    statut: 'Actif',
    privilege: 'Cogérant',
    observations: 'Aspirant cogérant dynamique.'
  },
  {
    id: 'MEM-004',
    nom: 'KASEI',
    prenom: 'Myu',
    grade: 'Stagiaire',
    fonction: 'Collaborateur',
    dateEntree: '2026-04-01',
    statut: 'Actif',
    privilege: 'Aucun',
    observations: 'Ponctuel et à l\'écoute.'
  },
  {
    id: 'MEM-005',
    nom: 'TSUKINO',
    prenom: 'Meiko',
    grade: 'Stagiaire',
    fonction: 'Collaborateur',
    dateEntree: '2026-04-01',
    statut: 'Actif',
    privilege: 'Aucun',
    observations: 'Très bonne attitude.'
  },
  {
    id: 'MEM-006',
    nom: 'HANAZORA',
    prenom: 'Ilya',
    grade: 'Stagiaire',
    fonction: 'Collaborateur',
    dateEntree: '2026-03-15',
    statut: 'Actif',
    privilege: 'Aucun',
    observations: 'En formation.'
  },
  {
    id: 'MEM-007',
    nom: 'IZUMA',
    prenom: 'Izuma',
    grade: 'Stagiaire',
    fonction: 'Collaborateur',
    dateEntree: '2026-05-01',
    statut: 'Actif',
    privilege: 'Aucun',
    observations: 'Nouvelle recrue.'
  },
  {
    id: 'MEM-008',
    nom: 'AMEKAZE',
    prenom: 'Megumi',
    grade: 'Stagiaire',
    fonction: 'Collaborateur',
    dateEntree: '2026-04-10',
    statut: 'Actif',
    privilege: 'Aucun',
    observations: 'Sérieuse.'
  },
  {
    id: 'MEM-009',
    nom: 'CHIGIRI',
    prenom: 'Gaki',
    grade: 'Adepte',
    fonction: 'Collaborateur',
    dateEntree: '2026-01-20',
    statut: 'Actif',
    privilege: 'Aucun',
    observations: 'Bon élément de terrain.'
  },
  {
    id: 'MEM-010',
    nom: 'SAKIMODO',
    prenom: 'Yukio',
    grade: 'Stagiaire',
    fonction: 'Collaborateur',
    dateEntree: '2026-03-20',
    statut: 'Actif',
    privilege: 'Aucun',
    observations: 'En formation pratique.'
  },
  {
    id: 'MEM-011',
    nom: 'KARAKAO',
    prenom: 'Aro',
    grade: 'Stagiaire',
    fonction: 'Collaborateur',
    dateEntree: '2026-04-15',
    statut: 'Actif',
    privilege: 'Aucun',
    observations: 'Investi dans ses tâches.'
  },
  {
    id: 'MEM-012',
    nom: 'KESUKE',
    prenom: 'Rem',
    grade: 'Stagiaire',
    fonction: 'Collaborateur',
    dateEntree: '2026-03-10',
    statut: 'Actif',
    privilege: 'Aucun',
    observations: 'Très actif.'
  },
  {
    id: 'MEM-013',
    nom: 'MIZUNO',
    prenom: 'Daiki',
    grade: 'Stagiaire',
    fonction: 'Collaborateur',
    dateEntree: '2026-04-12',
    statut: 'Actif',
    privilege: 'Aucun',
    observations: 'Ponctuel.'
  },
  {
    id: 'MEM-014',
    nom: 'TSUBAHARA',
    prenom: 'Natsuri',
    grade: 'Aspirant',
    fonction: 'Collaborateur',
    dateEntree: '2026-02-01',
    statut: 'Actif',
    privilege: 'Aucun',
    observations: 'Futur cadre potentiel.'
  },
  {
    id: 'MEM-015',
    nom: 'KYŌJI',
    prenom: 'Uta',
    grade: 'Stagiaire',
    fonction: 'Collaborateur',
    dateEntree: '2026-05-01',
    statut: 'Actif',
    privilege: 'Aucun',
    observations: 'Nouvelle recrue prometteuse.'
  },
  {
    id: 'MEM-016',
    nom: 'MIGANE',
    prenom: 'Joto',
    grade: 'Stagiaire',
    fonction: 'Collaborateur',
    dateEntree: '2026-04-18',
    statut: 'Actif',
    privilege: 'Aucun',
    observations: 'En bonne progression.'
  },
  {
    id: 'MEM-017',
    nom: 'HATTORI',
    prenom: 'Komu',
    grade: 'Expert',
    fonction: 'Cogérant',
    dateEntree: '2026-01-05',
    statut: 'Actif',
    privilege: 'Cogérant',
    observations: 'Expert cogérant principal de la structure.'
  },
  {
    id: 'MEM-018',
    nom: 'HAKUMEI',
    prenom: 'Maarik',
    grade: 'Stagiaire',
    fonction: 'Collaborateur',
    dateEntree: '2026-03-25',
    statut: 'Actif',
    privilege: 'Aucun',
    observations: 'Bon esprit d\'équipe.'
  },
  {
    id: 'MEM-019',
    nom: 'SHIROGANE',
    prenom: 'Roa',
    grade: 'Stagiaire',
    fonction: 'Collaborateur',
    dateEntree: '2026-04-20',
    statut: 'Actif',
    privilege: 'Aucun',
    observations: 'Motivée.'
  },
  {
    id: 'MEM-020',
    nom: 'TATSUKI',
    prenom: 'Jun',
    grade: 'Stagiaire',
    fonction: 'Collaborateur',
    dateEntree: '2026-05-02',
    statut: 'Actif',
    privilege: 'Aucun',
    observations: 'Récemment intégré.'
  },
  {
    id: 'MEM-021',
    nom: 'KIMURA',
    prenom: 'Shingen',
    grade: 'Stagiaire',
    fonction: 'Collaborateur',
    dateEntree: '2026-04-25',
    statut: 'Actif',
    privilege: 'Aucun',
    observations: 'Respecte les consignes.'
  },
  {
    id: 'MEM-022',
    nom: 'RAN',
    prenom: 'Seto',
    grade: 'Stagiaire',
    fonction: 'Collaborateur',
    dateEntree: '2026-03-05',
    statut: 'Actif',
    privilege: 'Aucun',
    observations: 'Collaborateur.'
  },
  {
    id: 'MEM-023',
    nom: 'HAZAN',
    prenom: 'Tetsuya',
    grade: 'Stagiaire',
    fonction: 'Collaborateur',
    dateEntree: '2026-04-05',
    statut: 'Actif',
    privilege: 'Aucun',
    observations: 'Sérieux.'
  },
  {
    id: 'MEM-024',
    nom: 'SITSUBA',
    prenom: 'Yugo',
    grade: 'Stagiaire',
    fonction: 'Collaborateur',
    dateEntree: '2026-02-10',
    statut: 'Actif',
    privilege: 'Aucun',
    observations: 'Collaborateur.'
  },
  {
    id: 'MEM-025',
    nom: 'MIGANE',
    prenom: 'Kasume',
    grade: 'Stagiaire',
    fonction: 'Collaborateur',
    dateEntree: '2026-04-20',
    statut: 'Actif',
    privilege: 'Aucun',
    observations: 'Assidu.'
  }
];

// Clean slate: no initial payroll, sanctions or convocations
const INITIAL_PAYROLL = [];
const INITIAL_SANCTIONS = [];
const INITIAL_CONVOCATIONS = [];

// Initial audit history
const INITIAL_HISTORY = [
  {
    id: 'HST-001',
    timestamp: new Date().toISOString(),
    user: 'Administrateur',
    action: 'Initialisation',
    details: 'Initialisation de la base SEIMEI Manager à blanc (collaborateurs actifs uniquement).'
  }
];

// Sanitize/Map privilege
export const sanitizePrivilege = (privilege) => {
  if (!privilege) return 'Aucun';
  const clean = privilege.trim();
  if (clean === 'Conseiller') return 'Cogérant';
  if (clean === 'Soigneur') return 'Aucun';
  if (['Aucun', 'Cogérant', 'Gérant'].includes(clean)) {
    return clean;
  }
  return 'Aucun';
};

export const initStorage = () => {
  const CURRENT_VERSION = 'v7.0';
  
  // 1. Initialize keys if they do not exist (preserves existing data)
  if (!localStorage.getItem(STORAGE_KEYS.GRADES)) {
    localStorage.setItem(STORAGE_KEYS.GRADES, JSON.stringify(DEFAULT_GRADES));
  }
  if (!localStorage.getItem(STORAGE_KEYS.MEMBERS)) {
    localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(INITIAL_MEMBERS));
  }
  if (!localStorage.getItem(STORAGE_KEYS.PAYROLL)) {
    localStorage.setItem(STORAGE_KEYS.PAYROLL, JSON.stringify(INITIAL_PAYROLL));
  }
  if (!localStorage.getItem(STORAGE_KEYS.SANCTIONS)) {
    localStorage.setItem(STORAGE_KEYS.SANCTIONS, JSON.stringify(INITIAL_SANCTIONS));
  }
  if (!localStorage.getItem(STORAGE_KEYS.CONVOCATIONS)) {
    localStorage.setItem(STORAGE_KEYS.CONVOCATIONS, JSON.stringify(INITIAL_CONVOCATIONS));
  }
  if (!localStorage.getItem(STORAGE_KEYS.HISTORY)) {
    localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(INITIAL_HISTORY));
  }
  if (localStorage.getItem(STORAGE_KEYS.TREASURY) === null) {
    localStorage.setItem(STORAGE_KEYS.TREASURY, JSON.stringify(15000000)); // Default 15M Rios
  }
  if (!localStorage.getItem(STORAGE_KEYS.SHIFTS)) {
    localStorage.setItem(STORAGE_KEYS.SHIFTS, JSON.stringify([]));
  }

  // 2. Non-destructive database migrations
  try {
    const existingMembers = localStorage.getItem(STORAGE_KEYS.MEMBERS);
    if (existingMembers) {
      const membersData = JSON.parse(existingMembers);
      if (Array.isArray(membersData)) {
        const seen = new Set();
        const deduplicated = [];
        let hasDuplicates = false;
        let hasMissingAuth = false;
        membersData.forEach(m => {
          if (m && m.id) {
            if (seen.has(m.id)) {
              hasDuplicates = true;
            } else {
              seen.add(m.id);
              // Migrate missing username and password
              if (!m.username || !m.password) {
                m.username = m.prenom.toLowerCase().trim().replace(/\s+/g, '');
                m.password = m.prenom.toLowerCase().trim().replace(/\s+/g, '');
                hasMissingAuth = true;
              }
              deduplicated.push(m);
            }
          }
        });
        if (hasDuplicates || hasMissingAuth) {
          localStorage.setItem(STORAGE_KEYS.MEMBERS, JSON.stringify(deduplicated));
          console.warn("Deduplicated and migrated members auth in localStorage.");
        }
      }
    }
  } catch (e) {
    console.error("Deduplication/Migration error with members:", e);
  }

  try {
    const existingPayroll = localStorage.getItem(STORAGE_KEYS.PAYROLL);
    if (existingPayroll) {
      const payrollData = JSON.parse(existingPayroll);
      if (Array.isArray(payrollData)) {
        const memberGroups = {};
        payrollData.forEach(p => {
          if (p && p.memberId) {
            if (!memberGroups[p.memberId]) {
              memberGroups[p.memberId] = [];
            }
            memberGroups[p.memberId].push(p);
          }
        });

        const deduplicated = [];
        let refundedAmount = 0;
        let hasDuplicates = false;

        Object.keys(memberGroups).forEach(memberId => {
          const group = memberGroups[memberId];
          const weeksSeen = new Set();
          
          group.sort((a, b) => {
            if (a.semaine && !b.semaine) return -1;
            if (!a.semaine && b.semaine) return 1;
            return 0;
          });

          group.forEach(p => {
            const weekKey = p.semaine || 'no-week';
            const isDuplicate = weeksSeen.has(weekKey) || (weekKey === 'no-week' && weeksSeen.size > 0);
            
            if (isDuplicate) {
              hasDuplicates = true;
              refundedAmount += Number(p.total || 0);
            } else {
              weeksSeen.add(weekKey);
              deduplicated.push(p);
            }
          });
        });

        if (hasDuplicates) {
          localStorage.setItem(STORAGE_KEYS.PAYROLL, JSON.stringify(deduplicated));
          console.warn(`Aggressively deduplicated payroll array in localStorage.`);
        }
      }
    }
  } catch (e) {
    console.error("Deduplication error with payroll:", e);
  }

  try {
    const existingVersion = localStorage.getItem('seimei_version');
    if (existingVersion && existingVersion !== CURRENT_VERSION) {
      // Create auto-backup before migration
      try {
        const autoBackup = {};
        Object.values(STORAGE_KEYS).forEach(storageKey => {
          const val = localStorage.getItem(storageKey);
          if (val) autoBackup[storageKey] = JSON.parse(val);
        });
        autoBackup._metadata = {
          version: existingVersion,
          timestamp: new Date().toISOString(),
          exporter: 'Système (Sauvegarde automatique de migration)'
        };
        localStorage.setItem('seimei_backup_auto', JSON.stringify(autoBackup));
      } catch (backupErr) {
        console.error("Auto backup error:", backupErr);
      }

      // Overwrite/restore grades to defaults when migrating to v7.0
      localStorage.setItem(STORAGE_KEYS.GRADES, JSON.stringify(DEFAULT_GRADES));
    }
    
    // Migrate missing hourlyRate in GRADES
    try {
      const existingGrades = localStorage.getItem(STORAGE_KEYS.GRADES);
      if (existingGrades) {
        const parsed = JSON.parse(existingGrades);
        if (Array.isArray(parsed) && parsed.length > 0) {
          let migrated = false;
          const updated = parsed.map(g => {
            if (g.hourlyRate === undefined) {
              migrated = true;
              const name = String(g.name).toLowerCase();
              let rate = 2000;
              if (name.includes('stagiaire')) rate = 1500;
              else if (name.includes('aspirant')) rate = 2000;
              else if (name.includes('intervenant')) rate = 2250;
              else if (name.includes('adepte')) rate = 2500;
              else if (name.includes('expert')) rate = 3000;
              else if (name.includes('chef')) rate = 3500;
              return { ...g, hourlyRate: rate };
            }
            return g;
          });
          if (migrated) {
            localStorage.setItem(STORAGE_KEYS.GRADES, JSON.stringify(updated));
          }
        }
      }
    } catch (e) {
      console.error("Migration error for grade hourly rates:", e);
    }
  } catch (e) {
    console.error("Migration error with grades:", e);
  }

  try {
    const existingPayroll = localStorage.getItem(STORAGE_KEYS.PAYROLL);
    if (existingPayroll) {
      const payrollData = JSON.parse(existingPayroll);
      let migrated = false;
      const updatedPayroll = payrollData.map(p => {
        if (p.heures === undefined) {
          migrated = true;
          return { ...p, heures: 0 }; // Append missing hours field to old records
        }
        return p;
      });
      if (migrated) {
        localStorage.setItem(STORAGE_KEYS.PAYROLL, JSON.stringify(updatedPayroll));
      }
    }
  } catch (e) {
    console.error("Migration error with payroll:", e);
  }

  // Update current version
  localStorage.setItem('seimei_version', CURRENT_VERSION);
};

export const getData = (key) => {
  try {
    initStorage();
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error(`Error reading key ${key} from localStorage:`, e);
    // Safe fallback seeds
    if (key === STORAGE_KEYS.GRADES) return DEFAULT_GRADES;
    if (key === STORAGE_KEYS.MEMBERS) return INITIAL_MEMBERS;
    return [];
  }
};

export const saveData = (key, data) => {
  try {
    const dataStr = JSON.stringify(data);
    localStorage.setItem(key, dataStr);
    
    // Asynchronously push to EchoValue KV cloud database
    fetch(`${ECHO_BASE_URL}/${key}`, {
      method: 'POST',
      headers: {
        'x-token': ECHO_TOKEN,
        'Content-Type': 'text/plain'
      },
      body: dataStr
    }).catch(err => console.error(`Error pushing key ${key} to cloud:`, err));
  } catch (e) {
    console.error(`Error writing key ${key} to localStorage:`, e);
  }
};

export const syncKeyFromCloud = async (key) => {
  try {
    const res = await fetch(`${ECHO_BASE_URL}/${key}`, {
      method: 'GET',
      headers: { 'x-token': ECHO_TOKEN }
    });
    if (res.status === 200) {
      const text = await res.text();
      if (text && text.trim() && text !== 'null') {
        const cloudData = JSON.parse(text);
        const localText = localStorage.getItem(key);
        if (JSON.stringify(cloudData) !== localText) {
          localStorage.setItem(key, JSON.stringify(cloudData));
          window.dispatchEvent(new Event('storage'));
        }
      }
    } else if (res.status === 404) {
      // Key does not exist in cloud yet. Push local data to cloud!
      const localData = localStorage.getItem(key);
      if (localData) {
        await fetch(`${ECHO_BASE_URL}/${key}`, {
          method: 'POST',
          headers: {
            'x-token': ECHO_TOKEN,
            'Content-Type': 'text/plain'
          },
          body: localData
        });
      }
    }
  } catch (err) {
    console.error(`Sync error from cloud for key ${key}:`, err);
  }
};

export const syncAllData = async () => {
  const keys = Object.values(STORAGE_KEYS);
  for (const key of keys) {
    await syncKeyFromCloud(key);
  }
};

// Log action in audit history
export const logAction = (user, action, details) => {
  const history = getData(STORAGE_KEYS.HISTORY);
  const newLog = {
    id: `HST-${Date.now()}`,
    timestamp: new Date().toISOString(),
    user,
    action,
    details
  };
  history.unshift(newLog); // Put new actions on top
  saveData(STORAGE_KEYS.HISTORY, history);
};

// Calculate ISO Week string (e.g. 2026-W23)
export const getWeekString = (dateInput) => {
  const date = new Date(dateInput);
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + 3 - (date.getDay() + 6) % 7);
  const week1 = new Date(date.getFullYear(), 0, 4);
  week1.setDate(week1.getDate() + 3 - (week1.getDay() + 6) % 7);
  const weekNo = 1 + Math.round(((date.getTime() - week1.getTime()) / 86400000 - 3 + (week1.getDay() + 6) % 7) / 7);
  return `${date.getFullYear()}-W${String(weekNo).padStart(2, '0')}`;
};

// Check if a daily automatic end-of-service backup needs to be created (runs after 3 AM)
export const checkAndCreateDailyBackup = () => {
  try {
    const now = new Date();
    const serviceDate = new Date(now.getTime());
    
    // If the hour is before 3 AM, it's considered part of the previous day's shift/service
    if (now.getHours() < 3) {
      serviceDate.setDate(serviceDate.getDate() - 1);
    }
    
    const serviceDateString = serviceDate.toISOString().slice(0, 10); // YYYY-MM-DD
    const lastBackupDate = localStorage.getItem('seimei_last_daily_backup_date');

    if (lastBackupDate !== serviceDateString) {
      const backupData = {};
      Object.keys(STORAGE_KEYS).forEach(key => {
        const storageKey = STORAGE_KEYS[key];
        const val = localStorage.getItem(storageKey);
        backupData[storageKey] = val ? JSON.parse(val) : [];
      });

      backupData._metadata = {
        version: localStorage.getItem('seimei_version') || 'v7.0',
        timestamp: now.toISOString(),
        exporter: 'Système (Sauvegarde automatique de fin de service)'
      };

      const dailyBackupsStr = localStorage.getItem('seimei_daily_backups');
      const dailyBackups = dailyBackupsStr ? JSON.parse(dailyBackupsStr) : [];
      
      // Add new daily backup point
      dailyBackups.unshift({
        date: serviceDateString,
        timestamp: now.toISOString(),
        data: backupData
      });

      // Keep only last 7 backups (one rolling week of history)
      if (dailyBackups.length > 7) {
        dailyBackups.pop();
      }

      localStorage.setItem('seimei_daily_backups', JSON.stringify(dailyBackups));
      localStorage.setItem('seimei_last_daily_backup_date', serviceDateString);
      
      logAction('Système', 'Sauvegarde Auto', `Sauvegarde de fin de service créée automatiquement pour le jour de service ${serviceDateString}.`);
    }
  } catch (e) {
    console.error("Error creating daily backup:", e);
  }
};

export { STORAGE_KEYS };
