import { currencyFmt, routeBadgeClass } from '../utils/formatters';

const STATUS_CONFIG = {
  pending:          { label: 'Pending',          color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.15)' },
  processing:       { label: 'Processing',       color: '#6366f1', bg: 'rgba(99, 102, 241, 0.15)' },
  in_network:       { label: 'In Network',       color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.15)' },
  ready_for_pickup: { label: 'Ready for Pickup', color: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.15)' },
  completed:        { label: 'Completed',        color: '#10b981', bg: 'rgba(16, 185, 129, 0.15)' },
  payment_initiated: { label: 'Initiated',       color: '#64748b', bg: 'rgba(100, 116, 139, 0.15)' },
  payment_failed:   { label: 'Failed',           color: '#ef4444', bg: 'rgba(239, 68, 68, 0.15)' },
};

const STATUS_STEPS = ['pending', 'processing', 'in_network', 'ready_for_pickup', 'completed'];

export default function TransactionCard({ tx, viewAs = 'sender' }) {
  const statusConf = STATUS_CONFIG[tx.status] || STATUS_CONFIG.pending;
  const currentStepIdx = STATUS_STEPS.indexOf(tx.status);

  return (
    <div className="tx-card glass-panel">
      {/* Card Header */}
      <div className="tx-card-header">
        <div className="tx-card-id">
          <span className="tx-hash">TX #{tx.id}</span>
          <span className="tx-date">{new Date(tx.timestamp).toLocaleDateString('en-IN', {
            day: '2-digit', month: 'short', year: 'numeric'
          })}</span>
        </div>
        <span
          className="status-pill"
          style={{ color: statusConf.color, background: statusConf.bg, border: `1px solid ${statusConf.color}30` }}
        >
          <span className="status-dot" style={{ background: statusConf.color }}></span>
          {statusConf.label}
        </span>
      </div>

      {/* Card Body */}
      <div className="tx-card-body">
        {/* Person Info */}
        <div className="tx-card-person">
          <span className="tx-card-label">
            {viewAs === 'sender' ? 'Receiver' : 'Sender'}
          </span>
          <span className="tx-card-value">
            {viewAs === 'sender'
              ? (tx.receiver_name || tx.receiver_country)
              : (tx.sender_name || tx.sender_country)
            }
          </span>
        </div>

        {/* Amount */}
        <div className="tx-card-amount">
          <span className="tx-card-label">
            {viewAs === 'sender' ? 'Amount Sent' : 'Amount Received'}
          </span>
          <span className="tx-card-value amount-value">
            {viewAs === 'sender'
              ? currencyFmt(tx.amount, tx.currency || 'INR')
              : currencyFmt(tx.amount * (tx.exchange_rate || 1), 'USD')
            }
          </span>
        </div>

        {/* Route */}
        <div className="tx-card-route">
          <span className="tx-card-label">Route</span>
          <span className={`route-badge ${routeBadgeClass(tx.selected_route)}`}>
            {tx.selected_route || 'N/A'}
          </span>
        </div>

        {/* Corridor */}
        <div className="tx-card-corridor">
          <span className="tx-card-label">Corridor</span>
          <span className="tx-card-value">
            {tx.sender_country} → {tx.receiver_country}
          </span>
        </div>

        {/* Exchange Rate */}
        <div className="tx-card-fx">
          <span className="tx-card-label">Exchange Rate</span>
          <span className="tx-card-value">{tx.exchange_rate?.toFixed(4) || '—'}</span>
        </div>

        {/* Payout/Payment Method */}
        <div className="tx-card-method">
          <span className="tx-card-label">
            {viewAs === 'sender' ? 'Payment Method' : 'Payout Preference'}
          </span>
          <span className="tx-card-value">
            {viewAs === 'sender' ? (tx.payment_method || 'UPI') : (
              <select 
                className="form-control" 
                style={{ marginTop: '0.25rem', padding: '0.25rem 0.5rem', fontSize: '0.85rem', width: 'auto', display: 'inline-block' }}
                defaultValue={tx.payout_method?.toLowerCase() || 'netbanking'}
                onChange={(e) => {
                  // Mocks the backend payout preference update
                  alert(`Payout preference dynamically updated to ${e.target.value}. Delivery tracking activated.`);
                  if (e.target.value === 'stripe crypto') {
                    alert('Connecting to Stripe Blockchain Integration (USDC)...');
                  }
                }}
              >
                <option value="netbanking">Netbanking</option>
                <option value="neft">NEFT/RTGS</option>
                <option value="mobile wallet">Mobile Wallet (UPI/PayTM)</option>
                <option value="cash agent">Cash Agent Pickup</option>
                <option value="blockchain crypto">Blockchain Payout (USDC)</option>
              </select>
            )}
          </span>
        </div>
      </div>

      {/* Status Timeline */}
      <div className="tx-card-timeline">
        <span className="tx-card-label">Progress</span>
        <div className="timeline-track">
          {STATUS_STEPS.map((step, idx) => {
            const isDone = idx <= currentStepIdx && currentStepIdx >= 0;
            const isCurrent = idx === currentStepIdx;
            return (
              <div key={step} className="timeline-step">
                <div
                  className={`timeline-node ${isDone ? 'done' : ''} ${isCurrent ? 'current' : ''}`}
                  title={STATUS_CONFIG[step]?.label || step}
                >
                  {isDone && '✓'}
                </div>
                {idx < STATUS_STEPS.length - 1 && (
                  <div className={`timeline-connector ${isDone && idx < currentStepIdx ? 'done' : ''}`}></div>
                )}
              </div>
            );
          })}
        </div>
        <div className="timeline-labels">
          {STATUS_STEPS.map((step) => (
            <span key={step} className="timeline-step-label">
              {STATUS_CONFIG[step]?.label || step}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
