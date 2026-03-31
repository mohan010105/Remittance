import { useState, useEffect } from 'react';

export default function AdminFXAgents() {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [optimizing, setOptimizing] = useState(false);

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        const API_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
        const res = await fetch(`${API_URL}/admin/metrics`);
        if (res.ok) {
          const data = await res.json();
          setMetrics(data);
        }
      } finally {
        setLoading(false);
      }
    };
    fetchMetrics();
    const interval = setInterval(() => {
      if (!optimizing) fetchMetrics();
    }, 15000);
    return () => clearInterval(interval);
  }, [optimizing]);

  const handleOptimizeRates = async () => {
    setOptimizing(true);
    await new Promise(resolve => setTimeout(resolve, 1500));
    setMetrics(prev => ({
      ...prev,
      fx_rates: prev.fx_rates.map(fx => ({
        ...fx,
        rate: fx.rate * (1 + (Math.random() * 0.03)),
        source: "AI Wholesale Prime",
        status: "Boosted"
      }))
    }));
    setOptimizing(false);
  };

  if (loading || !metrics) return <div className="page-loading"><div className="loader"></div>Loading FX Monitor...</div>;

  return (
    <div className="page-section">
      <div className="page-header">
        <h1>💱 FX Agent Command Center</h1>
        <p>Manage and optimize your global currency exchange spreads dynamically.</p>
      </div>

      <div className="glass-panel" style={{ padding: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
          <h2 style={{ margin: 0 }}>Active Currency Pipelines</h2>
          <button 
            className="btn-primary" 
            style={{ padding: '0.6rem 1.2rem', background: optimizing ? '#475569' : '#3b82f6' }} 
            onClick={handleOptimizeRates}
            disabled={optimizing}
          >
            {optimizing ? 'Running AI Optimization...' : 'Force Max Payout Spread'}
          </button>
        </div>
        
        <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse', fontSize: '1.1rem' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
              <th style={{ padding: '1rem', color: '#94a3b8' }}>Currency Pair</th>
              <th style={{ padding: '1rem', color: '#94a3b8' }}>Real-Time Exchange Rate</th>
              <th style={{ padding: '1rem', color: '#94a3b8' }}>Data Source Provider</th>
              <th style={{ padding: '1rem', color: '#94a3b8' }}>Agent Status</th>
            </tr>
          </thead>
          <tbody>
            {metrics.fx_rates.map((fx, idx) => (
              <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <td style={{ padding: '1rem', fontWeight: '600', color: '#cbd5e1' }}>{fx.pair}</td>
                <td style={{ padding: '1rem', color: '#10b981', fontWeight: 'bold' }}>{fx.rate.toFixed(4)}</td>
                <td style={{ padding: '1rem', color: '#94a3b8' }}>{fx.source}</td>
                <td style={{ padding: '1rem' }}>
                  <span style={{ 
                    padding: '0.4rem 0.8rem', borderRadius: '4px', fontSize: '0.85rem', fontWeight: 'bold',
                    background: fx.status === 'Active' ? 'rgba(16,185,129,0.2)' : (fx.status === 'Boosted' ? 'rgba(168,85,247,0.2)' : 'rgba(239,68,68,0.2)'),
                    color: fx.status === 'Active' ? '#34d399' : (fx.status === 'Boosted' ? '#c084fc' : '#f87171') 
                  }}>
                    {fx.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
