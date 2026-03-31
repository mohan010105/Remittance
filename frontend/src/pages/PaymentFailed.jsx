import { useSearchParams, useNavigate } from 'react-router-dom';

export default function PaymentFailed() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const reason = searchParams.get('reason') || 'unknown';

  const errorMessages = {
    cancelled: 'You cancelled the payment process.',
    insufficient_balance: 'Insufficient Wallet Balance to complete this transfer.',
    invalid_card: 'Invalid Card Details. Please check and try again.',
    invalid_upi: 'Invalid UPI ID. Please verify and try again.',
    razorpay_error: 'Razorpay Payment Failed. Please try again or use a different method.',
    network_error: 'Network error during payment processing. Please try again.',
    unknown: 'An unexpected error occurred during payment.',
  };

  const message = errorMessages[reason] || errorMessages.unknown;

  return (
    <div className="payment-result-page">
      <div className="payment-result-card glass-panel error-card">
        <div className="result-content">
          <div className="result-icon error-icon-large">
            <div className="error-x-circle">
              <svg viewBox="0 0 52 52">
                <circle cx="26" cy="26" r="25" fill="none" stroke="#ef4444" strokeWidth="2"/>
                <path d="M16 16 L36 36 M36 16 L16 36" stroke="#ef4444" strokeWidth="2.5" strokeLinecap="round"/>
              </svg>
            </div>
          </div>
          
          <h2>Payment Failed</h2>
          <p className="result-desc">{message}</p>

          <div className="result-meta">
            <div className="meta-row">
              <span>Error Code</span>
              <span className="meta-value error-code">{reason.toUpperCase()}</span>
            </div>
          </div>

          <div className="result-actions">
            <button className="btn-primary" onClick={() => navigate('/sender')}>
              Try Again
            </button>
            <button
              className="btn-secondary"
              onClick={() => navigate('/sender')}
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
