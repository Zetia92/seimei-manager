import React, { useState, useEffect } from 'react';
import { Search, Edit2, Check, X, AlertTriangle, AlertCircle, Plus } from 'lucide-react';
import { STORAGE_KEYS, getData, saveData, logAction } from '../utils/storage';

export default function Tenues({ userRole, currentUserName }) {
  const [members, setMembers] = useState([]);
  const [search, setSearch] = useState('');
  const [filterAlerts, setFilterAlerts] = useState(false);
  const [editingMemberId, setEditingMemberId] = useState(null);
  
  // Create Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [addFormState, setAddFormState] = useState({
    memberId: '',
    remise: true,
    dateRemise: new Date().toISOString().slice(0, 10),
    recuperee: false,
    dateRecuperation: '',
    observations: ''
  });

  // Edit Form State
  const [formState, setFormState] = useState({
    remise: false,
    dateRemise: '',
    recuperee: false,
    dateRecuperation: '',
    observations: ''
  });

  const loadData = () => {
    setMembers(getData(STORAGE_KEYS.MEMBERS));
  };

  useEffect(() => {
    loadData();
  }, []);

  // Check alert condition: Member left (Démissionnaire or Exclu) but tenue remise is true and recuperee is false
  const isAlertMember = (m) => {
    const leftStatus = m.statut === 'Démissionnaire' || m.statut === 'Exclu';
    const holdsUniform = m.tenue && m.tenue.remise && !m.tenue.recuperee;
    return leftStatus && holdsUniform;
  };

  // Only show members who actually have a uniform tracking record
  const trackedMembers = members.filter(m => m.tenue && (m.tenue.remise || m.tenue.recuperee));

  // Filter members listed
  const filteredMembers = trackedMembers.filter(m => {
    const fullName = `${m.prenom} ${m.nom}`.toLowerCase();
    const searchMatch = fullName.includes(search.toLowerCase());
    const alertMatch = filterAlerts ? isAlertMember(m) : true;
    return searchMatch && alertMatch;
  });

  // Count active alerts
  const totalAlerts = trackedMembers.filter(isAlertMember).length;

  // Open Add Modal
  const handleOpenAdd = () => {
    // Select members who don't have tracking yet
    const untracked = members.filter(m => !m.tenue || (!m.tenue.remise && !m.tenue.recuperee));
    if (untracked.length === 0) {
      alert("Tous les collaborateurs ont déjà un suivi de tenue actif.");
      return;
    }
    
    setAddFormState({
      memberId: untracked[0].id,
      remise: true,
      dateRemise: new Date().toISOString().slice(0, 10),
      recuperee: false,
      dateRecuperation: '',
      observations: ''
    });
    setShowAddModal(true);
  };

  // Save new tracking
  const handleSaveAdd = (e) => {
    e.preventDefault();
    const member = members.find(m => m.id === addFormState.memberId);
    if (!member) return;

    const updatedMembers = members.map(m => {
      if (m.id === addFormState.memberId) {
        return {
          ...m,
          tenue: {
            remise: addFormState.remise,
            dateRemise: addFormState.remise ? addFormState.dateRemise : '',
            recuperee: addFormState.recuperee,
            dateRecuperation: addFormState.recuperee ? addFormState.dateRecuperation : '',
            observations: addFormState.observations
          }
        };
      }
      return m;
    });

    saveData(STORAGE_KEYS.MEMBERS, updatedMembers);
    setMembers(updatedMembers);
    setShowAddModal(false);
    logAction(currentUserName, 'Logistique', `Création d'un suivi de tenue pour ${member.prenom} ${member.nom}.`);
  };

  // Start editing inline
  const handleStartEdit = (m) => {
    setEditingMemberId(m.id);
    setFormState({
      remise: m.tenue?.remise || false,
      dateRemise: m.tenue?.dateRemise || '',
      recuperee: m.tenue?.recuperee || false,
      dateRecuperation: m.tenue?.dateRecuperation || '',
      observations: m.tenue?.observations || ''
    });
  };

  // Save changes inline
  const handleSaveInline = (memberId) => {
    const member = members.find(m => m.id === memberId);
    if (!member) return;

    const updatedMembers = members.map(m => {
      if (m.id === memberId) {
        return {
          ...m,
          tenue: {
            remise: formState.remise,
            dateRemise: formState.remise ? formState.dateRemise : '',
            recuperee: formState.recuperee,
            dateRecuperation: formState.recuperee ? formState.dateRecuperation : '',
            observations: formState.observations
          }
        };
      }
      return m;
    });

    saveData(STORAGE_KEYS.MEMBERS, updatedMembers);
    setMembers(updatedMembers);
    setEditingMemberId(null);
    logAction(currentUserName, 'Logistique', `Mise à jour du statut des tenues pour ${member.prenom} ${member.nom}.`);
  };

  // Delete tracking record (set tenue to null)
  const handleDeleteTracking = (memberId) => {
    const member = members.find(m => m.id === memberId);
    if (!member) return;

    if (confirm(`Êtes-vous sûr de vouloir supprimer le suivi de tenue de ${member.prenom} ${member.nom} ?`)) {
      const updatedMembers = members.map(m => {
        if (m.id === memberId) {
          return {
            ...m,
            tenue: null
          };
        }
        return m;
      });

      saveData(STORAGE_KEYS.MEMBERS, updatedMembers);
      setMembers(updatedMembers);
      logAction(currentUserName, 'Logistique', `Suppression du suivi de tenue de ${member.prenom} ${member.nom}.`);
    }
  };

  const isReadOnly = userRole === 'Consultation';

  // Members list available for new tracking
  const untrackedMembersList = members.filter(m => !m.tenue || (!m.tenue.remise && !m.tenue.recuperee));

  return (
    <div>
      {/* Alert Header Banner */}
      {totalAlerts > 0 && (
        <div className="alert-card danger">
          <AlertCircle size={22} />
          <div className="alert-message">
            <div className="alert-title">Alerte Logistique : {totalAlerts} restitution(s) en attente</div>
            Des collaborateurs ont quitté l'effectif (Démission/Exclusion) sans avoir restitué leurs équipements de service.
          </div>
        </div>
      )}

      {/* Main Table Card */}
      <div className="table-card">
        <div className="table-header-toolbar">
          <div className="search-input-wrapper">
            <Search size={16} className="search-icon-inside" />
            <input 
              type="text" 
              placeholder="Rechercher par membre..." 
              className="search-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="filters-wrapper">
            {totalAlerts > 0 && (
              <button 
                className={`btn-secondary ${filterAlerts ? 'active' : ''}`}
                onClick={() => setFilterAlerts(!filterAlerts)}
                style={{ 
                  borderColor: filterAlerts ? 'var(--danger)' : 'var(--border-color)', 
                  color: filterAlerts ? 'var(--danger)' : 'var(--text-primary)',
                  background: filterAlerts ? 'var(--danger-bg)' : 'var(--bg-primary)'
                }}
              >
                <AlertTriangle size={16} /> 
                {filterAlerts ? "Afficher Tout" : "Afficher les Alertes"} ({totalAlerts})
              </button>
            )}

            {!isReadOnly && (
              <button className="btn-primary" onClick={handleOpenAdd}>
                <Plus size={16} /> Créer un suivi logistique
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
                <th>Statut RH</th>
                <th>Tenue Remise</th>
                <th>Date Remise</th>
                <th>Tenue Récupérée</th>
                <th>Date Récupération</th>
                <th>Observations / Détails</th>
                <th>Statut Restitution</th>
                {!isReadOnly && <th className="no-print">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {filteredMembers.length > 0 ? (
                filteredMembers.map(m => {
                  const isEditing = editingMemberId === m.id;
                  const hasAlert = isAlertMember(m);
                  
                  return (
                    <tr key={m.id} style={{ backgroundColor: hasAlert ? 'rgba(239, 68, 68, 0.04)' : 'transparent' }}>
                      <td><strong>{m.prenom} {m.nom}</strong></td>
                      <td>
                        <span className={`status-badge ${m.statut.toLowerCase()}`}>
                          {m.statut}
                        </span>
                      </td>
                      
                      {/* Remise */}
                      <td>
                        {isEditing ? (
                          <input 
                            type="checkbox" 
                            checked={formState.remise}
                            onChange={(e) => setFormState({...formState, remise: e.target.checked, dateRemise: e.target.checked ? new Date().toISOString().slice(0,10) : ''})}
                          />
                        ) : (
                          m.tenue?.remise ? 'Oui' : 'Non'
                        )}
                      </td>
                      <td>
                        {isEditing ? (
                          formState.remise ? (
                            <input 
                              type="date" 
                              className="form-control"
                              value={formState.dateRemise}
                              onChange={(e) => setFormState({...formState, dateRemise: e.target.value})}
                              style={{ padding: '4px 8px', fontSize: '12px', width: '120px' }}
                            />
                          ) : '-'
                        ) : (
                          m.tenue?.dateRemise || '-'
                        )}
                      </td>

                      {/* Recuperee */}
                      <td>
                        {isEditing ? (
                          <input 
                            type="checkbox" 
                            checked={formState.recuperee}
                            onChange={(e) => setFormState({...formState, recuperee: e.target.checked, dateRecuperation: e.target.checked ? new Date().toISOString().slice(0,10) : ''})}
                          />
                        ) : (
                          m.tenue?.recuperee ? 'Oui' : 'Non'
                        )}
                      </td>
                      <td>
                        {isEditing ? (
                          formState.recuperee ? (
                            <input 
                              type="date" 
                              className="form-control"
                              value={formState.dateRecuperation}
                              onChange={(e) => setFormState({...formState, dateRecuperation: e.target.value})}
                              style={{ padding: '4px 8px', fontSize: '12px', width: '120px' }}
                            />
                          ) : '-'
                        ) : (
                          m.tenue?.dateRecuperation || '-'
                        )}
                      </td>

                      {/* Observations */}
                      <td>
                        {isEditing ? (
                          <input 
                            type="text" 
                            className="form-control"
                            value={formState.observations}
                            onChange={(e) => setFormState({...formState, observations: e.target.value})}
                            placeholder="Tailles, état de l'uniforme..."
                            style={{ padding: '4px 8px', fontSize: '12px', width: '200px' }}
                          />
                        ) : (
                          m.tenue?.observations || '-'
                        )}
                      </td>

                      {/* Alert / Status */}
                      <td>
                        {hasAlert ? (
                          <span className="status-badge exclu" style={{ display: 'inline-flex', gap: '4px', alignItems: 'center' }}>
                            <AlertTriangle size={12} /> À récupérer
                          </span>
                        ) : m.tenue?.recuperee ? (
                          <span className="status-badge démissionnaire">Restitué</span>
                        ) : m.tenue?.remise ? (
                          <span className="status-badge actif">En possession</span>
                        ) : (
                          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Non attribué</span>
                        )}
                      </td>

                      {/* Actions */}
                      {!isReadOnly && (
                        <td className="no-print">
                          {isEditing ? (
                            <div style={{ display: 'flex', gap: '4px' }}>
                              <button 
                                className="action-btn edit" 
                                style={{ color: 'var(--success)', borderColor: 'var(--success)' }}
                                onClick={() => handleSaveInline(m.id)}
                              >
                                <Check size={14} />
                              </button>
                              <button 
                                className="action-btn delete" 
                                onClick={() => setEditingMemberId(null)}
                              >
                                <X size={14} />
                              </button>
                            </div>
                          ) : (
                            <div style={{ display: 'flex', gap: '4px' }}>
                              <button 
                                className="action-btn edit" 
                                title="Modifier l'état logistique"
                                onClick={() => handleStartEdit(m)}
                              >
                                <Edit2 size={14} />
                              </button>
                              <button 
                                className="action-btn delete" 
                                title="Supprimer le suivi"
                                onClick={() => handleDeleteTracking(m.id)}
                              >
                                <X size={14} />
                              </button>
                            </div>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="9" style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                    Aucun suivi logistique de tenue enregistré.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE LOGISTIC TRACKING MODAL */}
      {showAddModal && (
        <div className="modal-overlay">
          <form className="modal-content" onSubmit={handleSaveAdd} style={{ maxWidth: '500px' }}>
            <div className="modal-header">
              <h3 className="modal-title">Créer un Suivi Logistique</h3>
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
                    value={addFormState.memberId}
                    onChange={(e) => setAddFormState({...addFormState, memberId: e.target.value})}
                    required
                  >
                    {untrackedMembersList.map(m => (
                      <option key={m.id} value={m.id}>
                        {m.nom} {m.prenom} (Grade : {m.grade})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="checkbox-card" style={{ marginBottom: 0 }}>
                    <input 
                      type="checkbox" 
                      className="checkbox-control"
                      checked={addFormState.remise}
                      onChange={(e) => setAddFormState({...addFormState, remise: e.target.checked})}
                    />
                    <div>
                      <strong>Tenue de service remise ?</strong>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Cocher si le collaborateur est équipé</div>
                    </div>
                  </label>
                </div>

                {addFormState.remise && (
                  <div className="form-group">
                    <label className="form-label">Date de remise</label>
                    <input 
                      type="date" 
                      className="form-control"
                      value={addFormState.dateRemise}
                      onChange={(e) => setAddFormState({...addFormState, dateRemise: e.target.value})}
                      required
                    />
                  </div>
                )}

                <div className="form-group">
                  <label className="checkbox-card" style={{ marginBottom: 0 }}>
                    <input 
                      type="checkbox" 
                      className="checkbox-control"
                      checked={addFormState.recuperee}
                      onChange={(e) => setAddFormState({...addFormState, recuperee: e.target.checked})}
                    />
                    <div>
                      <strong>Tenue restituée / récupérée ?</strong>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Cocher si le collaborateur a rendu sa tenue</div>
                    </div>
                  </label>
                </div>

                {addFormState.recuperee && (
                  <div className="form-group">
                    <label className="form-label">Date de restitution</label>
                    <input 
                      type="date" 
                      className="form-control"
                      value={addFormState.dateRecuperation}
                      onChange={(e) => setAddFormState({...addFormState, dateRecuperation: e.target.value})}
                      required
                    />
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label">Observations / Détails</label>
                  <input 
                    type="text" 
                    className="form-control"
                    placeholder="Tailles, détails des équipements..."
                    value={addFormState.observations}
                    onChange={(e) => setAddFormState({...addFormState, observations: e.target.value})}
                  />
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button type="button" className="btn-secondary" onClick={() => setShowAddModal(false)}>Annuler</button>
              <button type="submit" className="btn-primary">Enregistrer le suivi</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
