import React, { useState, useEffect } from 'react';

const TransferTracking = ({ transferId }) => {
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (transferId) {
      fetchStatus();
      const interval = setInterval(fetchStatus, 5000);
      return () => clearInterval(interval);
    }
  }, [transferId]);

  const fetchStatus = async () => {
    try {
      const res = await fetch(`/transfer-status/${transferId}`);
      if (res.ok) {
        const data = await res.json();
        setStatus(data);
      }
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  if (loading) return <div className="loading-status">📡 Fetching real-time transfer status...</div>;
  if (!status) return <div className="error-status">Transfer status not found.</div>;

  return (
    <div className="transfer-tracking-card glass-panel">
      <h3>🚀 Real-Time Transfer Tracking — TX #{transferId}</h3>
      <p className="tracking-desc">Current progress for your cross-border transfer</p>
      
      <div className="status-timeline">
        {status.stages.map((stage, idx) => (
          <div key={stage.id} className={`status-stage ${stage.completed ? 'completed' : ''} ${status.current_stage === stage.id ? 'active' : ''}`}>
            <div className="stage-marker">
              {stage.completed ? '✓' : stage.id}
            </div>
            <div className="stage-content">
              <span className="stage-name">{stage.name}</span>
              {status.current_stage === stage.id && <span className="stage-pulse"></span>}
            </div>
            {idx < status.stages.length - 1 && (
              <div className={`stage-connector ${stage.completed && status.stages[idx+1].completed ? 'completed' : ''}`}></div>
            )}
          </div>
        ))}
      </div>

      <div className="tracking-details">
        <div className="detail-row">
          <span>Amount</span>
          <span>{status.details.amount} {status.details.currency}</span>
        </div>
        <div className="detail-row">
          <span>Route</span>
          <span>{status.details.selected_route}</span>
        </div>
        <div className="detail-row">
          <span>Estimated Delivery</span>
          <span>{status.details.transfer_time}</span>
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .transfer-tracking-card {
          padding: 2rem;
          margin-top: 1.5rem;
          background: rgba(255, 255, 255, 0.05);
          border-radius: 12px;
          border: 1px solid rgba(255, 255, 255, 0.1);
        }
        .transfer-tracking-card h3 {
          margin-bottom: 0.5rem;
          font-size: 1.25rem;
          color: #a5b4fc;
        }
        .tracking-desc {
          font-size: 0.9rem;
          color: #94a3b8;
          margin-bottom: 2rem;
        }
        .status-timeline {
          display: flex;
          justify-content: space-between;
          margin-bottom: 2.5rem;
          position: relative;
          padding: 0 1rem;
        }
        .status-stage {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.75rem;
          flex: 1;
          position: relative;
          z-index: 10;
        }
        .stage-marker {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: #334155;
          color: #cbd5e1;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          font-size: 0.85rem;
          border: 2px solid rgba(255, 255, 255, 0.05);
          transition: all 0.3s ease;
        }
        .status-stage.completed .stage-marker {
          background: #10b981;
          color: white;
          border-color: #10b981;
        }
        .status-stage.active .stage-marker {
          border-color: #6366f1;
          box-shadow: 0 0 15px rgba(99, 102, 241, 0.4);
          transform: scale(1.1);
        }
        .stage-content {
          text-align: center;
          font-size: 0.8rem;
          font-weight: 600;
          color: #94a3b8;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0.25rem;
        }
        .status-stage.completed .stage-name, .status-stage.active .stage-name {
          color: #e2e8f0;
        }
        .stage-pulse {
          width: 6px;
          height: 6px;
          background: #6366f1;
          border-radius: 50%;
          animation: pulse 1.5s infinite;
        }
        .stage-connector {
          position: absolute;
          top: 16px;
          left: 50%;
          width: 100%;
          height: 2px;
          background: #334155;
          z-index: -1;
        }
        .stage-connector.completed {
          background: #10b981;
        }
        .tracking-details {
          padding-top: 1.5rem;
          border-top: 1px solid rgba(255, 255, 255, 0.05);
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }
        .detail-row {
          display: flex;
          justify-content: space-between;
          font-size: 0.9rem;
          color: #e2e8f0;
        }
        .detail-row span:first-child {
          color: #94a3b8;
        }
        @keyframes pulse {
          0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(99, 102, 241, 0.7); }
          70% { transform: scale(1); box-shadow: 0 0 0 10px rgba(99, 102, 241, 0); }
          100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(99, 102, 241, 0); }
        }
        .loading-status, .error-status { text-align: center; padding: 2rem; color: #94a3b8; }
      `}} />
    </div>
  );
};

export default TransferTracking;
