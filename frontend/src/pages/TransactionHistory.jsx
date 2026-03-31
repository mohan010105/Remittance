import { useState, useEffect, useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import TransactionCard from '../components/TransactionCard';

export default function TransactionHistory() {
  const { user } = useOutletContext();
  const [sentTx, setSentTx] = useState([]);
  const [receivedTx, setReceivedTx] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('all'); // 'all', 'sent', 'received'

  const loadAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [sentRes, receivedRes] = await Promise.all([
        fetch(`/transactions?sender_id=${user.id}`),
        fetch(`/transactions?receiver_id=${user.id}`),
      ]);
      if (sentRes.ok) setSentTx(await sentRes.json());
      if (receivedRes.ok) setReceivedTx(await receivedRes.json());
    } catch (err) {
      console.error('Failed to load history:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadAll();
    const interval = setInterval(loadAll, 5000);
    return () => clearInterval(interval);
  }, [loadAll]);

  // Merge and sort by timestamp
  const allTx = [
    ...sentTx.map(tx => ({ ...tx, _view: 'sender' })),
    ...receivedTx.map(tx => ({ ...tx, _view: 'receiver' })),
  ];

  // Deduplicate by ID (in case user sent to themselves)
  const uniqueTx = [...new Map(allTx.map(tx => [tx.id, tx])).values()];
  const sorted = uniqueTx.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  const displayTx = viewMode === 'sent'
    ? sentTx.map(tx => ({ ...tx, _view: 'sender' })).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    : viewMode === 'received'
    ? receivedTx.map(tx => ({ ...tx, _view: 'receiver' })).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    : sorted;

  return (
    <div className="page-section">
      <div className="page-header">
        <h1>📋 Transaction History</h1>
        <p>Complete overview of all your transactions</p>
      </div>

      {/* View Toggle */}
      <div className="filter-tabs">
        <button className={`filter-tab ${viewMode === 'all' ? 'active' : ''}`} onClick={() => setViewMode('all')}>
          All ({uniqueTx.length})
        </button>
        <button className={`filter-tab ${viewMode === 'sent' ? 'active' : ''}`} onClick={() => setViewMode('sent')}>
          Sent ({sentTx.length})
        </button>
        <button className={`filter-tab ${viewMode === 'received' ? 'active' : ''}`} onClick={() => setViewMode('received')}>
          Received ({receivedTx.length})
        </button>
      </div>

      {loading ? (
        <div className="page-loading">
          <div className="loader"></div>
          Loading transaction history…
        </div>
      ) : displayTx.length === 0 ? (
        <div className="glass-panel">
          <div className="empty-state">
            <div className="empty-icon">📭</div>
            <p>No transactions found.</p>
          </div>
        </div>
      ) : (
        <div className="tx-card-list">
          {displayTx.map((tx) => (
            <div key={`${tx._view}-${tx.id}`} className="history-card-wrapper">
              <span className={`direction-badge ${tx._view}`}>
                {tx._view === 'sender' ? '↗ Sent' : '↙ Received'}
              </span>
              <TransactionCard tx={tx} viewAs={tx._view} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
