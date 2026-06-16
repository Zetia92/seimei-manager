import React, { useState, useEffect } from 'react';
import { Clock, Search, RotateCcw, AlertTriangle } from 'lucide-react';
import { STORAGE_KEYS, getData, saveData, logAction } from '../utils/storage';

export default function History() {
  const [history, setHistory] = useState([]);
  const [search, setSearch] = useState('');

  const loadData = () => {
    setHistory(getData(STORAGE_KEYS.HISTORY));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleClearHistory = () => {
    if (confirm("Êtes-vous sûr de vouloir vider l'historique des actions ? Cette action est irréversible.")) {
      const emptyLogs = [{
        id: `HST-${Date.now()}`,
        timestamp: new Date().toISOString(),
        user: 'Système',
        action: 'Réinitialisation',
        details: "L'historique des actions a été vidé par l'administrateur."
      }];
      saveData(STORAGE_KEYS.HISTORY, emptyLogs);
      setHistory(emptyLogs);
    }
  };

  const filteredHistory = history.filter(h => {
    return h.user.toLowerCase().includes(search.toLowerCase()) ||
           h.action.toLowerCase().includes(search.toLowerCase()) ||
           h.details.toLowerCase().includes(search.toLowerCase());
  });

  return (
    <div>
      {/* Search and Clear toolbar */}
      <div className="table-card">
        <div className="table-header-toolbar">
          <div className="search-input-wrapper">
            <Search size={16} className="search-icon-inside" />
            <input 
              type="text" 
              placeholder="Filtrer l'historique..." 
              className="search-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: '300px' }}
            />
          </div>

          <div>
            <button className="btn-secondary" style={{ color: 'var(--danger)', borderColor: 'var(--danger)' }} onClick={handleClearHistory}>
              <RotateCcw size={16} /> Vider le journal d'audit
            </button>
          </div>
        </div>

        {/* Audit List Table */}
        <div className="responsive-table-container">
          <table className="table-data">
            <thead>
              <tr>
                <th>Date & Heure</th>
                <th>Utilisateur / Auteur</th>
                <th>Action</th>
                <th>Description détaillée de la modification</th>
              </tr>
            </thead>
            <tbody>
              {filteredHistory.length > 0 ? (
                filteredHistory.map(h => (
                  <tr key={h.id}>
                    <td style={{ color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                      {new Date(h.timestamp).toLocaleString('fr-FR', {
                        day: '2-digit', month: '2-digit', year: 'numeric',
                        hour: '2-digit', minute: '2-digit', second: '2-digit'
                      })}
                    </td>
                    <td>
                      <strong>{h.user}</strong>
                    </td>
                    <td>
                      <span className={`status-badge ${
                        h.action === 'Création' || h.action === 'Importation' ? 'actif' :
                        h.action === 'Suppression' || h.action === 'Réinitialisation' ? 'exclu' :
                        h.action === 'Modification' || h.action === 'Logistique' ? 'suspendu' : 'démissionnaire'
                      }`}>
                        {h.action}
                      </span>
                    </td>
                    <td style={{ fontSize: '13px' }}>
                      {h.details}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="4" style={{ textAlign: 'center', padding: '30px', color: 'var(--text-muted)' }}>
                    Aucune action répertoriée dans le journal d'audit.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
