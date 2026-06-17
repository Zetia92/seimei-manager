import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  User, 
  Eye, 
  Download, 
  Upload, 
  X,
  FileText,
  Calendar,
  AlertTriangle,
  ClipboardList
} from 'lucide-react';
import { STORAGE_KEYS, getData, saveData, logAction, sanitizePrivilege, getWeekString } from '../utils/storage';
import { exportToCSV, parseCSVMembers, printDocument } from '../utils/export';

const STATUTS = ['Actif', 'Absence justifiée', 'Absence injustifiée', 'Suspendu', 'Exclu', 'Démissionnaire', 'En attente'];
const PRIVILEGES = ['Aucun', 'Cogérant', 'Gérant'];

export default function Personnel({ userRole, currentUserName }) {
  const [members, setMembers] = useState([]);
  const [grades, setGrades] = useState([]);
  const [payroll, setPayroll] = useState([]);
  const [sanctions, setSanctions] = useState([]);
  const [convocations, setConvocations] = useState([]);
  const [shifts, setShifts] = useState([]);
  
  // Search & Filter state
  const [search, setSearch] = useState('');
  const [selectedGrade, setSelectedGrade] = useState('');
  const [selectedStatut, setSelectedStatut] = useState('');
  const [selectedServiceFilter, setSelectedServiceFilter] = useState('');
  
  // Modals state
  const [showFormModal, setShowFormModal] = useState(false);
  const [showFicheModal, setShowFicheModal] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);
  const [isEditMode, setIsEditMode] = useState(false);
  
  // Individual File (Fiche) Tab state
  const [activeFicheTab, setActiveFicheTab] = useState('infos');
  

  
  // Member Form State
  const [formState, setFormState] = useState({
    nom: '',
    prenom: '',
    grade: '',
    fonction: '',
    username: '',
    password: '',
    statut: 'Actif',
    privilege: 'Aucun',
    observations: ''
  });

  const loadAllData = () => {
    setMembers(getData(STORAGE_KEYS.MEMBERS));
    const loadedGrades = getData(STORAGE_KEYS.GRADES);
    setGrades(loadedGrades);
    setPayroll(getData(STORAGE_KEYS.PAYROLL));
    setSanctions(getData(STORAGE_KEYS.SANCTIONS));
    setConvocations(getData(STORAGE_KEYS.CONVOCATIONS));
    setShifts(getData(STORAGE_KEYS.SHIFTS) || []);
    
    // Set default grade in formState if none is selected
    if (loadedGrades.length > 0 && !formState.grade) {
      setFormState(prev => ({ ...prev, grade: loadedGrades[0].name }));
    }
  };

  useEffect(() => {
    loadAllData();
    
    // Poll localStorage every 2 seconds to keep presence status synchronized in real-time
    const interval = setInterval(() => {
      setShifts(getData(STORAGE_KEYS.SHIFTS) || []);
      setMembers(getData(STORAGE_KEYS.MEMBERS) || []);
    }, 2000);
    
    return () => clearInterval(interval);
  }, []);

  // Filter members
  const filteredMembers = members.filter(m => {
    // Exclude pending members from the main list unless explicitly filtering by 'En attente'
    if (m.statut === 'En attente' && selectedStatut !== 'En attente') return false;

    const fullName = `${m.prenom} ${m.nom}`.toLowerCase();
    const searchMatch = fullName.includes(search.toLowerCase()) || 
                        (m.privilege && m.privilege.toLowerCase().includes(search.toLowerCase()));
    
    const gradeMatch = selectedGrade ? m.grade === selectedGrade : true;
    const statutMatch = selectedStatut ? m.statut === selectedStatut : true;
    
    // Service Filter
    const isCurrentlyOnDuty = shifts.some(s => s.memberId === m.id && !s.end);
    const serviceMatch = selectedServiceFilter === 'on' ? isCurrentlyOnDuty :
                         selectedServiceFilter === 'off' ? !isCurrentlyOnDuty : true;

    return searchMatch && gradeMatch && statutMatch && serviceMatch;
  });

  // Handle open add modal
  const handleOpenAdd = () => {
    setIsEditMode(false);
    setFormState({
      nom: '',
      prenom: '',
      grade: grades.length > 0 ? grades[0].name : '',
      fonction: 'Collaborateur',
      username: '',
      password: '',
      statut: 'Actif',
      privilege: 'Aucun',
      observations: ''
    });
    setShowFormModal(true);
  };

  // Handle open edit modal
  const handleOpenEdit = (member) => {
    setIsEditMode(true);
    setSelectedMember(member);
    setFormState({
      nom: member.nom,
      prenom: member.prenom,
      grade: member.grade,
      fonction: member.fonction,
      username: member.username || '',
      password: member.password || '',
      statut: member.statut,
      privilege: sanitizePrivilege(member.privilege),
      observations: member.observations || ''
    });
    setShowFormModal(true);
  };

  // Handle save member
  const handleSaveMember = (e) => {
    e.preventDefault();
    if (!formState.nom || !formState.prenom) {
      alert("Le nom et le prénom sont obligatoires.");
      return;
    }

    // Check if username is already taken by someone else
    if (formState.username && formState.username.trim()) {
      const targetUsername = formState.username.trim().toLowerCase();
      const duplicateUsername = members.find(m => 
        (!isEditMode || m.id !== selectedMember.id) && m.username?.toLowerCase() === targetUsername
      );
      if (duplicateUsername) {
        alert(`L'identifiant "${formState.username}" est déjà utilisé par un autre collaborateur.`);
        return;
      }
    }

    let updatedMembers = [...members];
    const cleanPrivilege = sanitizePrivilege(formState.privilege);
    
    if (isEditMode && selectedMember) {
      // Modify
      updatedMembers = updatedMembers.map(m => {
        if (m.id === selectedMember.id) {
          return {
            ...m,
            nom: formState.nom.toUpperCase(),
            prenom: formState.prenom,
            grade: formState.grade,
            fonction: formState.fonction,
            username: formState.username.trim() || m.username,
            password: formState.password.trim() || m.password,
            statut: formState.statut,
            privilege: cleanPrivilege,
            observations: formState.observations
          };
        }
        return m;
      });
      logAction(currentUserName, 'Modification', `Profil de ${formState.prenom} ${formState.nom.toUpperCase()} mis à jour.`);
    } else {
      // Create new
      const ids = members.map(m => {
        const num = parseInt(m.id.replace('MEM-', ''), 10);
        return isNaN(num) ? 0 : num;
      });
      const maxId = ids.length > 0 ? Math.max(...ids) : 0;
      const newId = `MEM-${String(maxId + 1).padStart(3, '0')}`;

      // Auto generate username if empty
      let finalUsername = formState.username.trim().toLowerCase();
      if (!finalUsername) {
        const cleanPrenom = formState.prenom.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
        const cleanNom = formState.nom.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
        const baseUsername = `${cleanPrenom}.${cleanNom}`;
        finalUsername = baseUsername;
        let counter = 1;
        while (members.some(m => m.username?.toLowerCase() === finalUsername)) {
          finalUsername = `${baseUsername}${counter}`;
          counter++;
        }
      }

      // Auto generate password if empty
      let finalPassword = formState.password.trim();
      if (!finalPassword) {
        const chars = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        for (let i = 0; i < 8; i++) {
          finalPassword += chars.charAt(Math.floor(Math.random() * chars.length));
        }
      }
      
      const newMember = {
        id: newId,
        nom: formState.nom.toUpperCase(),
        prenom: formState.prenom,
        grade: formState.grade,
        fonction: formState.fonction,
        username: finalUsername,
        password: finalPassword,
        dateEntree: new Date().toISOString().slice(0, 10),
        statut: formState.statut,
        privilege: cleanPrivilege,
        observations: formState.observations,
        tenue: {
          remise: false,
          dateRemise: '',
          recuperee: false,
          dateRecuperation: '',
          observations: ''
        }
      };
      updatedMembers.push(newMember);
      logAction(currentUserName, 'Création', `Collaborateur ${newMember.prenom} ${newMember.nom} ajouté.`);
    }

    saveData(STORAGE_KEYS.MEMBERS, updatedMembers);
    setMembers(updatedMembers);
    setShowFormModal(false);
  };

  // Handle delete member
  const handleDeleteMember = (member) => {
    if (confirm(`Êtes-vous sûr de vouloir supprimer définitivement ${member.prenom} ${member.nom} ?`)) {
      const updatedMembers = members.filter(m => m.id !== member.id);
      saveData(STORAGE_KEYS.MEMBERS, updatedMembers);
      setMembers(updatedMembers);
      logAction(currentUserName, 'Suppression', `Suppression de ${member.prenom} ${member.nom} (${member.id}).`);
    }
  };

  // Handle approve member
  const handleApproveMember = (member) => {
    const updatedMembers = members.map(m => {
      if (m.id === member.id) {
        return { ...m, statut: 'Actif' };
      }
      return m;
    });
    saveData(STORAGE_KEYS.MEMBERS, updatedMembers);
    setMembers(updatedMembers);
    logAction(currentUserName, 'Validation', `Validation de l'inscription pour ${member.prenom} ${member.nom} (${member.id}).`);
  };

  // Handle reject member
  const handleRejectMember = (member) => {
    if (confirm(`Êtes-vous sûr de vouloir refuser et supprimer définitivement la demande d'inscription pour ${member.prenom} ${member.nom} ?`)) {
      const updatedMembers = members.filter(m => m.id !== member.id);
      saveData(STORAGE_KEYS.MEMBERS, updatedMembers);
      setMembers(updatedMembers);
      logAction(currentUserName, 'Validation', `Refus et suppression de la demande pour ${member.prenom} ${member.nom}.`);
    }
  };

  // Open individual file modal
  const handleOpenFiche = (member) => {
    setSelectedMember(member);
    setActiveFicheTab('infos');
    setShowFicheModal(true);
  };

  // CSV Export
  const handleExportCSV = () => {
    const headers = ['id', 'nom', 'prenom', 'grade', 'fonction', 'dateEntree', 'statut', 'privilege', 'observations'];
    exportToCSV(headers, members, 'seimei_membres');
  };

  // CSV Import
  const handleImportCSV = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target.result;
      const imported = parseCSVMembers(text);
      if (imported.length === 0) {
        alert("Aucun membre valide n'a été détecté dans le fichier.");
        return;
      }
      
      const confirmImport = confirm(`Détecté ${imported.length} membres. Voulez-vous les ajouter à la base de données ?`);
      if (confirmImport) {
        let updatedMembers = [...members];
        imported.forEach((m) => {
          const ids = updatedMembers.map(item => {
            const num = parseInt(item.id.replace('MEM-', ''), 10);
            return isNaN(num) ? 0 : num;
          });
          const maxId = ids.length > 0 ? Math.max(...ids) : 0;
          const newId = `MEM-${String(maxId + 1).padStart(3, '0')}`;
          
          updatedMembers.push({
            ...m,
            id: newId,
            privilege: sanitizePrivilege(m.privilege)
          });
        });
        
        saveData(STORAGE_KEYS.MEMBERS, updatedMembers);
        setMembers(updatedMembers);
        logAction(currentUserName, 'Importation', `Importation en lot de ${imported.length} membres.`);
        alert("Importation réussie !");
      }
    };
    reader.readAsText(file);
  };


  // PDF Export of Member Profile File
  const handlePrintFiche = (member) => {
    const memberSanctions = sanctions.filter(s => s.memberId === member.id);
    const memberConvocations = convocations.filter(c => c.memberId === member.id);
    const memberPayroll = payroll.filter(p => p.memberId === member.id);

    const html = `
      <h2 class="title-doc">Dossier Individuel du Collaborateur</h2>
      
      <div class="info-grid">
        <div class="info-group">
          <div class="info-label">Identifiant</div>
          <div class="info-value">${member.id}</div>
        </div>
        <div class="info-group">
          <div class="info-label">Statut</div>
          <div class="info-value"><span class="badge badge-${member.statut.toLowerCase().replace(/\s+/g, '-')}">${member.statut}</span></div>
        </div>
        <div class="info-group">
          <div class="info-label">Nom Complet</div>
          <div class="info-value">${member.prenom} ${member.nom}</div>
        </div>
        <div class="info-group">
          <div class="info-label">Grade / Privilège</div>
          <div class="info-value">${member.grade} - ${member.privilege || 'Aucun'}</div>
        </div>
        <div class="info-group" style="grid-column: span 2;">
          <div class="info-label">Accès Badgeuse</div>
          <div class="info-value">Identifiant : <code>${member.username || 'Non défini'}</code> | Sceau Secret : <code>${member.password || 'Non défini'}</code></div>
        </div>
        <div class="info-group">
          <div class="info-label">Privilège</div>
          <div class="info-value"><strong>${member.privilege || 'Aucun'}</strong></div>
        </div>
        <div class="info-group" style="grid-column: span 2;">
          <div class="info-label">Observations</div>
          <div class="info-value">${member.observations || 'Aucune observation'}</div>
        </div>
      </div>

      ${userRole !== 'RH' ? `
      <h3>Historique des Paiements (Derniers règlements)</h3>
      ${memberPayroll.length > 0 ? `
        <table class="data-table">
          <thead>
            <tr>
              <th>ID Paie</th>
              <th>Heures</th>
              <th>Primes (Rios)</th>
              <th>Retenues (Rios)</th>
              <th class="text-right">Total Net (Rios)</th>
            </tr>
          </thead>
          <tbody>
            ${memberPayroll.map(p => `
              <tr>
                <td>${p.id}</td>
                <td>${p.heures || 0} h</td>
                <td>+${p.primes.toLocaleString('fr-FR')}</td>
                <td>-${p.retenues.toLocaleString('fr-FR')}</td>
                <td class="text-right"><strong>${p.total.toLocaleString('fr-FR')}</strong></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      ` : '<p style="color: #64748b; font-style: italic;">Aucun paiement enregistré.</p>'}
      ` : ''}

      <h3>Historique des Avertissements</h3>
      ${memberSanctions.length > 0 ? `
        <table class="data-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Niveau d'Avertissement</th>
              <th>Motif</th>
              <th>Responsable</th>
            </tr>
          </thead>
          <tbody>
            ${memberSanctions.map(s => `
              <tr>
                <td>${s.date}</td>
                <td><strong>${s.type}</strong></td>
                <td>${s.motif}</td>
                <td>${s.responsable}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      ` : '<p style="color: #64748b; font-style: italic;">Aucun avertissement émis.</p>'}

      <h3>Convocations</h3>
      ${memberConvocations.length > 0 ? `
        <table class="data-table">
          <thead>
            <tr>
              <th>Date RDV</th>
              <th>Motif</th>
              <th>Responsable</th>
              <th>Statut</th>
            </tr>
          </thead>
          <tbody>
            ${memberConvocations.map(c => `
              <tr>
                <td>${new Date(c.dateConvocation).toLocaleDateString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</td>
                <td>${c.motif}</td>
                <td>${c.responsable}</td>
                <td>${c.statut}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      ` : '<p style="color: #64748b; font-style: italic;">Aucune convocation émise.</p>'}
    `;

    printDocument(`fiche_${member.nom}_${member.prenom}`, html);
  };

  const isReadOnly = userRole !== 'Admin';
  const canManagePresence = userRole === 'Admin' || userRole === 'RH';

  const handleForceClockIn = (member) => {
    if (member.statut !== 'Actif' && !member.statut.startsWith('Absence') && member.statut !== 'Suspendu') {
      alert("Le statut du membre doit être Actif, Absent ou Suspendu pour prendre service.");
      return;
    }

    const activeShift = shifts.find(s => s.memberId === member.id && !s.end);
    if (activeShift) {
      alert("Ce membre est déjà en service.");
      return;
    }

    const newShift = {
      id: `SHF-${Date.now()}`,
      memberId: member.id,
      memberName: `${member.prenom} ${member.nom}`,
      grade: member.grade,
      start: new Date().toISOString(),
      end: null,
      duration: 0,
      week: getWeekString(new Date())
    };

    const updatedShifts = [newShift, ...shifts];
    saveData(STORAGE_KEYS.SHIFTS, updatedShifts);
    setShifts(updatedShifts);
    
    logAction(currentUserName, 'Badgage (Forcé)', `Prise de service forcée pour ${member.prenom} ${member.nom.toUpperCase()}.`);
    alert(`Service débuté manuellement pour ${member.prenom} ${member.nom}.`);
  };

  const handleForceClockOut = (member) => {
    const activeShift = shifts.find(s => s.memberId === member.id && !s.end);
    if (!activeShift) {
      alert("Ce membre n'est pas en service.");
      return;
    }

    const endTime = new Date();
    const startTime = new Date(activeShift.start);
    const diffMs = endTime.getTime() - startTime.getTime();
    const duration = Math.max(0.01, diffMs / 3600000);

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
    
    logAction(currentUserName, 'Badgage (Forcé)', `Fin de service forcée pour ${member.prenom} ${member.nom.toUpperCase()}. Durée : ${duration.toFixed(2)}h.`);
    alert(`Service terminé manuellement pour ${member.prenom} ${member.nom} (${duration.toFixed(2)}h effectuées).`);
  };

  return (
    <div>
      {/* Pending Approvals Section */}
      {userRole === 'Admin' && members.some(m => m.statut === 'En attente') && (
        <div className="table-card" style={{ marginBottom: '20px', borderLeft: '4px solid var(--warning)' }}>
          <h3 style={{ fontSize: '14px', textTransform: 'uppercase', color: 'var(--warning)', marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700 }}>
            <AlertTriangle size={16} />
            Demandes d'inscription en attente de validation ({members.filter(m => m.statut === 'En attente').length})
          </h3>
          <div className="responsive-table-container">
            <table className="table-data" style={{ margin: 0 }}>
              <thead>
                <tr>
                  <th>Nom & Prénom</th>
                  <th>Grade demandé</th>
                  <th>Identifiant</th>
                  <th>Sceau Secret (MDP)</th>
                  <th>Actions de validation</th>
                </tr>
              </thead>
              <tbody>
                {members.filter(m => m.statut === 'En attente').map(m => (
                  <tr key={m.id}>
                    <td><strong>{m.prenom} {m.nom}</strong></td>
                    <td>{m.grade}</td>
                    <td><code>{m.username}</code></td>
                    <td><code>{m.password}</code></td>
                    <td>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button 
                          type="button"
                          className="btn-primary" 
                          onClick={() => handleApproveMember(m)}
                          style={{ padding: '4px 10px', fontSize: '12px' }}
                        >
                          Valider
                        </button>
                        <button 
                          type="button"
                          className="btn-danger" 
                          onClick={() => handleRejectMember(m)}
                          style={{ padding: '4px 10px', fontSize: '12px', background: 'var(--danger)', border: 'none', color: '#fff', cursor: 'pointer', borderRadius: 'var(--radius-sm)' }}
                        >
                          Refuser
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Top Toolbar */}
      <div className="table-card">
        <div className="table-header-toolbar">
          <div className="search-input-wrapper">
            <Search size={16} className="search-icon-inside" />
            <input 
              type="text" 
              placeholder="Rechercher (Nom, privilège...)" 
              className="search-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="filters-wrapper">
            <select 
              className="filter-select" 
              value={selectedGrade}
              onChange={(e) => setSelectedGrade(e.target.value)}
            >
              <option value="">Tous les grades</option>
              {grades.map(g => <option key={g.id} value={g.name}>{g.name}</option>)}
            </select>

            <select 
              className="filter-select" 
              value={selectedStatut}
              onChange={(e) => setSelectedStatut(e.target.value)}
            >
              <option value="">Tous les statuts</option>
              {STATUTS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>

            <select 
              className="filter-select" 
              value={selectedServiceFilter}
              onChange={(e) => setSelectedServiceFilter(e.target.value)}
            >
              <option value="">Tous les états de service</option>
              <option value="on">En service 🟢</option>
              <option value="off">Hors service 🔴</option>
            </select>

            {!isReadOnly && (
              <>

                <label className="btn-secondary" style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}>
                  <Upload size={16} /> Import CSV
                  <input type="file" accept=".csv" onChange={handleImportCSV} style={{ display: 'none' }} />
                </label>
                
                <button className="btn-primary" onClick={handleOpenAdd}>
                  <Plus size={16} /> Ajouter un Membre
                </button>
              </>
            )}

            <button className="btn-secondary" onClick={handleExportCSV}>
              <Download size={16} /> Export CSV
            </button>
          </div>
        </div>

        {/* Member Table */}
        <div className="responsive-table-container">
          <table className="table-data">
            <thead>
              <tr>
                <th>Nom & Prénom</th>
                <th>Grade</th>
                <th>Privilège</th>
                <th>Statut</th>
                <th>Présence</th>
                <th className="no-print">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredMembers.length > 0 ? (
                filteredMembers.map(m => {
                  const isCurrentlyOnDuty = shifts.some(s => s.memberId === m.id && !s.end);
                  return (
                    <tr key={m.id}>
                      <td>
                        <span>{m.prenom} {m.nom}</span>
                      </td>
                      <td>{m.grade}</td>
                      <td>
                        <span className="status-badge" style={{ background: m.privilege === 'Gérant' ? 'var(--info-bg)' : m.privilege === 'Cogérant' ? 'var(--warning-bg)' : 'var(--bg-tertiary)', color: m.privilege === 'Gérant' ? 'var(--info)' : m.privilege === 'Cogérant' ? 'var(--warning)' : 'var(--text-secondary)' }}>
                          {m.privilege || 'Aucun'}
                        </span>
                      </td>
                      <td>
                        <span className={`status-badge ${
                          m.statut === 'Actif' ? 'actif' :
                          m.statut === 'Suspendu' ? 'suspendu' :
                          m.statut === 'Exclu' ? 'exclu' :
                          m.statut === 'Démissionnaire' ? 'démissionnaire' :
                          'suspendu' /* Absences maps to yellow-ish warnings */
                        }`} style={m.statut.startsWith('Absence') ? { backgroundColor: 'var(--warning-bg)', color: 'var(--warning)' } : null}>
                          {m.statut}
                        </span>
                      </td>
                      <td>
                        {isCurrentlyOnDuty ? (
                          <button 
                            type="button"
                            onClick={() => canManagePresence ? handleForceClockOut(m) : null}
                            style={{
                              background: 'var(--success-bg)',
                              color: 'var(--success)',
                              border: '1px solid rgba(34, 197, 94, 0.2)',
                              padding: '5px 10px',
                              borderRadius: 'var(--radius-sm)',
                              fontSize: '11px',
                              fontWeight: 600,
                              cursor: canManagePresence ? 'pointer' : 'default',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              boxShadow: '0 0 8px rgba(34, 197, 94, 0.1)'
                            }}
                            title={canManagePresence ? "Clic pour mettre FIN de service (Forcer)" : "En service"}
                          >
                            <span style={{ 
                              width: '6px', 
                              height: '6px', 
                              borderRadius: '50%', 
                              background: 'var(--success)', 
                              display: 'inline-block', 
                              boxShadow: '0 0 6px var(--success)',
                              animation: 'pulse 1.5s infinite' 
                            }}></span>
                            En Service 🟢
                          </button>
                        ) : (
                          <button 
                            type="button"
                            onClick={() => (canManagePresence && m.statut === 'Actif') ? handleForceClockIn(m) : null}
                            style={{
                              background: 'var(--bg-tertiary)',
                              color: 'var(--text-secondary)',
                              border: '1px solid var(--border-color)',
                              padding: '5px 10px',
                              borderRadius: 'var(--radius-sm)',
                              fontSize: '11px',
                              fontWeight: 600,
                              cursor: (canManagePresence && m.statut === 'Actif') ? 'pointer' : 'default',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px',
                              opacity: m.statut === 'Actif' ? 1 : 0.5
                            }}
                            disabled={!canManagePresence || m.statut !== 'Actif'}
                            title={canManagePresence && m.statut === 'Actif' ? "Clic pour PRENDRE service (Forcer)" : "Hors service"}
                          >
                            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#64748b', display: 'inline-block' }}></span>
                            Hors Service 🔴
                          </button>
                        )}
                      </td>
                      <td className="no-print">
                        <div className="actions-cell">
                          <button 
                            className="action-btn" 
                            title="Fiche individuelle"
                            onClick={() => handleOpenFiche(m)}
                          >
                            <Eye size={14} />
                          </button>
                          {!isReadOnly && (
                            <>
                              <button 
                                className="action-btn edit" 
                                title="Modifier"
                                onClick={() => handleOpenEdit(m)}
                              >
                                <Edit2 size={14} />
                              </button>
                              <button 
                                className="action-btn delete" 
                                title="Supprimer"
                                onClick={() => handleDeleteMember(m)}
                              >
                                <Trash2 size={14} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                    Aucun membre trouvé correspondant aux critères.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD/EDIT MODAL */}
      {showFormModal && (
        <div className="modal-overlay">
          <form className="modal-content" onSubmit={handleSaveMember}>
            <div className="modal-header">
              <h3 className="modal-title">
                {isEditMode ? `Modifier le Collaborateur : ${formState.prenom} ${formState.nom}` : "Ajouter un nouveau Collaborateur"}
              </h3>
              <button type="button" className="modal-close-btn" onClick={() => setShowFormModal(false)}>
                <X size={18} />
              </button>
            </div>
            
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Nom *</label>
                  <input 
                    type="text" 
                    required 
                    placeholder="GODA"
                    className="form-control"
                    value={formState.nom}
                    onChange={(e) => setFormState({...formState, nom: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Prénom *</label>
                  <input 
                    type="text" 
                    required 
                    placeholder="Takeo"
                    className="form-control"
                    value={formState.prenom}
                    onChange={(e) => setFormState({...formState, prenom: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Grade (Modifiable)</label>
                  <select 
                    className="form-control"
                    value={formState.grade}
                    onChange={(e) => setFormState({...formState, grade: e.target.value})}
                    required
                  >
                    {grades.map(g => <option key={g.id} value={g.name}>{g.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Statut (Modifiable)</label>
                  <select 
                    className="form-control"
                    value={formState.statut}
                    onChange={(e) => setFormState({...formState, statut: e.target.value})}
                  >
                    {STATUTS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Identifiant Badgeuse</label>
                  <input 
                    type="text" 
                    className="form-control"
                    placeholder="Généré automatiquement si vide"
                    value={formState.username}
                    onChange={(e) => setFormState({...formState, username: e.target.value})}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Sceau Secret (Mot de passe)</label>
                  <input 
                    type="text" 
                    className="form-control"
                    placeholder="Généré automatiquement si vide"
                    value={formState.password}
                    onChange={(e) => setFormState({...formState, password: e.target.value})}
                  />
                </div>
                <div className="form-group full-width">
                  <label className="form-label">Privilège (Indépendant du Grade)</label>
                  <select 
                    className="form-control"
                    value={formState.privilege}
                    onChange={(e) => setFormState({...formState, privilege: e.target.value})}
                  >
                    {PRIVILEGES.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="form-group full-width">
                  <label className="form-label">Observations</label>
                  <textarea 
                    rows="2"
                    className="form-control"
                    placeholder="Observations particulières..."
                    value={formState.observations}
                    onChange={(e) => setFormState({...formState, observations: e.target.value})}
                  />
                </div>


              </div>
            </div>

            <div className="modal-footer">
              <button type="button" className="btn-secondary" onClick={() => setShowFormModal(false)}>Annuler</button>
              <button type="submit" className="btn-primary">Enregistrer</button>
            </div>
          </form>
        </div>
      )}

      {/* INDIVIDUAL FICHE DETAILED MODAL */}
      {showFicheModal && selectedMember && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '800px' }}>
            <div className="modal-header">
              <h3 className="modal-title">Fiche Collaborateur : {selectedMember.prenom} {selectedMember.nom}</h3>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button className="btn-secondary" style={{ padding: '6px 12px', fontSize: '12px' }} onClick={() => handlePrintFiche(selectedMember)}>
                  <Download size={14} /> Télécharger Dossier (PDF)
                </button>
                <button type="button" className="modal-close-btn" onClick={() => setShowFicheModal(false)}>
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="modal-body" style={{ padding: '24px 32px' }}>
              <div className="profile-hero">
                <div className="profile-avatar-large">
                  {selectedMember.prenom[0]}{selectedMember.nom[0]}
                </div>
                <div className="profile-title-info">
                  <h2>{selectedMember.prenom} {selectedMember.nom}</h2>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '4px' }}>
                    <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-secondary)' }}>ID : {selectedMember.id}</span>
                    <span style={{ color: 'var(--text-muted)' }}>•</span>
                    <span style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>{selectedMember.grade}</span>
                    <span className="status-badge" style={{ background: 'var(--accent-light)', color: 'var(--accent-color)', fontSize: '11px', fontWeight: 700 }}>{selectedMember.privilege || 'Aucun'}</span>
                    <span className={`status-badge ${
                      selectedMember.statut === 'Actif' ? 'actif' :
                      selectedMember.statut === 'Suspendu' ? 'suspendu' :
                      selectedMember.statut === 'Exclu' ? 'exclu' : 'démissionnaire'
                    }`} style={selectedMember.statut.startsWith('Absence') ? { backgroundColor: 'var(--warning-bg)', color: 'var(--warning)' } : null}>
                      {selectedMember.statut}
                    </span>
                  </div>
                </div>
              </div>

              {/* Tabs */}
              <div className="profile-tab-headers">
                <button className={`profile-tab-btn ${activeFicheTab === 'infos' ? 'active' : ''}`} onClick={() => setActiveFicheTab('infos')}>
                  <User size={14} style={{ marginRight: '6px', display: 'inline' }} /> Informations
                </button>
                {userRole !== 'RH' && (
                  <button className={`profile-tab-btn ${activeFicheTab === 'paies' ? 'active' : ''}`} onClick={() => setActiveFicheTab('paies')}>
                    <FileText size={14} style={{ marginRight: '6px', display: 'inline' }} /> Paiements
                  </button>
                )}
                <button className={`profile-tab-btn ${activeFicheTab === 'sanctions' ? 'active' : ''}`} onClick={() => setActiveFicheTab('sanctions')}>
                  <AlertTriangle size={14} style={{ marginRight: '6px', display: 'inline' }} /> Avertissements
                </button>
                <button className={`profile-tab-btn ${activeFicheTab === 'convocations' ? 'active' : ''}`} onClick={() => setActiveFicheTab('convocations')}>
                  <Calendar size={14} style={{ marginRight: '6px', display: 'inline' }} /> Convocations
                </button>
              </div>

              {/* Tab Contents */}
              {activeFicheTab === 'infos' && (
                <div className="profile-detail-grid">
                  <div className="profile-item">
                    <div className="form-label">Nom de famille</div>
                    <div style={{ fontWeight: 600 }}>{selectedMember.nom}</div>
                  </div>
                  <div className="profile-item">
                    <div className="form-label">Prénom</div>
                    <div style={{ fontWeight: 600 }}>{selectedMember.prenom}</div>
                  </div>
                  <div className="profile-item">
                    <div className="form-label">Grade Actuel</div>
                    <div style={{ fontWeight: 600 }}>{selectedMember.grade}</div>
                  </div>

                  <div className="profile-item">
                    <div className="form-label">Privilège</div>
                    <div style={{ fontWeight: 600 }}>{selectedMember.privilege || 'Aucun'}</div>
                  </div>
                  <div className="profile-item" style={{ gridColumn: 'span 2' }}>
                    <div className="form-label" style={{ color: 'var(--accent-color)', fontWeight: 'bold' }}>Accès Badgeuse (Généré)</div>
                    <div style={{ fontWeight: 600, display: 'flex', gap: '20px', background: 'var(--bg-secondary)', padding: '10px 14px', borderRadius: 'var(--radius-sm)', border: '1px dashed var(--border-color)', marginTop: '4px' }}>
                      <span>Identifiant : <code style={{ color: 'var(--text-primary)', background: 'var(--bg-tertiary)', padding: '2px 6px', borderRadius: '3px', fontFamily: 'monospace' }}>{selectedMember.username}</code></span>
                      <span>Sceau Secret : <code style={{ color: 'var(--text-primary)', background: 'var(--bg-tertiary)', padding: '2px 6px', borderRadius: '3px', fontFamily: 'monospace' }}>{selectedMember.password}</code></span>
                    </div>
                  </div>
                  <div className="profile-item" style={{ gridColumn: 'span 2' }}>
                    <div className="form-label">Notes Internes & Observations</div>
                    <div style={{ background: 'var(--bg-secondary)', padding: '12px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)', marginTop: '6px', fontSize: '13px' }}>
                      {selectedMember.observations || 'Aucune observation enregistrée.'}
                    </div>
                  </div>
                </div>
              )}



              {activeFicheTab === 'paies' && userRole !== 'RH' && (
                <div className="responsive-table-container">
                  <table className="table-data">
                    <thead>
                      <tr>
                        <th>Identifiant Paie</th>
                        <th>Heures</th>
                        <th>Primes</th>
                        <th>Retenues</th>
                        <th>Total Net</th>
                      </tr>
                    </thead>
                    <tbody>
                      {payroll.filter(p => p.memberId === selectedMember.id).length > 0 ? (
                        payroll.filter(p => p.memberId === selectedMember.id).map(p => (
                          <tr key={p.id}>
                            <td><strong>{p.id}</strong></td>
                            <td>{p.heures || 0} h</td>
                            <td style={{ color: 'var(--success)' }}>+{p.primes.toLocaleString('fr-FR')} Rios</td>
                            <td style={{ color: 'var(--danger)' }}>-{p.retenues.toLocaleString('fr-FR')} Rios</td>
                            <td><strong>{p.total.toLocaleString('fr-FR')} Rios</strong></td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="4" style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)' }}>
                            Aucun paiement enregistré pour ce collaborateur.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {activeFicheTab === 'sanctions' && (
                <div className="responsive-table-container">
                  <table className="table-data">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Avertissement</th>
                        <th>Motif</th>
                        <th>Responsable</th>
                        <th>Commentaire</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sanctions.filter(s => s.memberId === selectedMember.id).length > 0 ? (
                        sanctions.filter(s => s.memberId === selectedMember.id).map(s => (
                          <tr key={s.id}>
                            <td>{s.date}</td>
                            <td><strong style={{ color: s.type.startsWith('3') ? 'var(--danger)' : 'var(--text-primary)' }}>{s.type}</strong></td>
                            <td>{s.motif}</td>
                            <td>{s.responsable}</td>
                            <td style={{ fontSize: '12px' }}>{s.commentaire}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="5" style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)' }}>
                            Aucun avertissement enregistré.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {activeFicheTab === 'convocations' && (
                <div className="responsive-table-container">
                  <table className="table-data">
                    <thead>
                      <tr>
                        <th>Date de RDV</th>
                        <th>Motif</th>
                        <th>Responsable</th>
                        <th>Statut</th>
                      </tr>
                    </thead>
                    <tbody>
                      {convocations.filter(c => c.memberId === selectedMember.id).length > 0 ? (
                        convocations.filter(c => c.memberId === selectedMember.id).map(c => (
                          <tr key={c.id}>
                            <td>{new Date(c.dateConvocation).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</td>
                            <td>{c.motif}</td>
                            <td>{c.responsable}</td>
                            <td>
                              <span className={`status-badge ${c.statut === 'Clos' ? 'démissionnaire' : c.statut === 'En attente' ? 'suspendu' : 'actif'}`}>
                                {c.statut}
                              </span>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="4" style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)' }}>
                            Aucune convocation émise.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button type="button" className="btn-primary" onClick={() => setShowFicheModal(false)}>Fermer la fiche</button>
            </div>
          </div>
        </div>
      )}


    </div>
  );
}
