import { useState, useEffect } from 'react';

export default function AdminRoutes() {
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

  if (loading || !metrics) return <div className="page-loading"><div className="loader"></div>Loading Protocols...</div>;

  return (
    <div className="page-section">
      <div className="page-header">
        <h1>🛣️ Route Protocol Performance</h1>
        <p>Analyze hardware and network level efficiency for the Stripe Crypto, SWIFT, and P2P layers.</p>
      </div>

      <div className="glass-panel" style={{ padding: '2rem' }}>
        <h2 style={{ margin: 0, marginBottom: '2rem' }}>Network Latency & Cost</h2>
        <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse', fontSize: '1.1rem' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
              <th style={{ padding: '1rem', color: '#94a3b8' }}>Target Route Protocol</th>
              <th style={{ padding: '1rem', color: '#94a3b8' }}>Delivery Success Rate</th>
              <th style={{ padding: '1rem', color: '#94a3b8' }}>Raw Average Latency</th>
              <th style={{ padding: '1rem', color: '#94a3b8' }}>Network Associated Cost</th>
            </tr>
          </thead>
          <tbody>
            {metrics.route_performance.map((rp, idx) => (
              <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <td style={{ padding: '1rem', fontWeight: '600', color: '#a855f7' }}>{rp.route}</td>
                <td style={{ padding: '1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
                    <span style={{ fontWeight: 'bold' }}>{rp.success_rate}%</span>
                    <div style={{ width: '100px', height: '8px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', overflow: 'hidden' }}>
                      <div style={{ width: `${rp.success_rate}%`, height: '100%', background: rp.success_rate > 95 ? '#10b981' : '#f59e0b' }}></div>
                    </div>
                  </div>
                </td>
                <td style={{ padding: '1rem', color: '#cbd5e1' }}>{rp.avg_latency_text}</td>
                <td style={{ padding: '1rem', color: '#f87171', fontWeight: 'bold' }}>{rp.cost_pct}% fee</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
