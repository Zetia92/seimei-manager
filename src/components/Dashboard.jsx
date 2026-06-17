import React, { useState, useEffect } from 'react';
import { 
  Users, 
  UserCheck, 
  UserX, 
  AlertTriangle, 
  Calendar, 
  DollarSign,
  Activity
} from 'lucide-react';
import { STORAGE_KEYS, getData } from '../utils/storage';

export default function Dashboard() {
  const [members, setMembers] = useState([]);
  const [payroll, setPayroll] = useState([]);
  const [sanctions, setSanctions] = useState([]);
  const [convocations, setConvocations] = useState([]);
  const [grades, setGrades] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [treasury, setTreasury] = useState(15000000);
  const [currentTime, setCurrentTime] = useState(new Date());
  
  useEffect(() => {
    // Initial data load
    const loadData = () => {
      setMembers(getData(STORAGE_KEYS.MEMBERS));
      setPayroll(getData(STORAGE_KEYS.PAYROLL));
      setSanctions(getData(STORAGE_KEYS.SANCTIONS));
      setConvocations(getData(STORAGE_KEYS.CONVOCATIONS));
      setGrades(getData(STORAGE_KEYS.GRADES));
      setShifts(getData(STORAGE_KEYS.SHIFTS) || []);

      const storedTreasury = localStorage.getItem(STORAGE_KEYS.TREASURY);
      if (storedTreasury !== null) {
        setTreasury(JSON.parse(storedTreasury));
      }
    };

    loadData();

    // Ticking Clock and real-time database polling (every 2 seconds)
    const interval = setInterval(() => {
      setCurrentTime(new Date());
      loadData(); // Synchronize dashboard statistics with localStorage in real-time
    }, 2000);
    
    return () => clearInterval(interval);
  }, []);

  const currentOnDuty = shifts.filter(s => !s.end);

  const getElapsedTime = (startISO) => {
    const start = new Date(startISO);
    const diffMs = currentTime.getTime() - start.getTime();
    if (diffMs < 0) return '00h 00m 00s';
    
    const diffHrs = Math.floor(diffMs / 3600000);
    const diffMins = Math.floor((diffMs % 3600000) / 60000);
    const diffSecs = Math.floor((diffMs % 60000) / 1000);
    
    return `${String(diffHrs).padStart(2, '0')}h ${String(diffMins).padStart(2, '0')}m ${String(diffSecs).padStart(2, '0')}s`;
  };

  // Compute stats
  const totalMembers = members.length;
  const activeMembers = members.filter(m => m.statut === 'Actif').length;
  
  // count suspended or absent members
  const suspendedMembers = members.filter(m => m.statut === 'Suspendu').length;
  const absentMembers = members.filter(m => m.statut === 'Absence justifiée' || m.statut === 'Absence injustifiée').length;
  
  const activeSanctions = sanctions.length;
  const pendingConvocations = convocations.filter(c => c.statut === 'En attente' || c.statut === 'Convoqué').length;
  
  // Tenues récupérées: Members with tenue.recuperee === true
  const uniformsRecovered = members.filter(m => m.tenue && m.tenue.recuperee).length;



  // Chart 1: Grade breakdown based on dynamic grades
  const gradeCounts = {};
  members.forEach(m => {
    gradeCounts[m.grade] = (gradeCounts[m.grade] || 0) + 1;
  });
  
  const gradesData = grades.map(g => ({
    name: g.name,
    value: gradeCounts[g.name] || 0
  })).filter(g => g.value > 0 || grades.length <= 4); // Keep them if they have members or if total list is small

  // Chart 2: Warning counts by type
  const warningTypes = {
    '1er Avertissement': 0,
    '2ème Avertissement': 0,
    '3ème Avertissement': 0,
  };
  sanctions.forEach(s => {
    if (warningTypes[s.type] !== undefined) {
      warningTypes[s.type]++;
    }
  });
  const sanctionsChartData = Object.entries(warningTypes);

  // Helper for Grade distribution SVG Pie Chart
  let accumulatedAngle = 0;
  const totalGradeValue = gradesData.reduce((sum, g) => sum + g.value, 0);
  const colors = ['#0b132b', '#1c2541', '#3a506b', '#5bc0be', '#94a3b8', '#cbd5e1'];

  return (
    <div>
      {/* Metrics Row */}
      <div className="grid-stats">
        <div className="stat-card">
          <div className="stat-info">
            <span className="stat-label">Effectif Total</span>
            <span className="stat-value">{totalMembers}</span>
          </div>
          <div className="stat-icon-wrapper">
            <Users size={22} />
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <span className="stat-label">Membres Actifs</span>
            <span className="stat-value" style={{ color: 'var(--success)' }}>{activeMembers}</span>
          </div>
          <div className="stat-icon-wrapper" style={{ background: 'var(--success-bg)', color: 'var(--success)' }}>
            <UserCheck size={22} />
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <span className="stat-label">En Service</span>
            <span className="stat-value" style={{ color: 'var(--success)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              {currentOnDuty.length}
              <span style={{ 
                width: '8px', 
                height: '8px', 
                borderRadius: '50%', 
                background: 'var(--success)', 
                display: 'inline-block', 
                boxShadow: '0 0 6px var(--success)',
                animation: 'pulse 1.5s infinite' 
              }}></span>
            </span>
          </div>
          <div className="stat-icon-wrapper" style={{ background: 'var(--success-bg)', color: 'var(--success)' }}>
            <Activity size={22} />
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <span className="stat-label">Suspendus / Absents</span>
            <span className="stat-value" style={{ color: 'var(--warning)' }}>{suspendedMembers + absentMembers}</span>
            <span style={{ fontSize: '10px', color: 'var(--text-secondary)', marginTop: '2px' }}>
              {suspendedMembers} susp. | {absentMembers} abs.
            </span>
          </div>
          <div className="stat-icon-wrapper" style={{ background: 'var(--warning-bg)', color: 'var(--warning)' }}>
            <UserX size={22} />
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <span className="stat-label">Avertissements émis</span>
            <span className="stat-value">{activeSanctions}</span>
          </div>
          <div className="stat-icon-wrapper">
            <AlertTriangle size={22} />
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <span className="stat-label">Convocations</span>
            <span className="stat-value">{pendingConvocations}</span>
          </div>
          <div className="stat-icon-wrapper">
            <Calendar size={22} />
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <span className="stat-label">Tenues Récupérées</span>
            <span className="stat-value" style={{ color: 'var(--success)' }}>
              {uniformsRecovered}
            </span>
          </div>
          <div className="stat-icon-wrapper" style={{ 
            background: 'var(--success-bg)',
            color: 'var(--success)'
          }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
          </div>
        </div>

        <div className="stat-card" style={{ gridColumn: 'span 2' }}>
          <div className="stat-info">
            <span className="stat-label">Trésorerie SEIMEI</span>
            <span className="stat-value" style={{ color: 'var(--warning)' }}>
              {treasury.toLocaleString('fr-FR')} Rios
            </span>
            <span style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
              Solde disponible en caisse
            </span>
          </div>
          <div className="stat-icon-wrapper" style={{ background: 'var(--warning-bg)', color: 'var(--warning)' }}>
            <DollarSign size={22} />
          </div>
        </div>
      </div>



      {/* Lower Row: Two columns for warnings and presence */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px', marginBottom: '32px' }}>
        
        {/* Left Column: Warnings */}
        <div className="chart-card" style={{ margin: 0 }}>
          <div className="chart-header">
            <h3 className="chart-title">Historique des Avertissements Émis (Par Niveau)</h3>
            <Activity size={18} className="text-muted" />
          </div>
          <div style={{ padding: '10px 0' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {sanctionsChartData.map(([type, count]) => {
                const maxCount = Math.max(...sanctionsChartData.map(([_, val]) => val), 1);
                const percentage = (count / maxCount) * 100;
                
                return (
                  <div key={type} style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <div style={{ width: '150px', fontSize: '12px', fontWeight: 600, textAlign: 'right', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }} title={type}>
                      {type}
                    </div>
                    <div style={{ flexGrow: 1, height: '16px', backgroundColor: 'var(--bg-tertiary)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
                      <div style={{ 
                        width: `${Math.max(percentage, count > 0 ? 3 : 0)}%`, 
                        height: '100%', 
                        backgroundColor: type === 'Exclusion' || type === 'Suspension' ? 'var(--danger)' : 'var(--accent-color)',
                        borderRadius: 'var(--radius-sm)',
                        transition: 'width 1s ease-out'
                      }} />
                    </div>
                    <div style={{ width: '30px', fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                      {count}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Ninjas on Duty */}
        <div className="chart-card" style={{ margin: 0 }}>
          <div className="chart-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 className="chart-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              Ninjas en Service Actuellement ({currentOnDuty.length})
            </h3>
            {currentOnDuty.length > 0 && (
              <span style={{ 
                width: '8px', 
                height: '8px', 
                borderRadius: '50%', 
                background: 'var(--success)', 
                display: 'inline-block', 
                boxShadow: '0 0 6px var(--success)',
                animation: 'pulse 1.5s infinite' 
              }}></span>
            )}
          </div>
          <div style={{ padding: '10px 0', maxHeight: '180px', overflowY: 'auto' }}>
            {currentOnDuty.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {currentOnDuty.map(s => (
                  <div key={s.id} style={{
                    padding: '10px 14px',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-color)',
                    background: 'var(--bg-secondary)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <div>
                      <strong style={{ fontSize: '13px', color: 'var(--text-primary)' }}>{s.memberName}</strong>
                      <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{s.grade}</div>
                    </div>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--accent-color)', fontFamily: 'monospace' }}>
                      {getElapsedTime(s.start)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '30px 10px', color: 'var(--text-secondary)', border: '1px dashed var(--border-color)', borderRadius: 'var(--radius-sm)', fontSize: '13px', fontStyle: 'italic' }}>
                Aucun collaborateur en service actuellement.
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
