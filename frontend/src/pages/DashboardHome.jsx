import { useState, useEffect, useCallback } from 'react';
import { useOutletContext, useNavigate } from 'react-router-dom';
import { currencyFmt } from '../utils/formatters';
import TransferTracking from '../components/TransferTracking';

export default function DashboardHome() {
  const { user, userName, userRole } = useOutletContext();
  const navigate = useNavigate();
  const [sentTx, setSentTx] = useState([]);
  const [receivedTx, setReceivedTx] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    if (!user) return;
    try {
      const [sentRes, receivedRes, analyticsRes] = await Promise.all([
        fetch(`/transactions?sender_id=${user.id}`),
        fetch(`/transactions?receiver_id=${user.id}`),
        fetch('/analytics'),
      ]);
      if (sentRes.ok) setSentTx(await sentRes.json());
      if (receivedRes.ok) setReceivedTx(await receivedRes.json());
      if (analyticsRes.ok) setAnalytics(await analyticsRes.json());
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 5000);
    return () => clearInterval(interval);
  }, [loadData]);

  const pendingSent = sentTx.filter(tx => ['pending', 'processing'].includes(tx.status));
  const pendingReceived = receivedTx.filter(tx => ['pending', 'processing'].includes(tx.status));
  const completedSent = sentTx.filter(tx => tx.status === 'completed');
  const completedReceived = receivedTx.filter(tx => tx.status === 'completed');

  const totalSentAmount = sentTx.reduce((sum, tx) => sum + (tx.amount || 0), 0);
  const totalReceivedAmount = receivedTx.reduce((sum, tx) => sum + (tx.amount * (tx.exchange_rate || 1) || 0), 0);

  if (loading) {
    return (
      <div className="page-loading">
        <div className="loader"></div>
        Loading dashboard…
      </div>
    );
  }

  return (
    <div className="page-section">
      {/* Overview Stats */}
      <div className="dashboard-stats-grid">
        <div className="dash-stat-card" onClick={() => navigate('/dashboard/send')}>
          <div className="dash-stat-icon sent">💸</div>
          <div className="dash-stat-info">
            <span className="dash-stat-number">{sentTx.length}</span>
            <span className="dash-stat-label">Sent Transactions</span>
          </div>
        </div>
        <div className="dash-stat-card" onClick={() => navigate('/dashboard/received')}>
          <div className="dash-stat-icon received">📥</div>
          <div className="dash-stat-info">
            <span className="dash-stat-number">{receivedTx.length}</span>
            <span className="dash-stat-label">Received Transactions</span>
          </div>
        </div>
        <div className="dash-stat-card">
          <div className="dash-stat-icon pending-icon">⏳</div>
          <div className="dash-stat-info">
            <span className="dash-stat-number">{pendingSent.length + pendingReceived.length}</span>
            <span className="dash-stat-label">Pending</span>
          </div>
        </div>
        <div className="dash-stat-card">
          <div className="dash-stat-icon total-icon">💰</div>
          <div className="dash-stat-info">
            <span className="dash-stat-number">{currencyFmt(totalSentAmount)}</span>
            <span className="dash-stat-label">Total Sent Volume</span>
          </div>
        </div>
      </div>

      {/* Active Transfer Tracking (if any pending) */}
      {pendingSent.length > 0 && (
        <div className="active-tracking-section" style={{ marginBottom: '2rem' }}>
          <TransferTracking transferId={pendingSent[0].id} />
        </div>
      )}

      {/* Recent Activity */}
      <div className="dashboard-columns">
        {/* Pending Section */}
        <div className="dash-section">
          <div className="dash-section-header">
            <h3>⏳ Pending Transfers</h3>
            <span className="dash-section-count">{pendingSent.length + pendingReceived.length}</span>
          </div>
          {(pendingSent.length + pendingReceived.length) === 0 ? (
            <div className="glass-panel mini-empty">
              <p>No pending transfers</p>
            </div>
          ) : (
            <div className="pending-list">
              {[...pendingSent.map(tx => ({...tx, _dir: 'sent'})), ...pendingReceived.map(tx => ({...tx, _dir: 'received'}))]
                .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
                .slice(0, 5)
                .map((tx) => (
                  <div key={tx.id} className="pending-item glass-panel">
                    <div className="pending-item-top">
                      <span className={`direction-tag ${tx._dir}`}>
                        {tx._dir === 'sent' ? '↗ Sent' : '↙ Incoming'}
                      </span>
                      <span className="pending-status">{tx.status}</span>
                    </div>
                    <div className="pending-item-body">
                      <span className="pending-person">
                        {tx._dir === 'sent' ? `To: ${tx.receiver_name || tx.receiver_country}` : `From: ${tx.sender_name || tx.sender_country}`}
                      </span>
                      <span className="pending-amount">{currencyFmt(tx.amount, tx.currency || 'INR')}</span>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>

        {/* Recent Completed */}
        <div className="dash-section">
          <div className="dash-section-header">
            <h3>✅ Recent Completed</h3>
            <span className="dash-section-count">{completedSent.length + completedReceived.length}</span>
          </div>
          {(completedSent.length + completedReceived.length) === 0 ? (
            <div className="glass-panel mini-empty">
              <p>No completed transfers yet</p>
            </div>
          ) : (
            <div className="pending-list">
              {[...completedSent.map(tx => ({...tx, _dir: 'sent'})), ...completedReceived.map(tx => ({...tx, _dir: 'received'}))]
                .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
                .slice(0, 5)
                .map((tx) => (
                  <div key={tx.id} className="pending-item glass-panel completed-item">
                    <div className="pending-item-top">
                      <span className={`direction-tag ${tx._dir}`}>
                        {tx._dir === 'sent' ? '↗ Sent' : '↙ Received'}
                      </span>
                      <span className="completed-date">
                        {new Date(tx.timestamp).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                      </span>
                    </div>
                    <div className="pending-item-body">
                      <span className="pending-person">
                        {tx._dir === 'sent' ? `To: ${tx.receiver_name || tx.receiver_country}` : `From: ${tx.sender_name || tx.sender_country}`}
                      </span>
                      <span className="pending-amount success-amount">{currencyFmt(tx.amount, tx.currency || 'INR')}</span>
                    </div>
                    <div className="completed-meta">
                      <span>{tx.selected_route}</span>
                      <span>{tx.payment_method || tx.payout_method}</span>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="quick-actions">
        <button className="action-card" onClick={() => navigate('/dashboard/new-transfer')}>
          <span className="action-icon">🚀</span>
          <span className="action-label">New Transfer</span>
        </button>
        <button className="action-card" onClick={() => navigate('/dashboard/send')}>
          <span className="action-icon">💸</span>
          <span className="action-label">Sent History</span>
        </button>
        <button className="action-card" onClick={() => navigate('/dashboard/received')}>
          <span className="action-icon">📥</span>
          <span className="action-label">Received</span>
        </button>
        <button className="action-card" onClick={() => navigate('/dashboard/history')}>
          <span className="action-icon">📋</span>
          <span className="action-label">Full History</span>
        </button>
      </div>
    </div>
  );
}
