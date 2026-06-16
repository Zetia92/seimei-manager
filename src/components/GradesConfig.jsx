import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, X, AlertTriangle, ShieldCheck } from 'lucide-react';
import { STORAGE_KEYS, getData, saveData, logAction } from '../utils/storage';

export default function GradesConfig({ userRole, currentUserName }) {
  const [grades, setGrades] = useState([]);
  const [members, setMembers] = useState([]);
  
  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedGrade, setSelectedGrade] = useState(null);

  // Form states
  const [formState, setFormState] = useState({
    name: '',
    baseSalary: 100000,
    hourlyRate: 2000
  });

  const loadData = () => {
    setGrades(getData(STORAGE_KEYS.GRADES));
    setMembers(getData(STORAGE_KEYS.MEMBERS));
  };

  useEffect(() => {
    loadData();
  }, []);

  // Open Add Grade
  const handleOpenAdd = () => {
    setIsEditMode(false);
    setFormState({
      name: '',
      baseSalary: 100000,
      hourlyRate: 2000
    });
    setShowModal(true);
  };

  // Open Edit Grade
  const handleOpenEdit = (grade) => {
    setIsEditMode(true);
    setSelectedGrade(grade);
    setFormState({
      name: grade.name,
      baseSalary: grade.baseSalary,
      hourlyRate: grade.hourlyRate !== undefined ? grade.hourlyRate : 2000
    });
    setShowModal(true);
  };

  // Save Grade
  const handleSaveGrade = (e) => {
    e.preventDefault();
    if (!formState.name.trim()) {
      alert("Le nom du grade est requis.");
      return;
    }

    let updatedGrades = [...grades];

    if (isEditMode && selectedGrade) {
      // Edit
      // If name changes, we should also update members who have this grade!
      const oldName = selectedGrade.name;
      const newName = formState.name.trim();
      
      updatedGrades = updatedGrades.map(g => {
        if (g.id === selectedGrade.id) {
          return {
            ...g,
            name: newName,
            baseSalary: Number(formState.baseSalary),
            hourlyRate: Number(formState.hourlyRate)
          };
        }
        return g;
      });

      if (oldName !== newName) {
        const updatedMembers = members.map(m => {
          if (m.grade === oldName) {
            return { ...m, grade: newName };
          }
          return m;
        });
        saveData(STORAGE_KEYS.MEMBERS, updatedMembers);
        logAction(currentUserName, 'Grades', `Mise à jour des membres du grade "${oldName}" vers "${newName}".`);
      }

      logAction(currentUserName, 'Grades', `Modification du grade "${newName}" (Salaire de base: ${formState.baseSalary} Rios).`);
    } else {
      // Add new
      const newGrade = {
        id: `GRD-${Date.now()}`,
        name: formState.name.trim(),
        baseSalary: Number(formState.baseSalary),
        hourlyRate: Number(formState.hourlyRate)
      };
      updatedGrades.push(newGrade);
      logAction(currentUserName, 'Grades', `Création du nouveau grade "${newGrade.name}" (Salaire de base: ${newGrade.baseSalary} Rios, Taux horaire: ${newGrade.hourlyRate} Rios/h).`);
    }

    saveData(STORAGE_KEYS.GRADES, updatedGrades);
    setGrades(updatedGrades);
    setShowModal(false);
    loadData(); // Reload updated data
  };

  // Delete Grade
  const handleDeleteGrade = (grade) => {
    // Check if any member belongs to this grade
    const memberCount = members.filter(m => m.grade === grade.name).length;
    
    let confirmMsg = `Êtes-vous sûr de vouloir supprimer le grade "${grade.name}" ?`;
    if (memberCount > 0) {
      confirmMsg = `Attention : ${memberCount} collaborateur(s) possède(nt) actuellement le grade "${grade.name}". Si vous le supprimez, vous devrez leur réassigner un nouveau grade. Confirmer la suppression ?`;
    }

    if (confirm(confirmMsg)) {
      const updatedGrades = grades.filter(g => g.id !== grade.id);
      saveData(STORAGE_KEYS.GRADES, updatedGrades);
      setGrades(updatedGrades);
      
      logAction(currentUserName, 'Grades', `Suppression du grade "${grade.name}".`);
      loadData();
    }
  };

  return (
    <div>
      {/* Configuration Header Card */}
      <div className="alert-card info" style={{ marginBottom: '24px' }}>
        <ShieldCheck size={22} />
        <div className="alert-message">
          <div className="alert-title">Console de Configuration Administrative des Grades</div>
          Gérez ici la grille salariale et la liste des grades de la SEIMEI. Toute modification (renommage) sera appliquée instantanément sur les fiches des collaborateurs existants.
        </div>
      </div>

      {/* Grade Table Card */}
      <div className="table-card">
        <div className="table-header-toolbar" style={{ justifyContent: 'flex-end' }}>
          <button className="btn-primary" onClick={handleOpenAdd}>
            <Plus size={16} /> Ajouter un Grade
          </button>
        </div>

        <div className="responsive-table-container">
          <table className="table-data">
            <thead>
              <tr>
                <th>Code Grade</th>
                <th>Nom du Grade</th>
                <th>Salaire de Base de Référence</th>
                <th>Taux Horaire</th>
                <th>Nombre d'Employés Actifs</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {grades.length > 0 ? (
                grades.map(g => {
                  const count = members.filter(m => m.grade === g.name).length;
                  return (
                    <tr key={g.id}>
                      <td><strong>{g.id}</strong></td>
                      <td><strong>{g.name}</strong></td>
                      <td style={{ fontWeight: 600, color: 'var(--accent-color)' }}>
                        {g.baseSalary.toLocaleString('fr-FR')} Rios
                      </td>
                      <td style={{ fontWeight: 600, color: 'var(--info)' }}>
                        {(g.hourlyRate !== undefined ? g.hourlyRate : 2000).toLocaleString('fr-FR')} Rios/h
                      </td>
                      <td>
                        <span className="status-badge actif" style={{ background: count > 0 ? 'var(--info-bg)' : 'var(--bg-tertiary)', color: count > 0 ? 'var(--info)' : 'var(--text-muted)' }}>
                          {count} employé(s)
                        </span>
                      </td>
                      <td>
                        <div className="actions-cell">
                          <button 
                            className="action-btn edit" 
                            title="Modifier le grade"
                            onClick={() => handleOpenEdit(g)}
                          >
                            <Edit2 size={14} />
                          </button>
                          <button 
                            className="action-btn delete" 
                            title="Supprimer"
                            onClick={() => handleDeleteGrade(g)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="5" style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                    Aucun grade configuré dans le système.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ADD/EDIT GRADE MODAL */}
      {showModal && (
        <div className="modal-overlay">
          <form className="modal-content" onSubmit={handleSaveGrade} style={{ maxWidth: '500px' }}>
            <div className="modal-header">
              <h3 className="modal-title">
                {isEditMode ? `Modifier le Grade : ${selectedGrade?.name}` : "Créer un nouveau Grade"}
              </h3>
              <button type="button" className="modal-close-btn" onClick={() => setShowModal(false)}>
                <X size={18} />
              </button>
            </div>
            
            <div className="modal-body">
              <div className="form-grid" style={{ gridTemplateColumns: '1fr' }}>
                <div className="form-group">
                  <label className="form-label">Nom du Grade</label>
                  <input 
                    type="text" 
                    required 
                    placeholder="ex: Adepte, Expert, Conseiller..."
                    className="form-control"
                    value={formState.name}
                    onChange={(e) => setFormState({...formState, name: e.target.value})}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Salaire de Base de Référence (Rios)</label>
                  <input 
                    type="number" 
                    required 
                    min="0"
                    placeholder="100000"
                    className="form-control"
                    value={formState.baseSalary}
                    onChange={(e) => setFormState({...formState, baseSalary: Number(e.target.value)})}
                  />
                </div>
                
                <div className="form-group">
                  <label className="form-label">Taux Horaire (Rios / heure)</label>
                  <input 
                    type="number" 
                    required 
                    min="0"
                    placeholder="2000"
                    className="form-control"
                    value={formState.hourlyRate}
                    onChange={(e) => setFormState({...formState, hourlyRate: Number(e.target.value)})}
                  />
                </div>
              </div>

              {isEditMode && (
                <div className="alert-card warning" style={{ marginTop: '16px', marginBottom: 0 }}>
                  <AlertTriangle size={18} />
                  <div className="alert-message">
                    <div className="alert-title">Alerte de propagation</div>
                    Modifier le nom de ce grade mettra à jour automatiquement le grade associé sur les fiches de tous les collaborateurs concernés.
                  </div>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Annuler</button>
              <button type="submit" className="btn-primary">Enregistrer le Grade</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
