import { useState, useEffect, useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import TransactionCard from '../components/TransactionCard';

export default function SendTransactions() {
  const { user } = useOutletContext();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  const loadTransactions = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetch(`/transactions?sender_id=${user.id}`);
      if (res.ok) {
        const data = await res.json();
        setTransactions(data);
      }
    } catch (err) {
      console.error('Failed to load send transactions:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  // Initial load + polling every 5 seconds
  useEffect(() => {
    loadTransactions();
    const interval = setInterval(loadTransactions, 5000);
    return () => clearInterval(interval);
  }, [loadTransactions]);

  const filteredTx = filter === 'all'
    ? transactions
    : transactions.filter(tx => tx.status === filter);

  const pendingCount = transactions.filter(tx => ['pending', 'processing'].includes(tx.status)).length;
  const completedCount = transactions.filter(tx => tx.status === 'completed').length;

  return (
    <div className="page-section">
      <div className="page-header">
        <h1>💸 Sent Transactions</h1>
        <p>Track all transfers you've initiated</p>
      </div>

      {/* Quick Stats */}
      <div className="quick-stats">
        <div className="quick-stat-card">
          <span className="quick-stat-number">{transactions.length}</span>
          <span className="quick-stat-label">Total Sent</span>
        </div>
        <div className="quick-stat-card pending">
          <span className="quick-stat-number">{pendingCount}</span>
          <span className="quick-stat-label">In Progress</span>
        </div>
        <div className="quick-stat-card success">
          <span className="quick-stat-number">{completedCount}</span>
          <span className="quick-stat-label">Completed</span>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="filter-tabs">
        {['all', 'pending', 'processing', 'in_network', 'ready_for_pickup', 'completed'].map((f) => (
          <button
            key={f}
            className={`filter-tab ${filter === f ? 'active' : ''}`}
            onClick={() => setFilter(f)}
          >
            {f === 'all' ? 'All' : f.replace(/_/g, ' ')}
          </button>
        ))}
      </div>

      {/* Transaction List */}
      {loading ? (
        <div className="page-loading">
          <div className="loader"></div>
          Loading your sent transactions…
        </div>
      ) : filteredTx.length === 0 ? (
        <div className="glass-panel">
          <div className="empty-state">
            <div className="empty-icon">📭</div>
            <p>{filter === 'all' ? "You haven't sent any transfers yet." : `No ${filter.replace(/_/g, ' ')} transactions.`}</p>
          </div>
        </div>
      ) : (
        <div className="tx-card-list">
          {[...filteredTx].reverse().map((tx) => (
            <TransactionCard key={tx.id} tx={tx} viewAs="sender" />
          ))}
        </div>
      )}
    </div>
  );
}
