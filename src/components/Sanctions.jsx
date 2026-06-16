import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit2, Trash2, X, AlertTriangle } from 'lucide-react';
import { STORAGE_KEYS, getData, saveData, logAction } from '../utils/storage';

const AVERTISSEMENT_TYPES = [
  '1er Avertissement',
  '2ème Avertissement',
  '3ème Avertissement'
];

export default function Sanctions({ userRole, currentUserName }) {
  const [sanctions, setSanctions] = useState([]);
  const [members, setMembers] = useState([]);
  
  // Search state
  const [search, setSearch] = useState('');
  const [selectedType, setSelectedType] = useState('');
  
  // Modal states
  const [showFormModal, setShowFormModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedSanction, setSelectedSanction] = useState(null);

  // Form states
  const [formState, setFormState] = useState({
    memberId: '',
    type: '1er Avertissement',
    date: '',
    motif: '',
    responsable: '',
    commentaire: ''
  });

  const loadData = () => {
    setSanctions(getData(STORAGE_KEYS.SANCTIONS));
    setMembers(getData(STORAGE_KEYS.MEMBERS));
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filter sanctions (warnings)
  const filteredSanctions = sanctions.filter(s => {
    const nameMatch = s.memberName.toLowerCase().includes(search.toLowerCase()) || 
                      s.motif.toLowerCase().includes(search.toLowerCase());
    const typeMatch = selectedType ? s.type === selectedType : true;
    return nameMatch && typeMatch;
  });

  const getMemberWarningsCount = (memberId) => {
    return sanctions.filter(s => s.memberId === memberId && (!selectedSanction || s.id !== selectedSanction.id)).length;
  };

  const handleMemberChange = (id) => {
    const count = getMemberWarningsCount(id);
    const suggestedType = count >= 2 ? '3ème Avertissement' : count === 1 ? '2ème Avertissement' : '1er Avertissement';
    setFormState(prev => ({
      ...prev,
      memberId: id,
      type: suggestedType
    }));
  };

  // Open add modal
  const handleOpenAdd = () => {
    const activeMembers = members.filter(m => m.statut === 'Actif');
    if (members.length === 0) {
      alert("Aucun collaborateur disponible.");
      return;
    }
    
    const defaultMemberId = activeMembers.length > 0 ? activeMembers[0].id : members[0].id;
    const count = getMemberWarningsCount(defaultMemberId);
    const suggestedType = count >= 2 ? '3ème Avertissement' : count === 1 ? '2ème Avertissement' : '1er Avertissement';

    setIsEditMode(false);
    setSelectedSanction(null);
    setFormState({
      memberId: defaultMemberId,
      type: suggestedType,
      date: new Date().toISOString().slice(0, 10),
      motif: '',
      responsable: currentUserName,
      commentaire: ''
    });
    setShowFormModal(true);
  };

  // Open edit modal
  const handleOpenEdit = (sanc) => {
    setIsEditMode(true);
    setSelectedSanction(sanc);
    setFormState({
      memberId: sanc.memberId,
      type: sanc.type,
      date: sanc.date,
      motif: sanc.motif,
      responsable: sanc.responsable,
      commentaire: sanc.commentaire || ''
    });
    setShowFormModal(true);
  };

  // Save Warning (Avertissement)
  const handleSaveSanction = (e) => {
    e.preventDefault();
    const member = members.find(m => m.id === formState.memberId);
    if (!member) return;

    let updatedSanctions = [...sanctions];
    let updatedMembers = [...members];

    if (isEditMode && selectedSanction) {
      // Modify
      updatedSanctions = updatedSanctions.map(s => {
        if (s.id === selectedSanction.id) {
          return {
            ...s,
            memberId: member.id,
            memberName: `${member.nom} ${member.prenom}`,
            type: formState.type,
            date: formState.date,
            motif: formState.motif,
            responsable: formState.responsable,
            commentaire: formState.commentaire
          };
        }
        return s;
      });
      logAction(currentUserName, 'Avertissement', `Modification de l'avertissement (${formState.type}) infligé à ${member.prenom} ${member.nom}.`);
    } else {
      // Create new
      const sancIds = sanctions.map(s => {
        const num = parseInt(s.id.replace('AVT-', ''), 10);
        return isNaN(num) ? 0 : num;
      });
      const maxSancId = sancIds.length > 0 ? Math.max(...sancIds) : 0;
      const sancId = `AVT-${String(maxSancId + 1).padStart(3, '0')}`;

      const newSanction = {
        id: sancId,
        memberId: member.id,
        memberName: `${member.nom} ${member.prenom}`,
        type: formState.type,
        date: formState.date,
        motif: formState.motif,
        responsable: formState.responsable,
        commentaire: formState.commentaire
      };
      
      updatedSanctions.unshift(newSanction); // Add to top

      // Auto-initialize uniform tracking (suivi tenue) for the member
      updatedMembers = updatedMembers.map(m => {
        if (m.id === member.id) {
          // If the member doesn't have a tenue tracking record, initialize one
          if (!m.tenue || !m.tenue.remise) {
            return {
              ...m,
              tenue: {
                remise: true,
                dateRemise: formState.date || new Date().toISOString().slice(0, 10),
                recuperee: false,
                dateRecuperation: '',
                observations: `Créé automatiquement suite à l'avertissement : ${formState.motif}`
              }
            };
          }
        }
        return m;
      });
      saveData(STORAGE_KEYS.MEMBERS, updatedMembers);

      logAction(currentUserName, 'Avertissement', `Nouvel avertissement (${formState.type}) enregistré contre ${member.prenom} ${member.nom}.`);
    }

    saveData(STORAGE_KEYS.SANCTIONS, updatedSanctions);
    setSanctions(updatedSanctions);
    setShowFormModal(false);
    
    // Refresh parent state if needed by reload
    loadData();
  };

  // Delete Warning
  const handleDeleteSanction = (sanc) => {
    if (confirm(`Êtes-vous sûr de vouloir supprimer cet avertissement de ${sanc.memberName} ?`)) {
      const updatedSanctions = sanctions.filter(s => s.id !== sanc.id);
      saveData(STORAGE_KEYS.SANCTIONS, updatedSanctions);
      setSanctions(updatedSanctions);
      logAction(currentUserName, 'Avertissement', `Suppression de l'avertissement (${sanc.type}) de ${sanc.memberName}.`);
    }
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
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
            >
              <option value="">Tous les types d'avertissement</option>
              {AVERTISSEMENT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>

            {!isReadOnly && (
              <button className="btn-primary" onClick={handleOpenAdd}>
                <Plus size={16} /> Émettre un Avertissement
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
                <th>Niveau d'Avertissement</th>
                <th>Date</th>
                <th>Motif</th>
                <th>Responsable</th>
                <th>Commentaires / Notes</th>
                {!isReadOnly && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {filteredSanctions.length > 0 ? (
                filteredSanctions.map(s => (
                  <tr key={s.id}>
                    <td><strong>{s.memberName}</strong></td>
                    <td>
                      <span className={`status-badge ${s.type.startsWith('3') ? 'exclu' : s.type.startsWith('2') ? 'suspendu' : 'actif'}`}>
                        {s.type}
                      </span>
                    </td>
                    <td>{s.date}</td>
                    <td>{s.motif}</td>
                    <td>{s.responsable}</td>
                    <td style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{s.commentaire || '-'}</td>
                    {!isReadOnly && (
                      <td>
                        <div className="actions-cell">
                          <button 
                            className="action-btn edit" 
                            title="Modifier"
                            onClick={() => handleOpenEdit(s)}
                          >
                            <Edit2 size={14} />
                          </button>
                          <button 
                            className="action-btn delete" 
                            title="Supprimer"
                            onClick={() => handleDeleteSanction(s)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                    Aucun avertissement émis.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD/EDIT SANCTION MODAL */}
      {showFormModal && (
        <div className="modal-overlay">
          <form className="modal-content" onSubmit={handleSaveSanction}>
            <div className="modal-header">
              <h3 className="modal-title">
                {isEditMode ? "Modifier l'Avertissement" : "Émettre un Avertissement"}
              </h3>
              <button type="button" className="modal-close-btn" onClick={() => setShowFormModal(false)}>
                <X size={18} />
              </button>
            </div>
            
            <div className="modal-body">
              <div className="form-grid">
                <div className="form-group full-width">
                  <label className="form-label">Collaborateur Concerné</label>
                  <select 
                    className="form-control"
                    value={formState.memberId}
                    onChange={(e) => handleMemberChange(e.target.value)}
                    disabled={isEditMode}
                    required
                  >
                    {members.map(m => (
                      <option key={m.id} value={m.id}>
                        {m.nom} {m.prenom} ({m.grade} - Statut : {m.statut})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Nombre d'avertissements cumulés</label>
                  <select 
                    className="form-control"
                    value={formState.type}
                    onChange={(e) => setFormState({...formState, type: e.target.value})}
                    required
                  >
                    {AVERTISSEMENT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Date d'effet</label>
                  <input 
                    type="date" 
                    className="form-control"
                    value={formState.date}
                    onChange={(e) => setFormState({...formState, date: e.target.value})}
                    required
                  />
                </div>

                <div className="form-group full-width">
                  <label className="form-label">Motif de l'Avertissement</label>
                  <input 
                    type="text" 
                    className="form-control"
                    placeholder="ex: Retards répétés, non respect des consignes..."
                    value={formState.motif}
                    onChange={(e) => setFormState({...formState, motif: e.target.value})}
                    required
                  />
                </div>

                <div className="form-group full-width">
                  <label className="form-label">Responsable ayant prononcé l'avertissement</label>
                  <input 
                    type="text" 
                    className="form-control"
                    value={formState.responsable}
                    onChange={(e) => setFormState({...formState, responsable: e.target.value})}
                    required
                  />
                </div>

                <div className="form-group full-width">
                  <label className="form-label">Commentaire Additionnel / Détails</label>
                  <textarea 
                    rows="3"
                    className="form-control"
                    placeholder="Préciser les circonstances ou observations particulières..."
                    value={formState.commentaire}
                    onChange={(e) => setFormState({...formState, commentaire: e.target.value})}
                  />
                </div>
              </div>

              {/* Warning Alert on Limit */}
              {getMemberWarningsCount(formState.memberId) >= 3 && (
                <div className="alert-card danger" style={{ marginTop: '15px', marginBottom: 0 }}>
                  <AlertTriangle size={18} />
                  <div className="alert-message">
                    <div className="alert-title">Attention : Limite d'Avertissements Atteinte</div>
                    Ce collaborateur a déjà cumulé <strong>{getMemberWarningsCount(formState.memberId)} avertissement(s)</strong> dans la base de données.
                  </div>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button type="button" className="btn-secondary" onClick={() => setShowFormModal(false)}>Annuler</button>
              <button type="submit" className="btn-primary">Enregistrer l'avertissement</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
