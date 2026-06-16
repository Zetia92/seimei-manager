import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Trash2, 
  Download, 
  X,
  FileText,
  DollarSign,
  Award,
  Users,
  TrendingUp
} from 'lucide-react';
import { STORAGE_KEYS, getData, saveData, logAction, getWeekString } from '../utils/storage';
import { exportToCSV, printDocument } from '../utils/export';

export default function Payroll({ userRole, currentUserName }) {
  const [payroll, setPayroll] = useState([]);
  const [members, setMembers] = useState([]);
  const [grades, setGrades] = useState([]);
  
  // States
  const [search, setSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [treasury, setTreasury] = useState(15000000); // Treasury balance
  
  const [weekFilter, setWeekFilter] = useState(getWeekString(new Date()));
  const [showRatesModal, setShowRatesModal] = useState(false);
  const [temporaryRates, setTemporaryRates] = useState({});

  // Form State
  const [formState, setFormState] = useState({
    id: '',
    memberId: '',
    hasPrime: false,
    primes: 0,
    hasRetenue: false,
    retenues: 0,
    heures: 0,
    total: 0,
    semaine: '2026-W23'
  });

  const loadData = () => {
    setPayroll(getData(STORAGE_KEYS.PAYROLL));
    setMembers(getData(STORAGE_KEYS.MEMBERS));
    setGrades(getData(STORAGE_KEYS.GRADES));

    // Load treasury balance
    const storedTreasury = localStorage.getItem(STORAGE_KEYS.TREASURY);
    if (storedTreasury !== null) {
      setTreasury(JSON.parse(storedTreasury));
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filter payroll records listed
  const filteredPayroll = payroll.filter(p => {
    const nameMatch = p.memberName.toLowerCase().includes(search.toLowerCase());
    const weekMatch = weekFilter ? p.semaine === weekFilter : true;
    return nameMatch && weekMatch;
  });

  // Compute stats
  const totalAmountPaid = filteredPayroll.reduce((sum, item) => sum + item.total, 0);
  const totalPrimes = filteredPayroll.reduce((sum, item) => sum + item.primes, 0);
  const totalRetenues = filteredPayroll.reduce((sum, item) => sum + item.retenues, 0);
  const processedCount = new Set(filteredPayroll.map(p => p.memberId)).size;

  const getGradeHourlyRate = (gradeName) => {
    if (!gradeName) return 2000;
    const gradeObj = grades.find(g => g.name.toLowerCase().trim() === gradeName.toLowerCase().trim());
    return gradeObj && gradeObj.hourlyRate !== undefined ? gradeObj.hourlyRate : 2000;
  };

  // Helper to find base salary of a member based on their grade
  const getMemberBaseSalary = (memberId) => {
    const member = members.find(m => m.id === memberId);
    if (!member) return 0;
    const gradeObj = grades.find(g => g.name === member.grade);
    return gradeObj ? gradeObj.baseSalary : 0;
  };

  // Helper to get local badged hours
  const getLocalBadgedHours = (memberId, week) => {
    const shifts = getData(STORAGE_KEYS.SHIFTS) || [];
    return shifts
      .filter(s => s.memberId === memberId && s.week === week && s.end)
      .reduce((sum, s) => sum + (s.duration || 0), 0);
  };

  // Change member in form
  const handleMemberChange = (id) => {
    const base = getMemberBaseSalary(id);
    const member = members.find(m => m.id === id);
    const gradeName = member ? member.grade : '';
    const rate = getGradeHourlyRate(gradeName);
    
    const localHours = getLocalBadgedHours(id, formState.semaine || weekFilter);
    const autoHours = localHours > 0 ? localHours : 0;
    
    setFormState(prev => {
      const hoursBonus = Number((autoHours * rate).toFixed(2));
      return {
        ...prev,
        memberId: id,
        heures: autoHours,
        total: base + (prev.hasPrime ? Number(prev.primes) : 0) - (prev.hasRetenue ? Number(prev.retenues) : 0) + hoursBonus
      };
    });
  };

  // Handle open add modal
  const handleOpenAdd = () => {
    const activeMembers = members.filter(m => m.statut === 'Actif' || m.statut === 'Absence justifiée' || m.statut === 'Absence injustifiée' || m.statut === 'Suspendu');
    if (activeMembers.length === 0) {
      alert("Aucun collaborateur disponible pour générer un paiement.");
      return;
    }
    
    const firstMember = activeMembers[0];
    const base = getMemberBaseSalary(firstMember.id);
    const rate = getGradeHourlyRate(firstMember.grade);
    const targetWeek = weekFilter || getWeekString(new Date());
    
    const localHours = getLocalBadgedHours(firstMember.id, targetWeek);
    const autoHours = localHours > 0 ? localHours : 0;
    const hoursBonus = Number((autoHours * rate).toFixed(2));
    
    setFormState({
      id: '',
      memberId: firstMember.id,
      hasPrime: false,
      primes: 0,
      hasRetenue: false,
      retenues: 0,
      heures: autoHours,
      total: base + hoursBonus,
      semaine: targetWeek
    });
    
    setShowAddModal(true);
  };

  // Handle open edit modal
  const handleOpenEdit = (pay) => {
    setFormState({
      id: pay.id,
      memberId: pay.memberId,
      hasPrime: pay.primes > 0,
      primes: pay.primes,
      hasRetenue: pay.retenues > 0,
      retenues: pay.retenues,
      heures: pay.heures,
      total: pay.total,
      semaine: pay.semaine || '2026-W23'
    });
    setShowAddModal(true);
  };

  // Save payroll entry
  const handleSavePayroll = (e) => {
    e.preventDefault();
    const member = members.find(m => m.id === formState.memberId);
    if (!member) return;

    const paymentAmount = Number(formState.total);
    const isEdit = !!formState.id;

    if (isEdit) {
      const oldPay = payroll.find(p => p.id === formState.id);
      if (!oldPay) return;

      const difference = paymentAmount - oldPay.total;
      if (difference > treasury) {
        if (!confirm(`Attention : Le montant de la modification (${difference.toLocaleString()} Rios) dépasse le solde de la trésorerie (${treasury.toLocaleString()} Rios). Voulez-vous quand même enregistrer cette modification ?`)) {
          return;
        }
      }

      const updatedPayroll = payroll.map(p => {
        if (p.id === formState.id) {
          return {
            ...p,
            memberId: member.id,
            memberName: `${member.nom} ${member.prenom}`,
            heures: Number(formState.heures || 0),
            primes: formState.hasPrime ? Number(formState.primes) : 0,
            retenues: formState.hasRetenue ? Number(formState.retenues) : 0,
            total: paymentAmount,
            semaine: formState.semaine
          };
        }
        return p;
      });

      saveData(STORAGE_KEYS.PAYROLL, updatedPayroll);
      setPayroll(updatedPayroll);

      setShowAddModal(false);
      logAction(currentUserName, 'Comptabilité', `Modification du paiement ${formState.id} pour ${member.prenom} ${member.nom.toUpperCase()}.`);
    } else {
      if (paymentAmount > treasury) {
        if (!confirm(`Attention : Le montant du paiement (${paymentAmount.toLocaleString()} Rios) dépasse le solde de la trésorerie (${treasury.toLocaleString()} Rios). Voulez-vous quand même enregistrer ce paiement ?`)) {
          return;
        }
      }

      const payIds = payroll.map(p => {
        const num = parseInt(p.id.replace('PAY-', ''), 10);
        return isNaN(num) ? 0 : num;
      });
      const maxPayId = payIds.length > 0 ? Math.max(...payIds) : 0;
      const payId = `PAY-${String(maxPayId + 1).padStart(3, '0')}`;

      const newPayroll = {
        id: payId,
        memberId: member.id,
        memberName: `${member.nom} ${member.prenom}`,
        heures: Number(formState.heures || 0),
        primes: formState.hasPrime ? Number(formState.primes) : 0,
        retenues: formState.hasRetenue ? Number(formState.retenues) : 0,
        total: paymentAmount,
        semaine: formState.semaine
      };

      const updatedPayroll = [newPayroll, ...payroll];
      saveData(STORAGE_KEYS.PAYROLL, updatedPayroll);
      setPayroll(updatedPayroll);

      setShowAddModal(false);
      logAction(currentUserName, 'Comptabilité', `Création d'un paiement de ${newPayroll.total.toLocaleString()} Rios pour ${newPayroll.memberName}.`);
    }
  };

  // Delete payroll
  const handleDeletePayroll = (pay) => {
    if (confirm(`Êtes-vous sûr de vouloir supprimer définitivement ce paiement pour ${pay.memberName} ?`)) {
      const updatedPayroll = payroll.filter(p => p.id !== pay.id);
      saveData(STORAGE_KEYS.PAYROLL, updatedPayroll);
      setPayroll(updatedPayroll);

      logAction(currentUserName, 'Comptabilité', `Suppression du paiement pour ${pay.memberName}.`);
    }
  };

  // Adjust treasury balance manually
  const handleEditTreasury = () => {
    const newAmountStr = prompt("Saisir le nouveau solde de la trésorerie de la SEIMEI (en Rios) :", treasury);
    if (newAmountStr === null) return;
    const newAmount = Number(newAmountStr);
    if (isNaN(newAmount) || newAmount < 0) {
      alert("Montant invalide.");
      return;
    }
    saveData(STORAGE_KEYS.TREASURY, newAmount);
    setTreasury(newAmount);
    logAction(currentUserName, 'Comptabilité', `Ajustement manuel de la trésorerie de la SEIMEI à ${newAmount.toLocaleString()} Rios.`);
  };

  const handleOpenRatesModal = () => {
    const initialTempRates = {};
    grades.forEach(g => {
      initialTempRates[g.id] = g.hourlyRate !== undefined ? g.hourlyRate : 2000;
    });
    setTemporaryRates(initialTempRates);
    setShowRatesModal(true);
  };

  const handleSaveRates = (e) => {
    e.preventDefault();
    const updatedGrades = grades.map(g => {
      const newRate = temporaryRates[g.id];
      return {
        ...g,
        hourlyRate: newRate !== undefined ? Number(newRate) : (g.hourlyRate || 2000)
      };
    });
    saveData(STORAGE_KEYS.GRADES, updatedGrades);
    setGrades(updatedGrades);
    setShowRatesModal(false);
    logAction(currentUserName, 'Grades', 'Modification collective des taux horaires des grades.');
  };

  const handleAutoGeneratePayroll = () => {
    if (!weekFilter) {
      alert("Veuillez sélectionner une semaine spécifique dans le filtre pour générer les paies.");
      return;
    }

    if (!confirm(`Voulez-vous générer/mettre à jour automatiquement les bulletins de paie pour la semaine ${weekFilter} basés sur les badges locaux ?`)) {
      return;
    }

    const activeMembers = members.filter(
      m => m.statut === 'Actif' || m.statut === 'Absence justifiée' || m.statut === 'Absence injustifiée' || m.statut === 'Suspendu'
    );

    let createdCount = 0;
    let updatedCount = 0;
    const updatedPayroll = [...payroll];

    activeMembers.forEach(member => {
      const hours = getLocalBadgedHours(member.id, weekFilter);
      const rate = getGradeHourlyRate(member.grade);
      const hoursBonus = Number((hours * rate).toFixed(2));
      const base = getMemberBaseSalary(member.id);

      const existingIndex = updatedPayroll.findIndex(p => p.memberId === member.id && p.semaine === weekFilter);

      if (existingIndex >= 0) {
        const existingPay = updatedPayroll[existingIndex];
        const newTotal = base + existingPay.primes - existingPay.retenues + hoursBonus;
        updatedPayroll[existingIndex] = {
          ...existingPay,
          heures: hours,
          total: newTotal
        };
        updatedCount++;
      } else {
        const payIds = updatedPayroll.map(p => {
          const num = parseInt(p.id.replace('PAY-', ''), 10);
          return isNaN(num) ? 0 : num;
        });
        const maxPayId = payIds.length > 0 ? Math.max(...payIds) : 0;
        const payId = `PAY-${String(maxPayId + 1 + createdCount).padStart(3, '0')}`;

        const newPay = {
          id: payId,
          memberId: member.id,
          memberName: `${member.nom} ${member.prenom}`,
          heures: hours,
          primes: 0,
          retenues: 0,
          total: base + hoursBonus,
          semaine: weekFilter
        };
        updatedPayroll.unshift(newPay);
        createdCount++;
      }
    });

    saveData(STORAGE_KEYS.PAYROLL, updatedPayroll);
    setPayroll(updatedPayroll);

    logAction(currentUserName, 'Comptabilité', `Génération automatique de la paie pour la semaine ${weekFilter} (${createdCount} créés, ${updatedCount} mis à jour).`);
    alert(`Génération terminée pour la semaine ${weekFilter} !\n- ${createdCount} bulletin(s) de paie créé(s)\n- ${updatedCount} bulletin(s) de paie mis à jour.`);
  };

  const handleResetWeek = () => {
    if (!confirm("Attention : Cette action va archiver la semaine en cours. TOUS les pointages de service (shifts) terminés seront supprimés de la base locale pour démarrer une nouvelle semaine.\\n\\nLes pointages en cours (ninjas actuellement en service) ne seront PAS supprimés.\\n\\nConfirmer l'opération ?")) {
      return;
    }

    const shiftsData = getData(STORAGE_KEYS.SHIFTS) || [];
    const activeShifts = shiftsData.filter(s => !s.end);
    const removedCount = shiftsData.length - activeShifts.length;

    saveData(STORAGE_KEYS.SHIFTS, activeShifts);
    localStorage.removeItem('seimei_imported_hours');

    logAction(currentUserName, 'Comptabilité', `Remise à zéro hebdomadaire (Enregistrement semaine). ${removedCount} pointages terminés archivés/supprimés.`);
    alert(`Opération réussie ! ${removedCount} pointage(s) de service terminé(s) ont été remis à zéro. Les pointages en cours ont été préservés.`);
    loadData();
  };

  // Global Payroll CSV Export
  const handleExportCSV = () => {
    const headers = ['id', 'semaine', 'memberId', 'memberName', 'heures', 'primes', 'retenues', 'total'];
    exportToCSV(headers, filteredPayroll, `seimei_paies`);
  };

  // Individual printable PDF PaySlip (bulletin de paie)
  const handlePrintPayslip = (pay) => {
    const member = members.find(m => m.id === pay.memberId) || {};
    
    const html = `
      <h2 class="title-doc">Reçu de Paiement Individuel</h2>
      
      <div style="display: flex; justify-content: space-between; margin-bottom: 30px;">
        <div style="border: 1px solid #e2e8f0; border-radius: 8px; padding: 15px; width: 48%; background: #f8fafc;">
          <div class="info-label">Employeur</div>
          <div style="font-weight: 700; font-size: 15px; color: #0f172a;">SEIMEI Sécurité</div>
          <div style="font-size: 12px; color: #64748b; margin-top: 4px;">
            Ouagadougou, Burkina Faso<br>
            Période : Semaine ${pay.semaine || 'N/A'}
          </div>
        </div>
        
        <div style="border: 1px solid #e2e8f0; border-radius: 8px; padding: 15px; width: 48%; background: #f8fafc;">
          <div class="info-label">Bénéficiaire</div>
          <div style="font-weight: 700; font-size: 15px; color: #0f172a;">${pay.memberName}</div>
          <div style="font-size: 12px; color: #64748b; margin-top: 4px;">
            Identifiant : ${pay.memberId}<br>
            Privilège : ${member.privilege || 'Aucun'}
          </div>
        </div>
      </div>

      <table class="data-table">
        <thead>
          <tr>
            <th>Description</th>
            <th class="text-right">Part Crédit (Rios)</th>
            <th class="text-right">Part Débit (Rios)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Salaire de base (${member.grade || 'Collaborateur'})</td>
            <td class="text-right">+${getMemberBaseSalary(pay.memberId).toLocaleString('fr-FR')}</td>
            <td class="text-right">0</td>
          </tr>
          <tr>
            <td>Heures effectuées (${pay.heures || 0} h) & indemnité horaire associée (${getGradeHourlyRate(member.grade)} Rios / h)</td>
            <td class="text-right">+${Number(((pay.heures || 0) * getGradeHourlyRate(member.grade)).toFixed(0)).toLocaleString('fr-FR')}</td>
            <td class="text-right">0</td>
          </tr>
          <tr>
            <td>Primes exceptionnelles et de rendement</td>
            <td class="text-right">+${pay.primes.toLocaleString('fr-FR')}</td>
            <td class="text-right">0</td>
          </tr>
          <tr>
            <td>Retenues réglementaires (abattements, retards, etc.)</td>
            <td class="text-right">0</td>
            <td class="text-right" style="color: #b91c1c;">-${pay.retenues.toLocaleString('fr-FR')}</td>
          </tr>
          <tr class="total-row">
            <td>TOTAL FINAL NET DISTRIBUÉ</td>
            <td colspan="2" class="text-right" style="font-size: 18px; color: #0b132b;">
              <strong>${pay.total.toLocaleString('fr-FR')} Rios</strong>
            </td>
          </tr>
        </tbody>
      </table>

      <div style="font-size: 11px; color: #64748b; margin-top: 40px; border: 1px dashed #cbd5e1; padding: 10px; border-radius: 6px;">
        Ce document atteste du versement de la somme désignée ci-dessus. Conservez-le à toutes fins utiles.
      </div>

      <div class="signature-section" style="margin-top: 50px;">
        <div class="signature-block">
          <div style="font-size: 11px; font-weight: 700; text-transform: uppercase;">Le Responsable</div>
          <div class="signature-line">Signature & Cachet</div>
        </div>
        <div class="signature-block">
          <div style="font-size: 11px; font-weight: 700; text-transform: uppercase;">Le Récipiendaire</div>
          <div class="signature-line">Signature</div>
        </div>
      </div>
    `;

    printDocument(`paiement_${pay.memberName.replace(/\s+/g, '_')}_${pay.id}`, html);
  };

  const isReadOnly = userRole === 'Consultation';

  return (
    <div>
      {/* Mini Accounting Dashboard */}
      <div className="grid-stats">
        <div className="stat-card" style={{ borderLeft: '4px solid var(--info)' }}>
          <div className="stat-info">
            <span className="stat-label">Total Distribué</span>
            <span className="stat-value" style={{ color: 'var(--info)' }}>
              {totalAmountPaid.toLocaleString('fr-FR')} Rios
            </span>
          </div>
          <div className="stat-icon-wrapper" style={{ background: 'var(--info-bg)', color: 'var(--info)' }}>
            <DollarSign size={22} />
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <span className="stat-label">Membres Payés</span>
            <span className="stat-value">{processedCount}</span>
          </div>
          <div className="stat-icon-wrapper">
            <Users size={22} />
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <span className="stat-label">Total des Primes</span>
            <span className="stat-value" style={{ color: 'var(--success)' }}>
              +{totalPrimes.toLocaleString('fr-FR')} Rios
            </span>
          </div>
          <div className="stat-icon-wrapper" style={{ background: 'var(--success-bg)', color: 'var(--success)' }}>
            <Award size={22} />
          </div>
        </div>

        <div className="stat-card" style={{ borderLeft: '4px solid var(--warning)' }}>
          <div className="stat-info" style={{ flexGrow: 1 }}>
            <span className="stat-label">Trésorerie SEIMEI</span>
            <span className="stat-value" style={{ color: 'var(--warning)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              {treasury.toLocaleString('fr-FR')} Rios
              {!isReadOnly && (
                <button 
                  type="button" 
                  onClick={handleEditTreasury} 
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', display: 'inline-flex', padding: 0 }}
                  title="Modifier le solde de la trésorerie"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                </button>
              )}
            </span>
          </div>
          <div className="stat-icon-wrapper" style={{ background: 'var(--warning-bg)', color: 'var(--warning)' }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="20" height="16" rx="2" ry="2"/><line x1="12" y1="18" x2="12" y2="18"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div className="table-card">
        <div className="table-header-toolbar">
          <div className="search-input-wrapper">
            <Search size={16} className="search-icon-inside" />
            <input 
              type="text" 
              placeholder="Rechercher un paiement..." 
              className="search-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: '300px' }}
            />
          </div>

          <div className="filters-wrapper">
            <select 
              className="filter-select"
              value={weekFilter}
              onChange={(e) => setWeekFilter(e.target.value)}
              style={{ 
                padding: '8px 12px', 
                borderRadius: '6px', 
                border: '1px solid var(--border-color)', 
                background: 'var(--bg-secondary)', 
                color: 'var(--text-primary)', 
                fontSize: '13px' 
              }}
            >
              <option value="">Toutes les semaines</option>
              {Array.from(new Set(payroll.map(p => p.semaine).filter(Boolean)))
                .sort()
                .reverse()
                .map(w => (
                  <option key={w} value={w}>{w}</option>
                ))}
            </select>

            {!isReadOnly && (
              <>
                <button className="btn-secondary" onClick={handleOpenRatesModal} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  ⚙️ Taux Horaires
                </button>
                <button className="btn-secondary" onClick={handleAutoGeneratePayroll} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  ⚡ Générer Automatiquement
                </button>
                <button className="btn-secondary" onClick={handleResetWeek} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--danger)', borderColor: 'rgba(239, 68, 68, 0.2)' }}>
                  🔄 Enregistrement semaine
                </button>
                <button className="btn-primary" onClick={handleOpenAdd}>
                  <Plus size={16} /> Enregistrer un Paiement
                </button>
              </>
            )}
            <button className="btn-secondary" onClick={handleExportCSV}>
              <Download size={16} /> Exporter Excel (CSV)
            </button>
          </div>
        </div>

        {/* List Table */}
        <div className="responsive-table-container">
          <table className="table-data">
            <thead>
              <tr>
                <th>ID Paiement</th>
                <th>Semaine</th>
                <th>Membre du Personnel</th>
                <th>Heures</th>
                <th>Primes (+)</th>
                <th>Retenues (-)</th>
                <th>Total Final Net</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredPayroll.length > 0 ? (
                filteredPayroll.map(p => (
                  <tr key={p.id}>
                    <td><strong>{p.id}</strong></td>
                    <td>
                      <span className="status-badge actif" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-primary)', border: '1px solid var(--border-color)', fontWeight: 600 }}>
                        {p.semaine || 'N/A'}
                      </span>
                    </td>
                    <td><strong>{p.memberName}</strong></td>
                    <td><strong>{p.heures || 0} h</strong></td>
                    <td style={{ color: 'var(--success)' }}>+{p.primes.toLocaleString('fr-FR')} Rios</td>
                    <td style={{ color: 'var(--danger)' }}>-{p.retenues.toLocaleString('fr-FR')} Rios</td>
                    <td style={{ fontSize: '15px' }}><strong>{p.total.toLocaleString('fr-FR')} Rios</strong></td>
                    <td>
                      <div className="actions-cell">
                        <button 
                          className="action-btn edit" 
                          title="Imprimer le Reçu PDF"
                          onClick={() => handlePrintPayslip(p)}
                        >
                          <FileText size={14} />
                        </button>
                        {!isReadOnly && (
                          <>
                            <button 
                              className="action-btn edit" 
                              title="Modifier le paiement"
                              onClick={() => handleOpenEdit(p)}
                              style={{ display: 'inline-flex', padding: '4px' }}
                            >
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                            </button>
                            <button 
                              className="action-btn delete" 
                              title="Supprimer le paiement"
                              onClick={() => handleDeletePayroll(p)}
                            >
                              <Trash2 size={14} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                    Aucun historique de paiement disponible.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE/EDIT PAYROLL MODAL */}
      {showAddModal && (
        <div className="modal-overlay">
          <form className="modal-content" onSubmit={handleSavePayroll} style={{ maxWidth: '550px' }}>
            <div className="modal-header">
              <h3 className="modal-title">{formState.id ? "Modifier le Bulletin de Paiement" : "Créer un Bulletin de Paiement"}</h3>
              <button type="button" className="modal-close-btn" onClick={() => setShowAddModal(false)}>
                <X size={18} />
              </button>
            </div>
            
            <div className="modal-body">
              <div className="form-grid" style={{ gridTemplateColumns: '1fr' }}>
                <div className="form-group">
                  <label className="form-label">Sélectionner le Collaborateur</label>
                  <select 
                    className="form-control"
                    value={formState.memberId}
                    onChange={(e) => handleMemberChange(e.target.value)}
                    disabled={!!formState.id}
                    required
                  >
                    {members
                      .filter(m => m.statut === 'Actif' || m.statut === 'Absence justifiée' || m.statut === 'Absence injustifiée' || m.statut === 'Suspendu' || m.id === formState.memberId)
                      .map(m => (
                        <option key={m.id} value={m.id}>
                          {m.nom} {m.prenom} (Grade : {m.grade} | Privilège : {m.privilege})
                        </option>
                      ))}
                  </select>
                </div>

                {/* Saisie de la Semaine */}
                <div className="form-group">
                  <label className="form-label">Semaine de facturation</label>
                  <input 
                    type="text" 
                    className="form-control"
                    placeholder="ex: 2026-W23"
                    value={formState.semaine}
                    onChange={(e) => setFormState({...formState, semaine: e.target.value})}
                    required
                  />
                </div>

                {/* Saisie d'heures effectuées */}
                <div className="form-group">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <label className="form-label" style={{ marginBottom: 0 }}>Nombre d'heures effectuées</label>
                    {getLocalBadgedHours(formState.memberId, formState.semaine) > 0 && (
                      <span className="status-badge actif" style={{ fontSize: '10px', padding: '2px 6px', background: 'var(--info-bg)', color: 'var(--info)', border: '1px solid var(--border-color)', fontWeight: 600 }}>
                        🕒 Badges Locaux ({formState.semaine}) : {getLocalBadgedHours(formState.memberId, formState.semaine).toFixed(2)} h
                      </span>
                    )}
                  </div>
                  <input 
                    type="number" 
                    className="form-control"
                    placeholder="Saisir le nombre d'heures..."
                    value={formState.heures}
                    onChange={(e) => {
                      const hoursVal = Math.max(0, Number(e.target.value));
                      setFormState(prev => {
                        const base = getMemberBaseSalary(prev.memberId);
                        const member = members.find(m => m.id === prev.memberId);
                        const rate = getGradeHourlyRate(member?.grade);
                        const hoursBonus = Number((hoursVal * rate).toFixed(2));
                        return {
                          ...prev,
                          heures: hoursVal,
                          total: base + (prev.hasPrime ? Number(prev.primes) : 0) - (prev.hasRetenue ? Number(prev.retenues) : 0) + hoursBonus
                        };
                      });
                    }}
                    step="0.01"
                    min="0"
                    required
                  />
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                    Chaque heure effectuée est rémunérée à hauteur de {getGradeHourlyRate(members.find(m => m.id === formState.memberId)?.grade)} Rios/h (+ {Number((formState.heures * getGradeHourlyRate(members.find(m => m.id === formState.memberId)?.grade)).toFixed(0)).toLocaleString()} Rios cumulés).
                  </div>
                </div>
                
                {/* Checkbox for prime presence */}
                <div className="form-group">
                  <label className="checkbox-card" style={{ marginBottom: 0 }}>
                    <input 
                      type="checkbox" 
                      className="checkbox-control"
                      checked={formState.hasPrime}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setFormState(prev => {
                          const base = getMemberBaseSalary(prev.memberId);
                          const member = members.find(m => m.id === prev.memberId);
                          const rate = getGradeHourlyRate(member?.grade);
                          const primesVal = checked ? prev.primes || 50000 : 0;
                          const hoursBonus = Number((prev.heures * rate).toFixed(2));
                          return {
                            ...prev,
                            hasPrime: checked,
                            primes: primesVal,
                            total: base + primesVal - (prev.hasRetenue ? Number(prev.retenues) : 0) + hoursBonus
                          };
                        });
                      }}
                    />
                    <div>
                      <strong>Attribuer une Prime ?</strong>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Cocher pour rajouter un montant de prime</div>
                    </div>
                  </label>
                </div>

                {/* Primes Exceptionnelles input (only if checked) */}
                {formState.hasPrime && (
                  <div className="form-group">
                    <label className="form-label">Montant de la Prime (Rios)</label>
                    <input 
                      type="number" 
                      className="form-control"
                      value={formState.primes}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setFormState(prev => {
                          const base = getMemberBaseSalary(prev.memberId);
                          const member = members.find(m => m.id === prev.memberId);
                          const rate = getGradeHourlyRate(member?.grade);
                          const hoursBonus = Number((prev.heures * rate).toFixed(2));
                          return {
                            ...prev,
                            primes: val,
                            total: base + val - (prev.hasRetenue ? Number(prev.retenues) : 0) + hoursBonus
                          };
                        });
                      }}
                      min="0"
                      required
                    />
                  </div>
                )}

                {/* Checkbox for retenue presence */}
                <div className="form-group">
                  <label className="checkbox-card" style={{ marginBottom: 0 }}>
                    <input 
                      type="checkbox" 
                      className="checkbox-control"
                      checked={formState.hasRetenue}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setFormState(prev => {
                          const base = getMemberBaseSalary(prev.memberId);
                          const member = members.find(m => m.id === prev.memberId);
                          const rate = getGradeHourlyRate(member?.grade);
                          const retenuesVal = checked ? prev.retenues || 10000 : 0;
                          const hoursBonus = Number((prev.heures * rate).toFixed(2));
                          return {
                            ...prev,
                            hasRetenue: checked,
                            retenues: retenuesVal,
                            total: base + (prev.hasPrime ? Number(prev.primes) : 0) - retenuesVal + hoursBonus
                          };
                        });
                      }}
                    />
                    <div>
                      <strong>Appliquer une Retenue ?</strong>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Cocher pour appliquer une retenue sur salaire</div>
                    </div>
                  </label>
                </div>

                {/* Retenues input (only if checked) */}
                {formState.hasRetenue && (
                  <div className="form-group">
                    <label className="form-label">Montant de la Retenue (Rios)</label>
                    <input 
                      type="number" 
                      className="form-control"
                      value={formState.retenues}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setFormState(prev => {
                          const base = getMemberBaseSalary(prev.memberId);
                          const member = members.find(m => m.id === prev.memberId);
                          const rate = getGradeHourlyRate(member?.grade);
                          const hoursBonus = Number((prev.heures * rate).toFixed(2));
                          return {
                            ...prev,
                            retenues: val,
                            total: base + (prev.hasPrime ? Number(prev.primes) : 0) - val + hoursBonus
                          };
                        });
                      }}
                      min="0"
                      required
                    />
                  </div>
                )}

                {/* Editable Total Net Distributed amount */}
                <div className="form-group">
                  <label className="form-label">Montant Total Net Distribué (Rios) *</label>
                  <input 
                    type="number" 
                    className="form-control"
                    value={formState.total}
                    onChange={(e) => setFormState({...formState, total: Number(e.target.value)})}
                    min="0"
                    required
                  />
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                    Vous pouvez modifier ce montant manuellement. Référence grade : {getMemberBaseSalary(formState.memberId).toLocaleString()} Rios {formState.hasPrime ? `+ ${formState.primes.toLocaleString()} Rios (prime)` : ''} {formState.hasRetenue ? `- ${formState.retenues.toLocaleString()} Rios (retenue)` : ''} {formState.heures > 0 ? `+ ${Number((formState.heures * getGradeHourlyRate(members.find(m => m.id === formState.memberId)?.grade)).toFixed(0)).toLocaleString()} Rios (heures)` : ''}
                  </div>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button type="button" className="btn-secondary" onClick={() => setShowAddModal(false)}>Annuler</button>
              <button type="submit" className="btn-primary">{formState.id ? "Enregistrer les modifications" : "Enregistrer le paiement"}</button>
            </div>
          </form>
        </div>
      )}

      {/* RATES MODAL */}
      {showRatesModal && (
        <div className="modal-overlay">
          <form className="modal-content" onSubmit={handleSaveRates} style={{ maxWidth: '500px' }}>
            <div className="modal-header">
              <h3 className="modal-title">Modifier les Salaires à l'Heure</h3>
              <button type="button" className="modal-close-btn" onClick={() => setShowRatesModal(false)}>
                <X size={18} />
              </button>
            </div>
            
            <div className="modal-body">
              <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                <div className="alert-card info" style={{ marginBottom: '5px' }}>
                  <div className="alert-message">
                    Définissez ici le salaire horaire (par heure effectuée) pour chacun des grades de la SEIMEI.
                  </div>
                </div>
                {grades.map(g => (
                  <div className="form-group" key={g.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '15px' }}>
                    <label className="form-label" style={{ marginBottom: 0, fontWeight: '700', flex: 1 }}>{g.name}</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', width: '200px' }}>
                      <input 
                        type="number" 
                        required 
                        min="0"
                        className="form-control"
                        value={temporaryRates[g.id] !== undefined ? temporaryRates[g.id] : (g.hourlyRate || 2000)}
                        onChange={(e) => setTemporaryRates({
                          ...temporaryRates,
                          [g.id]: Number(e.target.value)
                        })}
                        style={{ textAlign: 'right' }}
                      />
                      <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Rios/h</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="modal-footer">
              <button type="button" className="btn-secondary" onClick={() => setShowRatesModal(false)}>Annuler</button>
              <button type="submit" className="btn-primary">Enregistrer les Tarifs</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
