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
  const [treasury, setTreasury] = useState(15000000);
  
  useEffect(() => {
    setMembers(getData(STORAGE_KEYS.MEMBERS));
    setPayroll(getData(STORAGE_KEYS.PAYROLL));
    setSanctions(getData(STORAGE_KEYS.SANCTIONS));
    setConvocations(getData(STORAGE_KEYS.CONVOCATIONS));
    setGrades(getData(STORAGE_KEYS.GRADES));

    const storedTreasury = localStorage.getItem(STORAGE_KEYS.TREASURY);
    if (storedTreasury !== null) {
      setTreasury(JSON.parse(storedTreasury));
    }
  }, []);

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



      {/* Lower Row: Bar chart of Warnings */}
      <div className="chart-card" style={{ marginBottom: '32px' }}>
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
    </div>
  );
}
