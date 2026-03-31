import React from 'react';

const FeeBreakdownCard = ({ breakdown }) => {
  if (!breakdown) return null;

  const {
    transfer_amount,
    route_fee,
    speed_fee,
    payout_fee,
    payment_method_fee,
    total_amount
  } = breakdown;

  const currencyFmt = (val) => new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR'
  }).format(val);

  return (
    <div className="fee-breakdown-card glass-panel">
      <h3>🔍 Transparent Charge Breakdown</h3>
      <div className="fee-list">
        <div className="fee-item">
          <span>Transfer Amount</span>
          <span>{currencyFmt(transfer_amount)}</span>
        </div>
        <div className="fee-item">
          <span>Route Fee</span>
          <span>{currencyFmt(route_fee)}</span>
        </div>
        <div className="fee-item">
          <span>Speed Fee</span>
          <span>{currencyFmt(speed_fee)}</span>
        </div>
        <div className="fee-item">
          <span>Payout Fee</span>
          <span>{currencyFmt(payout_fee)}</span>
        </div>
        <div className="fee-item">
          <span>Payment Method Fee</span>
          <span>{currencyFmt(payment_method_fee)}</span>
        </div>
        <hr />
        <div className="fee-item total">
          <span>Total Amount</span>
          <span>{currencyFmt(total_amount)}</span>
        </div>
      </div>
      <style dangerouslySetInnerHTML={{ __html: `
        .fee-breakdown-card {
          padding: 1.5rem;
          margin-top: 1rem;
          background: rgba(255, 255, 255, 0.05);
          border-radius: 12px;
          border: 1px solid rgba(255, 255, 255, 0.1);
        }
        .fee-breakdown-card h3 {
          margin-bottom: 1rem;
          font-size: 1.1rem;
          color: #a5b4fc;
        }
        .fee-list {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }
        .fee-item {
          display: flex;
          justify-content: space-between;
          font-size: 0.95rem;
          color: #e2e8f0;
        }
        .fee-item.total {
          font-weight: 700;
          font-size: 1.1rem;
          color: #fff;
        }
        .fee-list hr {
          border: none;
          border-top: 1px solid rgba(255, 255, 255, 0.1);
          margin: 0.5rem 0;
        }
      `}} />
    </div>
  );
};

export default FeeBreakdownCard;
