import React, { useState, useEffect } from 'react';

const CorridorAnalytics = () => {
  const [corridors, setCorridors] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCorridorAnalytics();
  }, []);

  const fetchCorridorAnalytics = async () => {
    try {
      const res = await fetch('/corridor-analytics');
      if (res.ok) {
        const data = await res.json();
        setCorridors(data);
      }
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  const maxVolume = Math.max(...corridors.map(c => c.total_volume), 1);

  return (
    <div className="corridor-analytics-container glass-panel">
      <h2>📊 Top 5 Remittance Corridors</h2>
      {loading ? (
        <div className="loading">Analyzing transfer volumes...</div>
      ) : corridors.length === 0 ? (
        <div className="empty">No transaction data available yet.</div>
      ) : (
        <div className="corridor-list">
          {corridors.slice(0, 5).map((c, i) => {
            const percentage = (c.total_volume / maxVolume) * 100;
            return (
              <div key={i} className="corridor-item">
                <div className="corridor-info">
                  <span className="corridor-label">{c.sender_country} → {c.receiver_country}</span>
                  <span className="corridor-val">₹{new Intl.NumberFormat().format(c.total_volume)} vol.</span>
                </div>
                <div className="bar-container">
                  <div className="bar" style={{ width: `${percentage}%` }}></div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <style dangerouslySetInnerHTML={{ __html: `
        .corridor-analytics-container {
          padding: 2rem;
          margin-top: 1.5rem;
          background: rgba(255, 255, 255, 0.05);
          border-radius: 12px;
          border: 1px solid rgba(255, 255, 255, 0.1);
        }
        .corridor-analytics-container h2 {
          margin-bottom: 1.5rem;
          font-size: 1.25rem;
          color: #a5b4fc;
        }
        .corridor-list {
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
        }
        .corridor-item {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }
        .corridor-info {
          display: flex;
          justify-content: space-between;
          font-size: 0.9rem;
          color: #e2e8f0;
        }
        .corridor-label {
          font-weight: 600;
        }
        .bar-container {
          height: 8px;
          background: rgba(255, 255, 255, 0.05);
          border-radius: 4px;
          overflow: hidden;
        }
        .bar {
          height: 100%;
          background: linear-gradient(90deg, #6366f1, #a855f7);
          border-radius: 4px;
          transition: width 1s ease-out;
        }
        .loading, .empty {
          text-align: center;
          padding: 2rem;
          color: #94a3b8;
          font-style: italic;
        }
      `}} />
    </div>
  );
};

export default CorridorAnalytics;
