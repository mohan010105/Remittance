import { useState, useEffect } from 'react';

export default function AdminCorridors() {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        const API_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
        const res = await fetch(`${API_URL}/admin/metrics`);
        if (res.ok) setMetrics(await res.json());
      } finally { setLoading(false); }
    };
    fetchMetrics();
  }, []);

  if (loading || !metrics) return <div className="page-loading"><div className="loader"></div>Loading Analytics...</div>;

  return (
    <div className="page-section">
      <div className="page-header">
        <h1>🌍 Global Corridor Analytics</h1>
        <p>In-depth insights into your remittance highway velocities and reliability scores.</p>
      </div>

      <div className="glass-panel" style={{ padding: '2rem' }}>
        <h2 style={{ margin: 0, marginBottom: '2rem' }}>Throughput Analysis</h2>
        
        <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse', fontSize: '1.1rem' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
              <th style={{ padding: '1rem', color: '#94a3b8' }}>Geographical Corridor Path</th>
              <th style={{ padding: '1rem', color: '#94a3b8' }}>Total Transactions</th>
              <th style={{ padding: '1rem', color: '#94a3b8' }}>Monthly Volume</th>
              <th style={{ padding: '1rem', color: '#10b981' }}>Current Status</th>
              <th style={{ padding: '1rem', color: '#34d399' }}>M/M Growth</th>
              <th style={{ padding: '1rem', color: '#a855f7' }}>Network Average Speed</th>
              <th style={{ padding: '1rem', color: '#f87171' }}>Avg Fee</th>
              <th style={{ padding: '1rem', color: '#94a3b8' }}>SLA Reliability</th>
            </tr>
          </thead>
          <tbody>
            {metrics.corridor_analytics.map((corr, idx) => (
              <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <td style={{ padding: '1rem', fontWeight: 'bold', color: '#3b82f6' }}>{corr.corridor}</td>
                <td style={{ padding: '1rem', color: '#cbd5e1' }}>{new Intl.NumberFormat('en-US').format(corr.transactions)}</td>
                <td style={{ padding: '1rem' }}>${new Intl.NumberFormat('en-US').format(corr.volume)}</td>
                <td style={{ padding: '1rem' }}>
                  <span style={{ 
                    padding: '0.3rem 0.6rem', borderRadius: '4px', fontSize: '0.85rem', fontWeight: 'bold',
                    background: corr.status === 'Active' ? 'rgba(16,185,129,0.2)' : 'rgba(245,158,11,0.2)',
                    color: corr.status === 'Active' ? '#34d399' : '#f59e0b'
                  }}>
                    {corr.status}
                  </span>
                </td>
                <td style={{ padding: '1rem', color: corr.growth.includes('+') ? '#34d399' : '#f87171', fontWeight: 'bold' }}>{corr.growth}</td>
                <td style={{ padding: '1rem', color: '#eab308', fontWeight: '600' }}>{corr.avg_speed}</td>
                <td style={{ padding: '1rem', color: '#fca5a5', fontWeight: 'bold' }}>{corr.avg_fee}</td>
                <td style={{ padding: '1rem', color: corr.reliability > 97 ? '#10b981' : '#f59e0b' }}>
                  {corr.reliability}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
