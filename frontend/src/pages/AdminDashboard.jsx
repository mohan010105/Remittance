import { useState, useEffect } from 'react';
import { currencyFmt } from '../utils/formatters';
import CorridorAnalytics from '../components/CorridorAnalytics';
import ChatbotAdmin from '../components/ChatbotAdmin';

export default function AdminDashboard() {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [optimizing, setOptimizing] = useState(false);
  const [fraudQueue, setFraudQueue] = useState([]);

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        const API_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
        const res = await fetch(`${API_URL}/admin/metrics`);
        if (!res.ok) throw new Error('Failed to fetch admin metrics');
        const data = await res.json();
        setMetrics(data);
        if (fraudQueue.length === 0) setFraudQueue(data.fraud_alerts || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchMetrics();
    // Simulate real-time polling
    // Don't poll while optimizing so we don't overwrite the mocked boosted rates immediately
    const interval = setInterval(() => {
      if (!optimizing) fetchMetrics();
    }, 15000);

    // Live SAR Threat Generator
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
      setFraudQueue(prev => [liveAlert, ...prev].slice(0, 4)); // Keep pool small
    }, 9000); // New threat every 9 secs

    return () => {
      clearInterval(interval);
      clearInterval(generatorInterval);
    };
  }, []);

  const handleClearFraud = (id) => {
    setFraudQueue(prev => prev.filter(alert => alert.alert_id !== id));
  };

  const handleOptimizeRates = async () => {
    setOptimizing(true);
    // Simulate AI optimization latency
    await new Promise(resolve => setTimeout(resolve, 1200));

    // Calculate boosted rates locally
    setMetrics(prev => {
      const boostedRates = prev.fx_rates.map(fx => ({
        ...fx,
        rate: fx.rate * (1 + (Math.random() * 0.03)), // Boost exchange payout rate by ~3%
        source: "AI Priority Pool",
        status: "Boosted"
      }));

      return {
        ...prev,
        fx_rates: boostedRates,
        cost_savings: {
          ...prev.cost_savings,
          ai_optimization_gain: "+5.1%",
          avg_savings_per_tx: prev.cost_savings.avg_savings_per_tx + 4.10,
          total_saved_30d: prev.cost_savings.total_saved_30d + 1500
        }
      };
    });
    setOptimizing(false);
  };

  if (loading && !metrics) {
    return (
      <div className="page-loading">
        <div className="loader"></div>
        Loading Admin Metrics...
      </div>
    );
  }

  if (error) {
    return <div className="error-message">Error: {error}</div>;
  }

  return (
    <div className="page-section">
      <div className="page-header">
        <h1>⚙️ Admin Console</h1>
        <p>Monitor FX Agents, Corridor Analytics, Route Performance, and Cost Savings</p>
      </div>

      {/* Cost Savings Dashboard (Top Level) */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ margin: 0, fontSize: '1.2rem' }}>Cost Savings Dashboard</h3>
      </div>
      <div className="quick-stats" style={{ marginBottom: '2rem' }}>
        <div className="quick-stat-card success" style={{ padding: '2rem' }}>
          <span className="quick-stat-label" style={{ fontSize: '0.9rem', marginBottom: '0.5rem' }}>Total Users Saved</span>
          <span className="quick-stat-number" style={{ fontSize: '2.5rem' }}>
            {currencyFmt(metrics.cost_savings.total_saved_30d, metrics.cost_savings.currency)}
          </span>
        </div>
        <div className="quick-stat-card" style={{ padding: '2rem' }}>
          <span className="quick-stat-label" style={{ fontSize: '0.9rem', marginBottom: '0.5rem' }}>Avg Fee Reduction</span>
          <span className="quick-stat-number" style={{ fontSize: '2.5rem', color: '#3b82f6' }}>
            {metrics.cost_savings.avg_fee_reduction}
          </span>
        </div>
        <div className="quick-stat-card" style={{ padding: '2rem', border: '1px solid #8b5cf6', background: 'rgba(139,92,246,0.05)' }}>
          <span className="quick-stat-label" style={{ fontSize: '0.9rem', marginBottom: '0.5rem' }}>Avg Transfer Time</span>
          <span className="quick-stat-number" style={{ fontSize: '2.5rem', color: '#a855f7' }}>
            {metrics.cost_savings.avg_transfer_time}
          </span>
        </div>
      </div>

      {/* Cost Savings Breakdown Table */}
      <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '2.5rem' }}>
        <h3 style={{ margin: 0, marginBottom: '1.5rem', fontSize: '1.2rem' }}>Top Corridor Cost Reductions</h3>
        <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
              <th style={{ padding: '0.75rem 0.5rem', color: '#94a3b8' }}>Corridor Pathway</th>
              <th style={{ padding: '0.75rem 0.5rem', color: '#94a3b8' }}>Traditional Fee</th>
              <th style={{ padding: '0.75rem 0.5rem', color: '#a855f7' }}>AI Optimized Fee</th>
              <th style={{ padding: '0.75rem 0.5rem', color: '#10b981' }}>Net Savings</th>
            </tr>
          </thead>
          <tbody>
            {metrics.cost_savings.breakdown?.map((bd, idx) => (
              <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <td style={{ padding: '0.75rem 0.5rem', fontWeight: '600' }}>{bd.corridor}</td>
                <td style={{ padding: '0.75rem 0.5rem', color: '#f87171', textDecoration: 'line-through' }}>{bd.trad_fee}</td>
                <td style={{ padding: '0.75rem 0.5rem', color: '#c084fc', fontWeight: 'bold' }}>{bd.opt_fee}</td>
                <td style={{ padding: '0.75rem 0.5rem', color: '#34d399', fontWeight: '900' }}>{bd.savings}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem', marginBottom: '2rem' }}>
        {/* FX Agents Control & Monitor */}
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h3 style={{ margin: 0, fontSize: '1.2rem' }}>FX Agent Monitor</h3>
            <button
              className="btn-primary"
              style={{ padding: '0.4rem 0.8rem', width: 'auto', fontSize: '0.8rem', background: optimizing ? '#475569' : '#3b82f6' }}
              onClick={handleOptimizeRates}
              disabled={optimizing}
            >
              {optimizing ? 'Optimizing...' : 'Optimize Rates'}
            </button>
          </div>
          <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                <th style={{ padding: '0.75rem 0.5rem', color: '#94a3b8' }}>Pair</th>
                <th style={{ padding: '0.75rem 0.5rem', color: '#94a3b8' }}>Current Rate</th>
                <th style={{ padding: '0.75rem 0.5rem', color: '#94a3b8' }}>Source</th>
                <th style={{ padding: '0.75rem 0.5rem', color: '#94a3b8' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {metrics.fx_rates.map((fx, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '0.75rem 0.5rem', fontWeight: '600' }}>{fx.pair}</td>
                  <td style={{ padding: '0.75rem 0.5rem', color: '#10b981', fontWeight: 'bold' }}>{fx.rate.toFixed(4)}</td>
                  <td style={{ padding: '0.75rem 0.5rem', color: '#cbd5e1' }}>{fx.source}</td>
                  <td style={{ padding: '0.75rem 0.5rem' }}>
                    <span style={{
                      padding: '0.2rem 0.5rem', borderRadius: '4px', fontSize: '0.7rem',
                      background: fx.status === 'Active' ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)',
                      color: fx.status === 'Active' ? '#34d399' : '#f87171'
                    }}>
                      {fx.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Corridor Analytics */}
        <div className="corridor-analytics-section">
          <CorridorAnalytics />
        </div>
      </div>

      {/* AI Chatbot Admin */}
      <div style={{ marginBottom: '2rem' }}>
         <ChatbotAdmin />
      </div>

      {/* Route Performance */}
      <div className="glass-panel" style={{ padding: '1.5rem', marginBottom: '2rem' }}>
        <h3 style={{ margin: 0, marginBottom: '1.5rem', fontSize: '1.2rem' }}>Route Performance Dashboard</h3>
        <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
              <th style={{ padding: '0.75rem 0.5rem', color: '#94a3b8' }}>Route Protocol</th>
              <th style={{ padding: '0.75rem 0.5rem', color: '#94a3b8' }}>Success Rate</th>
              <th style={{ padding: '0.75rem 0.5rem', color: '#94a3b8' }}>Avg Latency (seconds)</th>
              <th style={{ padding: '0.75rem 0.5rem', color: '#94a3b8' }}>Protocol Cost Fee (%)</th>
            </tr>
          </thead>
          <tbody>
            {metrics.route_performance.map((rp, idx) => (
              <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <td style={{ padding: '0.75rem 0.5rem', fontWeight: '600', color: '#a855f7' }}>{rp.route}</td>
                <td style={{ padding: '0.75rem 0.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span>{rp.success_rate}%</span>
                    <div style={{ width: '60px', height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: '3px', overflow: 'hidden' }}>
                      <div style={{ width: `${rp.success_rate}%`, height: '100%', background: rp.success_rate > 95 ? '#10b981' : '#f59e0b' }}></div>
                    </div>
                  </div>
                </td>
                <td style={{ padding: '0.75rem 0.5rem' }}>{rp.avg_latency_text}</td>
                <td style={{ padding: '0.75rem 0.5rem', color: '#f87171' }}>{rp.cost_pct}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
        {/* Treasury & Liquidity Pools */}
        <div className="glass-panel" style={{ padding: '1.5rem' }}>
          <h3 style={{ margin: 0, marginBottom: '1.5rem', fontSize: '1.2rem' }}>Treasury Liquidity Pools</h3>
          <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                <th style={{ padding: '0.75rem 0.5rem', color: '#94a3b8' }}>Currency</th>
                <th style={{ padding: '0.75rem 0.5rem', color: '#94a3b8' }}>Balance</th>
                <th style={{ padding: '0.75rem 0.5rem', color: '#94a3b8' }}>Nostro/Vostro Account</th>
                <th style={{ padding: '0.75rem 0.5rem', color: '#94a3b8' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {metrics.liquidity_pools?.map((pool, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '0.75rem 0.5rem', fontWeight: '600' }}>{pool.currency}</td>
                  <td style={{ padding: '0.75rem 0.5rem', color: '#3b82f6', fontWeight: 'bold' }}>
                    {currencyFmt(pool.balance, pool.currency)}
                  </td>
                  <td style={{ padding: '0.75rem 0.5rem', color: '#cbd5e1' }}>{pool.location}</td>
                  <td style={{ padding: '0.75rem 0.5rem' }}>
                    <span style={{
                      padding: '0.2rem 0.5rem', borderRadius: '4px', fontSize: '0.7rem',
                      background: pool.status === 'Healthy' ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)',
                      color: pool.status === 'Healthy' ? '#34d399' : '#f87171'
                    }}>
                      {pool.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* AI Fraud Alerts Queue */}
        <div className="glass-panel" style={{ padding: '1.5rem', border: '1px solid rgba(239, 68, 68, 0.2)', background: 'rgba(239, 68, 68, 0.02)' }}>
          <h3 style={{ margin: 0, marginBottom: '1.5rem', fontSize: '1.2rem', color: '#f87171' }}>AI Fraud Operations (SAR)</h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {fraudQueue.length === 0 ? (
              <div style={{ color: '#94a3b8', padding: '1rem', fontStyle: 'italic' }}>No pending alerts. Network is secure.</div>
            ) : (
              fraudQueue.map((alert, idx) => (
                <div key={alert.alert_id} style={{ background: 'rgba(0,0,0,0.2)', padding: '1rem', borderRadius: '8px', borderLeft: `4px solid ${alert.risk === 'High' ? '#ef4444' : '#f59e0b'}`, transition: 'all 0.3s ease' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>{alert.alert_id} - {alert.user}</span>
                    <span style={{ color: '#94a3b8', fontSize: '0.8rem' }}>{alert.route} | {alert.amount}</span>
                  </div>
                  <p style={{ margin: '0 0 1rem 0', fontSize: '0.85rem', color: '#cbd5e1' }}>
                    <strong>Trigger:</strong> {alert.reason}
                  </p>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button className="btn-primary" style={{ padding: '0.3rem 0.8rem', fontSize: '0.75rem', background: '#10b981' }} onClick={() => handleClearFraud(alert.alert_id)}>Approve Flow</button>
                    <button className="btn-primary" style={{ padding: '0.3rem 0.8rem', fontSize: '0.75rem', background: '#ef4444' }} onClick={() => handleClearFraud(alert.alert_id)}>Freeze Funds</button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
