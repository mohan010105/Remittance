import { useState, useEffect, useCallback } from 'react';
import { fmt, currencyFmt, routeBadgeClass } from '../utils/formatters';

export default function ReceiverDashboard() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadIncoming = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/transactions');
      if (res.ok) {
        const data = await res.json();
        // In a real app, we would filter by receiver_id
        setTransactions(data);
      }
    } catch { /* ignore */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    loadIncoming();
  }, [loadIncoming]);

  return (
    <div className="dashboard-wrapper">
      <nav className="navbar">
        <div className="navbar-brand">
          <div className="logo-icon">RA</div>
          MJM IntelliPay Receiver
        </div>
      </nav>

      <main className="main-content">
        <div className="page-header">
          <h1>📥 Incoming Transfers</h1>
          <p>Track payments headed your way</p>
        </div>

        {loading ? (
          <div className="page-loading"><div className="loader"></div>Loading incoming transfers…</div>
        ) : transactions.length === 0 ? (
          <div className="glass-panel">
            <div className="empty-state">
              <div className="empty-icon">📭</div>
              <p>No incoming transfers yet.</p>
            </div>
          </div>
        ) : (
          <div className="transaction-history-list">
            {[...transactions].reverse().map((tx) => (
              <div key={tx.id} className="transaction-status-card glass-panel">
                <div className="tx-header">
                  <span className="tx-id">REF #{tx.id}</span>
                  <span className={`status-badge ${tx.status}`}>{tx.status.replace(/_/g, ' ')}</span>
                </div>
                <div className="tx-body">
                  <div className="tx-col">
                    <div className="tx-val">{tx.sender_country} → You</div>
                    <div className="tx-sub">{new Date(tx.timestamp).toLocaleString()}</div>
                  </div>
                  <div className="tx-col">
                    <div className="tx-label">Expected Amount</div>
                    <div className="tx-val" style={{ color: 'var(--accent)' }}>{currencyFmt(tx.amount * tx.exchange_rate, 'USD')}</div>
                  </div>
                  <div className="tx-col">
                    <div className="tx-label">Status</div>
                    <div className="status-timeline">
                      {['payment_initiated', 'payment_processing', 'transfer_in_network', 'ready_for_pickup', 'completed'].map((s, idx) => {
                        const states = ['payment_initiated', 'payment_processing', 'transfer_in_network', 'ready_for_pickup', 'completed'];
                        const currentIdx = states.indexOf(tx.status);
                        const isDone = idx <= currentIdx;
                        return <div key={s} className={`timeline-dot ${isDone ? 'done' : ''}`} title={s}></div>
                      })}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
