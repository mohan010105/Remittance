import { useState, useEffect } from 'react';
import { currencyFmt } from '../utils/formatters';

export default function AdminTreasury() {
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

  if (loading || !metrics) return <div className="page-loading"><div className="loader"></div>Accessing Vaults...</div>;

  return (
    <div className="page-section">
      <div className="page-header">
        <h1>🏦 Treasury & Liquidity Manager</h1>
        <p>Real-time monitor of Nostro/Vostro international settlement pools and Crypto token vaults.</p>
      </div>

      <div className="glass-panel" style={{ padding: '2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
          <h2 style={{ margin: 0 }}>Global Reserve Balances</h2>
          <button className="btn-primary" onClick={() => alert('Wholesale FX Rebalance Requested!')}>Trigger Liquidity Rebalance</button>
        </div>
        
        <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse', fontSize: '1.2rem' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
              <th style={{ padding: '1rem', color: '#94a3b8' }}>Settlement Currency</th>
              <th style={{ padding: '1rem', color: '#94a3b8' }}>Active Balance</th>
              <th style={{ padding: '1rem', color: '#94a3b8' }}>Holding Account (Location)</th>
              <th style={{ padding: '1rem', color: '#94a3b8' }}>Treasury Status</th>
            </tr>
          </thead>
          <tbody>
            {metrics.liquidity_pools?.map((pool, idx) => (
              <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <td style={{ padding: '1rem', fontWeight: 'bold' }}>{pool.currency}</td>
                <td style={{ padding: '1rem', color: '#3b82f6', fontWeight: 'bold' }}>
                  {currencyFmt(pool.balance, pool.currency)}
                </td>
                <td style={{ padding: '1rem', color: '#cbd5e1' }}>{pool.location}</td>
                <td style={{ padding: '1rem' }}>
                  <span style={{ 
                    padding: '0.4rem 1rem', borderRadius: '4px', fontSize: '0.9rem', 
                    background: pool.status === 'Healthy' ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)',
                    color: pool.status === 'Healthy' ? '#34d399' : '#f87171',
                    fontWeight: 'bold'
                  }}>
                    {pool.status}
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
