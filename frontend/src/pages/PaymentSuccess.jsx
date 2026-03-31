import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';

export default function PaymentSuccess() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [verifying, setVerifying] = useState(true);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const sessionId = searchParams.get('session_id');
  const txId = searchParams.get('transaction_id');
  const method = searchParams.get('method') || 'card';

  useEffect(() => {
    const verify = async () => {
      if (method === 'upi' || method === 'wallet') {
        // These methods are already verified server-side
        setResult({
          success: true,
          transaction_id: txId,
          message: `${method.toUpperCase()} payment verified`,
        });
        setVerifying(false);
        return;
      }

      if (!sessionId) {
        setError('No session ID found');
        setVerifying(false);
        return;
      }

      try {
        const res = await fetch('/payment/verify-session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ session_id: sessionId }),
        });
        const data = await res.json();
        if (data.success) {
          setResult(data);
        } else {
          setError(data.message || 'Payment verification failed');
        }
      } catch (err) {
        setError('Could not verify payment');
      } finally {
        setVerifying(false);
      }
    };

    verify();
  }, [sessionId, txId, method]);

  return (
    <div className="payment-result-page">
      <div className="payment-result-card glass-panel success-card">
        {verifying ? (
          <div className="result-loading">
            <div className="result-spinner"></div>
            <h2>Verifying Payment...</h2>
            <p>Please wait while we confirm your transaction</p>
          </div>
        ) : error ? (
          <div className="result-content">
            <div className="result-icon error-icon-large">❌</div>
            <h2>Verification Failed</h2>
            <p className="result-desc">{error}</p>
            <button className="btn-primary" onClick={() => navigate('/sender')}>
              Back to Dashboard
            </button>
          </div>
        ) : (
          <div className="result-content">
            <div className="result-icon success-icon-large">
              <div className="checkmark-circle">
                <svg viewBox="0 0 52 52">
                  <circle className="checkmark-circle-bg" cx="26" cy="26" r="25" fill="none"/>
                  <path className="checkmark-check" fill="none" d="M14.1 27.2l7.1 7.2 16.7-16.8"/>
                </svg>
              </div>
            </div>
            <h2>Payment Successful! 🎉</h2>
            <p className="result-desc">Your transfer has been initiated and is being processed.</p>
            
            {result?.transaction_id && (
              <div className="result-meta">
                <div className="meta-row">
                  <span>Transaction ID</span>
                  <span className="meta-value">#{result.transaction_id}</span>
                </div>
                <div className="meta-row">
                  <span>Status</span>
                  <span className="meta-value status-success">✓ Confirmed</span>
                </div>
              </div>
            )}

            <div className="result-actions">
              <button className="btn-primary" onClick={() => navigate('/sender')}>
                Go to Dashboard
              </button>
              <button
                className="btn-secondary"
                onClick={() => navigate('/sender', { state: { tab: 'transactions' } })}
              >
                View Transactions
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
