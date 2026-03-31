import { useState, useEffect } from 'react';

export default function AdminFraud() {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fraudQueue, setFraudQueue] = useState([]);
  const [actionLog, setActionLog] = useState([]);

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        const API_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
        const res = await fetch(`${API_URL}/admin/metrics`);
        if (res.ok) {
          const data = await res.json();
          setMetrics(data);
          if (fraudQueue.length === 0) setFraudQueue(data.fraud_alerts || []);
        }
      } finally { setLoading(false); }
    };
    fetchMetrics();

    const generatorInterval = setInterval(() => {
      const liveAlert = {
        alert_id: `SAR-${Math.floor(Math.random() * 9000) + 1000}`,
        user: ["Alice M.", "Raj P.", "Sarah W.", "Vikram S.", "Elena B."][Math.floor(Math.random() * 5)],
        route: ["US->IN", "UK->IN", "AE->IN", "SG->IN", "EU->IN"][Math.floor(Math.random() * 5)],
        amount: `$${Math.floor(Math.random() * 15000) + 500}`,
        risk: Math.random() > 0.5 ? "High" : "Medium",
        reason: ["Rapid velocity burst.", "IP geolocation mismatch.", "Sanction list proximity.", "Corridor volume anomaly."][Math.floor(Math.random() * 4)],
        status: "Pending Review"
      };
      setFraudQueue(prev => [liveAlert, ...prev].slice(0, 8)); // keep up to 8 max in dedicated view
    }, 7000); // New threat every 7 secs in standalone mode

    return () => clearInterval(generatorInterval);
  }, []);

  const handleAction = (alert, resolution) => {
    setFraudQueue(prev => prev.filter(a => a.alert_id !== alert.alert_id));
    setActionLog(prev => [{
      ...alert,
      resolution,
      time: new Date().toLocaleTimeString()
    }, ...prev].slice(0, 50));
  };

  if (loading || !metrics) return <div className="page-loading"><div className="loader"></div>Loading SARs...</div>;

  return (
    <div className="page-section">
      <div className="page-header">
        <h1>🛡️ AI Fraud Operations Console</h1>
        <p>Interactive Suspicious Activity Reports (SAR) clearance queue and compliance alerts.</p>
      </div>

      <div className="glass-panel" style={{ padding: '2rem', border: '1px solid rgba(239, 68, 68, 0.3)', background: 'rgba(239, 68, 68, 0.05)' }}>
        <h2 style={{ margin: 0, marginBottom: '2rem', color: '#ef4444' }}>Pending Security Clearances</h2>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))', gap: '1.5rem' }}>
          {fraudQueue.length === 0 ? (
            <div style={{ color: '#94a3b8', fontStyle: 'italic', fontSize: '1.2rem', padding: '2rem' }}>Queue cleared. All active alerts resolved.</div>
          ) : (
            fraudQueue.map((alert, idx) => (
              <div key={alert.alert_id} style={{ 
                background: 'linear-gradient(135deg, rgba(30,41,59,0.7), rgba(15,23,42,0.8))', 
                padding: '1.5rem', 
                borderRadius: '12px', 
                borderLeft: `6px solid ${alert.risk === 'High' ? '#ef4444' : '#f59e0b'}`,
                boxShadow: '0 10px 15px -3px rgba(0,0,0,0.3)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                  <span style={{ fontWeight: 'bold', fontSize: '1.2rem', color: '#f8fafc' }}>{alert.alert_id} | Client: {alert.user}</span>
                  <span style={{ fontSize: '1.1rem', color: '#cbd5e1', fontWeight: 'bold' }}>{alert.amount} <small>({alert.route})</small></span>
                </div>
                <p style={{ margin: '0 0 1.5rem 0', fontSize: '1.1rem', color: '#94a3b8' }}>
                  <strong style={{ color: '#ef4444' }}>AI Trigger Condition:</strong> {alert.reason}
                </p>
                <div style={{ display: 'flex', gap: '1rem' }}>
                  <button 
                    style={{ flex: 1, padding: '0.8rem', fontSize: '1rem', background: '#10b981', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }} 
                    onClick={() => handleAction(alert, 'Approved')}
                  >
                    Confirm & Clear Transfer
                  </button>
                  <button 
                    style={{ flex: 1, padding: '0.8rem', fontSize: '1rem', background: '#ef4444', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }} 
                    onClick={() => handleAction(alert, 'Frozen')}
                  >
                    Enforce SAR Freeze
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="glass-panel" style={{ padding: '2rem', marginTop: '2rem', background: 'rgba(0,0,0,0.2)' }}>
        <h2 style={{ margin: 0, marginBottom: '2rem', color: '#94a3b8' }}>Compliance Resolution Ledger</h2>
        <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse', fontSize: '1rem' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
              <th style={{ padding: '1rem', color: '#94a3b8' }}>Timestamp</th>
              <th style={{ padding: '1rem', color: '#94a3b8' }}>Alert ID</th>
              <th style={{ padding: '1rem', color: '#94a3b8' }}>Client Identifier</th>
              <th style={{ padding: '1rem', color: '#94a3b8' }}>Transaction Amount</th>
              <th style={{ padding: '1rem', color: '#94a3b8' }}>Auditor Decision</th>
            </tr>
          </thead>
          <tbody>
            {actionLog.length === 0 ? (
              <tr><td colSpan="5" style={{ padding: '1rem', color: '#64748b', fontStyle: 'italic', textAlign: 'center' }}>No administrative compliance actions logged in this session.</td></tr>
            ) : (
              actionLog.map((log, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '1rem', color: '#cbd5e1' }}>{log.time}</td>
                  <td style={{ padding: '1rem', fontWeight: 'bold' }}>{log.alert_id}</td>
                  <td style={{ padding: '1rem' }}>{log.user}</td>
                  <td style={{ padding: '1rem' }}>{log.amount}</td>
                  <td style={{ padding: '1rem' }}>
                    <span style={{ 
                      padding: '0.4rem 0.8rem', borderRadius: '4px', fontSize: '0.85rem', fontWeight: 'bold',
                      background: log.resolution === 'Approved' ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)',
                      color: log.resolution === 'Approved' ? '#34d399' : '#f87171' 
                    }}>
                      {log.resolution === 'Approved' ? 'Allowed / Cleared' : 'SAR Frozen'}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
