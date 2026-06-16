import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit2, Trash2, X, FileText, CheckCircle, Clock } from 'lucide-react';
import { STORAGE_KEYS, getData, saveData, logAction } from '../utils/storage';
import { printDocument } from '../utils/export';

const CONVOCATION_STATUSES = ['En attente', 'Convoqué', 'Présent', 'Absent', 'Clos'];

export default function Convocations({ userRole, currentUserName }) {
  const [convocations, setConvocations] = useState([]);
  const [members, setMembers] = useState([]);
  
  // Search state
  const [search, setSearch] = useState('');
  const [selectedStatut, setSelectedStatut] = useState('');
  
  // Modal states
  const [showFormModal, setShowFormModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedConvocation, setSelectedConvocation] = useState(null);

  // Form states
  const [formState, setFormState] = useState({
    memberId: '',
    motif: '',
    dateConvocation: '',
    responsable: '',
    statut: 'En attente'
  });

  const loadData = () => {
    setConvocations(getData(STORAGE_KEYS.CONVOCATIONS));
    setMembers(getData(STORAGE_KEYS.MEMBERS));
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filter convocations
  const filteredConvocations = convocations.filter(c => {
    const searchMatch = c.memberName.toLowerCase().includes(search.toLowerCase()) || 
                        c.motif.toLowerCase().includes(search.toLowerCase());
    const statutMatch = selectedStatut ? c.statut === selectedStatut : true;
    return searchMatch && statutMatch;
  });

  // Open add modal
  const handleOpenAdd = () => {
    if (members.length === 0) {
      alert("Aucun collaborateur disponible.");
      return;
    }
    
    setIsEditMode(false);
    setFormState({
      memberId: members[0].id,
      motif: '',
      dateConvocation: new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 16), // Default to 2 days later, local time format
      responsable: currentUserName,
      statut: 'En attente'
    });
    setShowFormModal(true);
  };

  // Open edit modal
  const handleOpenEdit = (conv) => {
    setIsEditMode(true);
    setSelectedConvocation(conv);
    setFormState({
      memberId: conv.memberId,
      motif: conv.motif,
      dateConvocation: conv.dateConvocation,
      responsable: conv.responsable,
      statut: conv.statut
    });
    setShowFormModal(true);
  };

  // Save Convocation
  const handleSaveConvocation = (e) => {
    e.preventDefault();
    const member = members.find(m => m.id === formState.memberId);
    if (!member) return;

    let updatedConvocations = [...convocations];

    if (isEditMode && selectedConvocation) {
      // Modify
      updatedConvocations = updatedConvocations.map(c => {
        if (c.id === selectedConvocation.id) {
          return {
            ...c,
            memberId: member.id,
            memberName: `${member.nom} ${member.prenom}`,
            motif: formState.motif,
            dateConvocation: formState.dateConvocation,
            responsable: formState.responsable,
            statut: formState.statut
          };
        }
        return c;
      });
      logAction(currentUserName, 'Convocation', `Mise à jour de la convocation de ${member.prenom} ${member.nom} (${formState.statut}).`);
    } else {
      // Create new
      const convIds = convocations.map(c => {
        const num = parseInt(c.id.replace('CNV-', ''), 10);
        return isNaN(num) ? 0 : num;
      });
      const maxConvId = convIds.length > 0 ? Math.max(...convIds) : 0;
      const convId = `CNV-${String(maxConvId + 1).padStart(3, '0')}`;

      const newConv = {
        id: convId,
        memberId: member.id,
        memberName: `${member.nom} ${member.prenom}`,
        motif: formState.motif,
        dateConvocation: formState.dateConvocation,
        responsable: formState.responsable,
        statut: formState.statut
      };
      
      updatedConvocations.unshift(newConv);
      logAction(currentUserName, 'Convocation', `Création d'une convocation pour ${member.prenom} ${member.nom} fixée au ${new Date(formState.dateConvocation).toLocaleDateString('fr-FR')}.`);
    }

    saveData(STORAGE_KEYS.CONVOCATIONS, updatedConvocations);
    setConvocations(updatedConvocations);
    setShowFormModal(false);
  };

  // Delete Convocation
  const handleDeleteConvocation = (conv) => {
    if (confirm(`Êtes-vous sûr de vouloir supprimer cette convocation de ${conv.memberName} ?`)) {
      const updatedConvocations = convocations.filter(c => c.id !== conv.id);
      saveData(STORAGE_KEYS.CONVOCATIONS, updatedConvocations);
      setConvocations(updatedConvocations);
      logAction(currentUserName, 'Convocation', `Suppression de la convocation de ${conv.memberName}.`);
    }
  };

  // Printable PDF Convocation Letter (lettre de convocation officielle)
  const handlePrintLetter = (conv) => {
    const member = members.find(m => m.id === conv.memberId) || {};
    const dateFormatted = new Date(conv.dateConvocation).toLocaleDateString('fr-FR', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    });
    const timeFormatted = new Date(conv.dateConvocation).toLocaleTimeString('fr-FR', {
      hour: '2-digit', minute: '2-digit'
    });

    const html = `
      <div style="text-align: right; margin-bottom: 40px; font-size: 13px; color: #475569;">
        Ouagadougou, le ${new Date().toLocaleDateString('fr-FR')}<br>
        <strong>Réf : SEIMEI / CNV / ${conv.id}</strong>
      </div>

      <div style="margin-bottom: 40px;">
        <strong>À l'attention de :</strong><br>
        M./Mme. ${conv.memberName}<br>
        Matricule : ${member.matricule || 'N/A'}<br>
        Grade : ${member.grade || 'N/A'}<br>
        Privilège : ${member.privilege || 'Aucun'}
      </div>

      <h2 class="title-doc" style="border-bottom: 2px solid #000; padding-bottom: 12px; margin-bottom: 40px; font-size: 18px;">
        Lettre de Convocation Officielle
      </h2>

      <div class="letter-content">
        <p>Madame, Monsieur,</p>
        
        <p>Par la présente, vous êtes formellement convoqué(e) à un entretien au sein des bureaux administratifs de la SEIMEI Sécurité.</p>
        
        <p>Cet entretien aura lieu le <strong>${dateFormatted}</strong> à <strong>${timeFormatted}</strong> précises.</p>
        
        <p><strong>Motif de la convocation :</strong><br>
        <span style="display: block; background: #f1f5f9; padding: 12px; border-left: 4px solid #0b132b; margin: 10px 0; font-style: italic;">
          ${conv.motif}
        </span>
        </p>

        <p>Nous vous rappelons que votre présence à cet entretien est obligatoire et s'inscrit dans le cadre de vos obligations professionnelles au sein de la SEIMEI. En cas d'empêchement majeur et dûment justifié, vous êtes tenu(e) de prévenir le responsable indiqué ci-dessous dans les plus brefs délais.</p>

        <p>Veuillez agréer, Madame, Monsieur, l'expression de nos salutations distinguées.</p>
      </div>

      <div class="signature-section" style="margin-top: 80px;">
        <div>
          <div style="font-size: 12px; color: #64748b;">Responsable de la Convocation</div>
          <div style="font-weight: 700; margin-top: 5px;">${conv.responsable}</div>
        </div>
        <div style="text-align: right; width: 220px;">
          <div style="font-size: 12px; color: #64748b;">Pour la Direction Générale SEIMEI</div>
          <div class="signature-line" style="margin-top: 40px;">Signature & Cachet autorisés</div>
        </div>
      </div>
    `;

    printDocument(`lettre_convocation_${conv.id}`, html);
  };

  const isReadOnly = userRole === 'Consultation';

  return (
    <div>
      {/* Table Card */}
      <div className="table-card">
        <div className="table-header-toolbar">
          <div className="search-input-wrapper">
            <Search size={16} className="search-icon-inside" />
            <input 
              type="text" 
              placeholder="Rechercher par membre ou motif..." 
              className="search-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="filters-wrapper">
            <select 
              className="filter-select"
              value={selectedStatut}
              onChange={(e) => setSelectedStatut(e.target.value)}
            >
              <option value="">Tous les statuts de convocation</option>
              {CONVOCATION_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>

            {!isReadOnly && (
              <button className="btn-primary" onClick={handleOpenAdd}>
                <Plus size={16} /> Créer une Convocation
              </button>
            )}
          </div>
        </div>

        {/* List Table */}
        <div className="responsive-table-container">
          <table className="table-data">
            <thead>
              <tr>
                <th>Membre</th>
                <th>Motif de la Convocation</th>
                <th>Date & Heure</th>
                <th>Responsable</th>
                <th>Statut</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredConvocations.length > 0 ? (
                filteredConvocations.map(c => (
                  <tr key={c.id}>
                    <td><strong>{c.memberName}</strong></td>
                    <td>{c.motif}</td>
                    <td>
                      {new Date(c.dateConvocation).toLocaleDateString('fr-FR', {
                        day: '2-digit', month: '2-digit', year: 'numeric',
                        hour: '2-digit', minute: '2-digit'
                      })}
                    </td>
                    <td>{c.responsable}</td>
                    <td>
                      <span className={`status-badge ${
                        c.statut === 'Clos' ? 'démissionnaire' : 
                        c.statut === 'Présent' ? 'actif' :
                        c.statut === 'Absent' ? 'exclu' : 'suspendu'
                      }`}>
                        {c.statut}
                      </span>
                    </td>
                    <td>
                      <div className="actions-cell">
                        <button 
                          className="action-btn edit" 
                          title="Générer Lettre de Convocation PDF"
                          onClick={() => handlePrintLetter(c)}
                        >
                          <FileText size={14} />
                        </button>
                        {!isReadOnly && (
                          <>
                            <button 
                              className="action-btn edit" 
                              title="Modifier / Changer Statut"
                              onClick={() => handleOpenEdit(c)}
                            >
                              <Edit2 size={14} />
                            </button>
                            <button 
                              className="action-btn delete" 
                              title="Supprimer"
                              onClick={() => handleDeleteConvocation(c)}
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
                  <td colSpan="6" style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                    Aucune convocation trouvée.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD/EDIT CONVOCATION MODAL */}
      {showFormModal && (
        <div className="modal-overlay">
          <form className="modal-content" onSubmit={handleSaveConvocation}>
            <div className="modal-header">
              <h3 className="modal-title">
                {isEditMode ? "Modifier la Convocation / Statut" : "Créer une Convocation"}
              </h3>
              <button type="button" className="modal-close-btn" onClick={() => setShowFormModal(false)}>
                <X size={18} />
              </button>
            </div>
            
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group full-width">
                  <label className="form-label">Collaborateur à convoquer</label>
                  <select 
                    className="form-control"
                    value={formState.memberId}
                    onChange={(e) => setFormState({...formState, memberId: e.target.value})}
                    disabled={isEditMode}
                    required
                  >
                    {members.map(m => (
                      <option key={m.id} value={m.id}>
                        [{m.matricule}] {m.nom} {m.prenom} ({m.grade} - Statut : {m.statut})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Date & Heure du RDV</label>
                  <input 
                    type="datetime-local" 
                    className="form-control"
                    value={formState.dateConvocation}
                    onChange={(e) => setFormState({...formState, dateConvocation: e.target.value})}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Statut de la Convocation</label>
                  <select 
                    className="form-control"
                    value={formState.statut}
                    onChange={(e) => setFormState({...formState, statut: e.target.value})}
                    required
                  >
                    {CONVOCATION_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>

                <div className="form-group full-width">
                  <label className="form-label">Motif officiel de Convocation</label>
                  <textarea 
                    rows="3"
                    className="form-control"
                    placeholder="ex: Entretien d'explication suite à retards répétés. Restitution de matériel logistique..."
                    value={formState.motif}
                    onChange={(e) => setFormState({...formState, motif: e.target.value})}
                    required
                  />
                </div>

                <div className="form-group full-width">
                  <label className="form-label">Responsable désigné / Initiateur</label>
                  <input 
                    type="text" 
                    className="form-control"
                    value={formState.responsable}
                    onChange={(e) => setFormState({...formState, responsable: e.target.value})}
                    required
                  />
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button type="button" className="btn-secondary" onClick={() => setShowFormModal(false)}>Annuler</button>
              <button type="submit" className="btn-primary">Enregistrer la convocation</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
