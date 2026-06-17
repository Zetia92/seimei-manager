import React, { useState, useEffect } from 'react';
import { 
  Download, 
  Upload, 
  RefreshCw, 
  Database, 
  History, 
  AlertTriangle, 
  CheckCircle,
  Trash2
} from 'lucide-react';
import { STORAGE_KEYS, logAction } from '../utils/storage';

const BACKUP_SLOTS = [
  { id: 'seimei_backup_slot_1', label: 'Slot de Sauvegarde 1' },
  { id: 'seimei_backup_slot_2', label: 'Slot de Sauvegarde 2' },
  { id: 'seimei_backup_slot_3', label: 'Slot de Sauvegarde 3' },
  { id: 'seimei_backup_auto', label: 'Sauvegarde de Migration (Automatique)', isAuto: true }
];

export default function Backup({ userRole, currentUserName }) {
  const [slotsData, setSlotsData] = useState({});
  const [dailyBackups, setDailyBackups] = useState([]);

  const loadSlots = () => {
    const data = {};
    BACKUP_SLOTS.forEach(slot => {
      const stored = localStorage.getItem(slot.id);
      if (stored) {
        try {
          data[slot.id] = JSON.parse(stored);
        } catch (e) {
          console.error(`Error parsing slot ${slot.id}`, e);
        }
      }
    });
    setSlotsData(data);
  };

  const loadDailyBackups = () => {
    try {
      const stored = localStorage.getItem('seimei_daily_backups');
      setDailyBackups(stored ? JSON.parse(stored) : []);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadSlots();
    loadDailyBackups();
  }, []);

  // Export database to a JSON file
  const handleExportBackup = () => {
    const backupData = {};
    Object.keys(STORAGE_KEYS).forEach(key => {
      const storageKey = STORAGE_KEYS[key];
      const data = localStorage.getItem(storageKey);
      backupData[storageKey] = data ? JSON.parse(data) : [];
    });

    backupData._metadata = {
      version: localStorage.getItem('seimei_version') || 'v7.0',
      timestamp: new Date().toISOString(),
      exporter: currentUserName
    };

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `seimei_sauvegarde_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();

    logAction(currentUserName, 'Système', 'Exportation d\'un fichier de sauvegarde complet.');
    alert("Fichier de sauvegarde exporté avec succès ! Gardez ce fichier précieusement sur votre ordinateur.");
  };

  // Import database from a JSON file
  const handleImportBackup = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const backupData = JSON.parse(event.target.result);

        // Basic verification
        if (!backupData[STORAGE_KEYS.MEMBERS] || !backupData[STORAGE_KEYS.GRADES]) {
          alert("Erreur : Ce fichier n'est pas une sauvegarde valide de SEIMEI Manager.");
          return;
        }

        const confirmRestore = confirm("ATTENTION : Restaurer ce fichier va écraser l'INTEGRALITÉ de vos données actuelles (membres, paies, sanctions, etc.). Cette action est irréversible. Confirmer ?");
        if (!confirmRestore) return;

        // Apply backup
        Object.keys(STORAGE_KEYS).forEach(key => {
          const storageKey = STORAGE_KEYS[key];
          if (backupData[storageKey] !== undefined) {
            localStorage.setItem(storageKey, JSON.stringify(backupData[storageKey]));
          }
        });

        if (backupData._metadata && backupData._metadata.version) {
          localStorage.setItem('seimei_version', backupData._metadata.version);
        }

        logAction(currentUserName, 'Système', `Base de données restaurée via un fichier importé (Exporté le ${new Date(backupData._metadata?.timestamp).toLocaleString('fr-FR')}).`);
        alert("Restauration réussie ! L'application va s'actualiser.");
        window.location.reload();
      } catch (err) {
        console.error(err);
        alert("Erreur lors de la lecture du fichier. Assurez-vous qu'il s'agit d'un fichier de sauvegarde au format JSON.");
      }
    };
    reader.readAsText(file);
  };

  // Save current database into a local restore slot
  const handleCreateRestorePoint = (slotId) => {
    const backupData = {};
    Object.keys(STORAGE_KEYS).forEach(key => {
      const storageKey = STORAGE_KEYS[key];
      const data = localStorage.getItem(storageKey);
      backupData[storageKey] = data ? JSON.parse(data) : [];
    });

    backupData._metadata = {
      version: localStorage.getItem('seimei_version') || 'v7.0',
      timestamp: new Date().toISOString(),
      exporter: currentUserName
    };

    localStorage.setItem(slotId, JSON.stringify(backupData));
    logAction(currentUserName, 'Système', `Point de restauration local créé dans le slot "${slotId}".`);
    loadSlots();
    alert("Point de restauration enregistré localement !");
  };

  // Restore database from a local slot
  const handleRestoreFromSlot = (slotId) => {
    const slotData = slotsData[slotId];
    if (!slotData) return;

    const confirmRestore = confirm("ATTENTION : Vous allez remplacer toutes les données actuelles de l'application par celles de ce point de restauration. Confirmer la restauration ?");
    if (!confirmRestore) return;

    // Create a temporary backup of the CURRENT database in another slot just in case
    try {
      const currentBackup = {};
      Object.keys(STORAGE_KEYS).forEach(key => {
        const sk = STORAGE_KEYS[key];
        const currentVal = localStorage.getItem(sk);
        if (currentVal) currentBackup[sk] = JSON.parse(currentVal);
      });
      currentBackup._metadata = {
        version: localStorage.getItem('seimei_version') || 'v7.0',
        timestamp: new Date().toISOString(),
        exporter: 'Système (Sauvegarde de secours pré-restauration)'
      };
      localStorage.setItem('seimei_backup_auto', JSON.stringify(currentBackup));
    } catch(e) {
      console.error(e);
    }

    // Apply slot data
    Object.keys(STORAGE_KEYS).forEach(key => {
      const storageKey = STORAGE_KEYS[key];
      if (slotData[storageKey] !== undefined) {
        localStorage.setItem(storageKey, JSON.stringify(slotData[storageKey]));
      }
    });

    if (slotData._metadata && slotData._metadata.version) {
      localStorage.setItem('seimei_version', slotData._metadata.version);
    }

    logAction(currentUserName, 'Système', `Restauration de la base de données depuis le point local "${slotId}".`);
    alert("Point de restauration chargé ! L'application va s'actualiser.");
    window.location.reload();
  };

  // Clear slot data
  const handleClearSlot = (slotId) => {
    if (confirm("Voulez-vous vraiment effacer ce point de restauration ?")) {
      localStorage.removeItem(slotId);
      logAction(currentUserName, 'Système', `Point de restauration effacé du slot "${slotId}".`);
      loadSlots();
    }
  };

  // Restore database from a daily automatic backup
  const handleRestoreFromDaily = (backup) => {
    if (!backup || !backup.data) return;

    const confirmRestore = confirm(`ATTENTION : Vous allez remplacer toutes les données actuelles de l'application par la sauvegarde automatique de fin de service du ${new Date(backup.date + "T00:00:00").toLocaleDateString('fr-FR')}. Confirmer la restauration ?`);
    if (!confirmRestore) return;

    // Create safety backup of current state
    try {
      const currentBackup = {};
      Object.keys(STORAGE_KEYS).forEach(key => {
        const sk = STORAGE_KEYS[key];
        const currentVal = localStorage.getItem(sk);
        if (currentVal) currentBackup[sk] = JSON.parse(currentVal);
      });
      currentBackup._metadata = {
        version: localStorage.getItem('seimei_version') || 'v7.0',
        timestamp: new Date().toISOString(),
        exporter: 'Système (Sauvegarde de secours pré-restauration)'
      };
      localStorage.setItem('seimei_backup_auto', JSON.stringify(currentBackup));
    } catch(e) {
      console.error(e);
    }

    // Apply backup data
    Object.keys(STORAGE_KEYS).forEach(key => {
      const storageKey = STORAGE_KEYS[key];
      if (backup.data[storageKey] !== undefined) {
        localStorage.setItem(storageKey, JSON.stringify(backup.data[storageKey]));
      }
    });

    logAction(currentUserName, 'Système', `Restauration de la base de données depuis la sauvegarde automatique du ${backup.date}.`);
    alert("Données restaurées avec succès ! L'application va s'actualiser.");
    window.location.reload();
  };

  // Download a daily automatic backup file
  const handleDownloadDaily = (backup) => {
    if (!backup || !backup.data) return;
    
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backup.data, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `seimei_sauvegarde_auto_${backup.date}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    
    logAction(currentUserName, 'Système', `Exportation de la sauvegarde automatique du ${backup.date}.`);
  };

  return (
    <div style={{ maxWidth: '900px' }}>
      {/* Intro alert */}
      <div className="alert-card info" style={{ marginBottom: '24px' }}>
        <Database size={22} />
        <div className="alert-message">
          <div className="alert-title">Console d'administration de la Base de Données</div>
          L'application SEIMEI Manager enregistre toutes vos modifications directement dans la mémoire de votre navigateur (LocalStorage). Créez des sauvegardes physiques régulières pour prémunir vos données contre le nettoyage de votre navigateur ou les mises à jour majeures du système.
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 2fr', gap: '24px', alignItems: 'start' }}>
        
        {/* Left column (Manual Files + Auto Daily Backups) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* Export/Import physical files */}
          <div className="table-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px', margin: 0 }}>
              <Download size={18} /> Sauvegarde Externe
            </h3>
            
            <div style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              Téléchargez une copie complète de votre base de données sous forme de fichier <code>.json</code>. Vous pourrez importer ce fichier à tout moment sur ce navigateur ou sur une autre machine pour restaurer vos données.
            </div>

            <button 
              type="button" 
              className="btn-primary" 
              onClick={handleExportBackup}
              style={{ width: '100%', justifyContent: 'center', padding: '12px' }}
            >
              <Download size={16} /> Exporter la base (.json)
            </button>

            <h3 style={{ fontSize: '15px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px', margin: 0, marginTop: '10px' }}>
              <Upload size={18} /> Importer un fichier
            </h3>

            <div style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              Sélectionnez un fichier <code>.json</code> de sauvegarde préalablement exporté pour le réimporter et remplacer toutes vos données actuelles.
            </div>

            <label className="btn-secondary" style={{ width: '100%', justifyContent: 'center', padding: '12px', cursor: 'pointer', textAlign: 'center' }}>
              <Upload size={16} style={{ marginRight: '6px', display: 'inline', verticalAlign: 'middle' }} /> 
              <span style={{ verticalAlign: 'middle' }}>Importer un fichier (.json)</span>
              <input type="file" accept=".json" onChange={handleImportBackup} style={{ display: 'none' }} />
            </label>
          </div>

          {/* Automatic Daily Backups list */}
          <div className="table-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px', margin: 0 }}>
              <History size={18} /> Sauvegardes de Fin de Service (3h)
            </h3>
            <div style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              Le système crée automatiquement un point de restauration chaque jour à 3h00 du matin (fin de service) dès que l'application est ouverte ou consultée. Les 7 dernières sauvegardes sont conservées :
            </div>
            
            {dailyBackups.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {dailyBackups.map((backup) => (
                  <div 
                    key={backup.date} 
                    style={{ 
                      padding: '12px', 
                      borderRadius: '6px', 
                      border: '1px solid var(--border-color)',
                      background: 'var(--bg-secondary)',
                      fontSize: '12px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                        Service du {new Date(backup.date + "T00:00:00").toLocaleDateString('fr-FR')}
                      </div>
                      <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px' }}>
                        Créée à {new Date(backup.timestamp).toLocaleTimeString('fr-FR')}
                      </div>
                    </div>
                    
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button 
                        type="button" 
                        title="Télécharger le fichier de sauvegarde"
                        onClick={() => handleDownloadDaily(backup)}
                        style={{ 
                          padding: '5px 8px', 
                          borderRadius: '4px', 
                          background: 'var(--bg-tertiary)', 
                          border: '1px solid var(--border-color)', 
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        <Download size={12} style={{ color: 'var(--accent-color)' }} />
                      </button>
                      <button 
                        type="button" 
                        className="btn-primary" 
                        onClick={() => handleRestoreFromDaily(backup)}
                        style={{ fontSize: '10px', padding: '4px 8px', background: 'var(--accent-color)', color: '#fff' }}
                      >
                        Restaurer
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', fontStyle: 'italic', padding: '12px', textAlign: 'center', border: '1px dashed var(--border-color)', borderRadius: '6px' }}>
                Aucune sauvegarde automatique générée pour le moment.
              </div>
            )}
          </div>
        </div>

        {/* Right: Local snapshots / restore points */}
        <div className="table-card" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px', margin: 0, marginBottom: '20px' }}>
            <History size={18} /> Points de Restauration Locaux
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {BACKUP_SLOTS.map(slot => {
              const data = slotsData[slot.id];
              return (
                <div 
                  key={slot.id} 
                  style={{ 
                    border: '1px solid var(--border-color)', 
                    borderRadius: '8px', 
                    padding: '16px', 
                    background: slot.isAuto ? 'var(--bg-tertiary)' : 'var(--bg-secondary)',
                    borderLeft: slot.isAuto ? '4px solid var(--warning)' : data ? '4px solid var(--success)' : '4px dashed var(--border-color)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                    <div>
                      <strong style={{ fontSize: '14px', color: 'var(--text-primary)' }}>{slot.label}</strong>
                      {slot.isAuto && (
                        <div style={{ fontSize: '11px', color: 'var(--warning)', fontWeight: 600, marginTop: '2px' }}>
                          Généré automatiquement par le système lors d'un changement de version de l'application
                        </div>
                      )}
                    </div>
                    {data && (
                      <span className="status-badge actif" style={{ background: 'var(--success-bg)', color: 'var(--success)', border: 'none', fontSize: '10px' }}>
                        Enregistré
                      </span>
                    )}
                  </div>

                  {data ? (
                    <div style={{ marginTop: '12px', fontSize: '12px', color: 'var(--text-secondary)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                      <div>
                        Date : <strong>{new Date(data._metadata?.timestamp).toLocaleString('fr-FR')}</strong>
                      </div>
                      <div>
                        Auteur : <strong>{data._metadata?.exporter || 'Inconnu'}</strong>
                      </div>
                      <div>
                        Membres : <strong>{data.seimei_members?.length || 0}</strong>
                      </div>
                      <div>
                        Version de base : <strong>{data._metadata?.version || 'v6.0'}</strong>
                      </div>
                    </div>
                  ) : (
                    <div style={{ marginTop: '12px', fontSize: '12px', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                      Aucun point de restauration enregistré dans cet emplacement.
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '10px', marginTop: '14px', justifyContent: 'flex-end' }}>
                    {data ? (
                      <>
                        {!slot.isAuto && (
                          <button 
                            type="button" 
                            className="action-btn delete" 
                            title="Effacer le slot"
                            onClick={() => handleClearSlot(slot.id)}
                            style={{ padding: '6px 10px', borderRadius: '4px', background: 'var(--bg-tertiary)', border: '1px solid var(--border-color)' }}
                          >
                            <Trash2 size={14} style={{ color: 'var(--danger)' }} />
                          </button>
                        )}
                        <button 
                          type="button" 
                          className="btn-primary" 
                          onClick={() => handleRestoreFromSlot(slot.id)}
                          style={{ fontSize: '11px', padding: '6px 12px', background: slot.isAuto ? 'var(--warning)' : 'var(--accent-color)', color: slot.isAuto ? '#000' : '#fff' }}
                        >
                          Restaurer ce point
                        </button>
                      </>
                    ) : (
                      !slot.isAuto && (
                        <button 
                          type="button" 
                          className="btn-secondary" 
                          onClick={() => handleCreateRestorePoint(slot.id)}
                          style={{ fontSize: '11px', padding: '6px 12px' }}
                        >
                          Enregistrer l'état actuel
                        </button>
                      )
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
}
