import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }

  handleReset = () => {
    if (confirm("Attention : Cela va réinitialiser TOUTES les données locales (membres, paies, historiques). Voulez-vous continuer ?")) {
      localStorage.clear();
      window.location.reload();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#120f0b',
          color: '#ebd9c1',
          fontFamily: 'Inter, sans-serif',
          padding: '20px',
          textAlign: 'center'
        }}>
          <div style={{
            maxWidth: '500px',
            border: '2px double #c8b387',
            padding: '40px 30px',
            background: '#1c1813',
            borderRadius: '4px',
            boxShadow: '0 10px 25px rgba(0,0,0,0.5)',
            boxSizing: 'border-box'
          }}>
            <h2 style={{ fontFamily: 'Cinzel, serif', color: '#f87171', marginBottom: '15px', fontSize: '20px', fontWeight: 'bold' }}>
              Une Erreur est survenue
            </h2>
            <p style={{ fontSize: '13px', color: '#b09f87', marginBottom: '25px', lineHeight: 1.6 }}>
              Le parchemin de la base de données locale ou l'affichage a rencontré un conflit inattendu (Chakra perturbé).
            </p>
            <div style={{
              background: '#2a221a',
              padding: '12px',
              borderRadius: '4px',
              fontSize: '11px',
              textAlign: 'left',
              fontFamily: 'monospace',
              overflowX: 'auto',
              marginBottom: '25px',
              color: '#f87171',
              border: '1px solid rgba(248, 113, 113, 0.2)',
              whiteSpace: 'pre-wrap',
              maxHeight: '150px'
            }}>
              {this.state.error?.toString()}
            </div>
            <div style={{ display: 'flex', gap: '15px', justifyContent: 'center' }}>
              <button 
                onClick={() => window.location.reload()}
                style={{
                  background: '#1a8076',
                  color: '#fff',
                  border: 'none',
                  padding: '10px 20px',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '13px'
                }}
              >
                Recharger la Page
              </button>
              <button 
                onClick={this.handleReset}
                style={{
                  background: 'transparent',
                  color: '#94a3b8',
                  border: '1px solid rgba(255,255,255,0.15)',
                  padding: '10px 20px',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: '13px'
                }}
                title="ATTENTION: Réinitialise toutes les données locales"
              >
                Réinitialiser la BDD
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
