import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../services/supabaseClient';
import CountrySearch from '../components/CountrySearch';
import PaymentForm from '../components/PaymentForm';
import { fmt, currencyFmt, routeBadgeClass } from '../utils/formatters';

/* ──────────────────────── Transfer Page ──────────────────────── */

function TransferPage({ onTransferComplete }) {
  const [senderCountry, setSenderCountry] = useState({ country_name: 'India', country_code: 'IN', currency: 'INR', flag: '🇮🇳' });
  const [receiverCountry, setReceiverCountry] = useState({ country_name: 'United States', country_code: 'US', currency: 'USD', flag: '🇺🇸' });
  const [amount, setAmount] = useState('1000');
  const [speed, setSpeed] = useState('economy');
  const [payoutMethod, setPayoutMethod] = useState('bank deposit');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const [selectedRoute, setSelectedRoute] = useState(null);
  const [chargeBreakdown, setChargeBreakdown] = useState(null);

  // Payment flow state
  const [paymentStep, setPaymentStep] = useState('idle'); // idle | paying | success | error
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState(null);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [isPaymentValid, setIsPaymentValid] = useState(false);
  
  // Shared payment values to persist between preview and final step
  const [paymentValues, setPaymentValues] = useState({
    cardNumber: '', expiry: '', cvv: '', cardholderName: '',
    senderUpi: '', receiverUpi: '', bankName: ''
  });
  
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });
  }, []);

  // Wallet state
  const [walletBalance, setWalletBalance] = useState(5000);
  const [walletCurrency, setWalletCurrency] = useState('INR');

  // Fetch wallet balance on mount and when payment method changes to wallet
  useEffect(() => {
    if (paymentMethod.toLowerCase() === 'wallet') {
      fetchWalletBalance();
    }
  }, [paymentMethod]);

  const fetchWalletBalance = async () => {
    try {
      const res = await fetch('/payment/wallet/default');
      if (res.ok) {
        const data = await res.json();
        setWalletBalance(data.wallet_balance);
        setWalletCurrency(data.currency);
      }
    } catch (e) {
      console.error('Failed to fetch wallet balance:', e);
    }
  };

  const findRoutes = async (e) => {
    e.preventDefault();
    setLoading(true); setError(null); setResult(null);
    setPaymentStep('idle'); setPaymentError(null); setPaymentSuccess(false);
    try {
      const amt = parseFloat(amount);
      if (isNaN(amt) || amt <= 0) throw new Error('Enter a valid amount.');
      
      const res = await fetch('/routes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sender_country: senderCountry.country_name,
          receiver_country: receiverCountry.country_name,
          amount: amt,
          receiver_currency: receiverCountry.currency,
          transfer_speed: speed,
          payout_method: payoutMethod,
          payment_method: paymentMethod
        }),
      });
      
      if (!res.ok) throw new Error('Failed to fetch routes');
      const data = await res.json();
      setResult(data);
      
      // Auto-select best route
      const best = data.routes.find(r => r.route_name === data.best_route) || data.routes[0];
      handleRouteChange(best);
      
    } catch (err) { setError(err.message); } finally { setLoading(false); }
  };

  const handleRouteChange = async (route) => {
    setSelectedRoute(route);
    const f = route.fees;
    setChargeBreakdown({
      amount_sent: parseFloat(amount),
      exchange_rate: route.exchange_rate,
      receiver_amount: (parseFloat(amount) - f.total_fee) * route.exchange_rate,
      route_fee: f.route_fee,
      speed_fee: f.speed_fee,
      payout_fee: f.payout_fee,
      payment_gateway_fee: f.payment_gateway_fee,
      total_fee: f.total_fee
    });
  };

  // ──── Payment Handler (gate before transfer) ──── //
  const handlePaymentSubmit = async (paymentData) => {
    setPaymentProcessing(true);
    setPaymentError(null);
    setPaymentSuccess(false);
    setPaymentStep('paying');

    try {
      const method = paymentData.method;
      const transferContext = {
        amount: chargeBreakdown.amount_sent,
        currency: senderCountry.currency,
        sender_country: senderCountry.country_name,
        receiver_country: receiverCountry.country_name,
        route: selectedRoute.route_name,
        transfer_speed: speed,
        payout_method: payoutMethod,
        exchange_rate: selectedRoute.exchange_rate,
      };

      if (method === 'credit card' || method === 'debit card' || method === 'net banking') {
        const orderRes = await fetch('/payment/create-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(transferContext),
        });
        const orderData = await orderRes.json();
        if (!orderRes.ok) throw new Error(orderData.detail || 'Order creation failed');

        const options = {
          key: orderData.key,
          amount: orderData.amount,
          currency: orderData.currency,
          name: "MJM IntelliPay",
          description: "Cross-border transfer",
          order_id: orderData.order_id,
          handler: async function (response) {
            try {
              setPaymentStep('verifying');
              const verifyRes = await fetch('/payment/verify-payment', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                  ...transferContext,
                  payment_method: method
                }),
              });
              const verifyData = await verifyRes.json();
              if (verifyRes.ok) {
                setPaymentSuccess(true);
                setPaymentStep('success');
                setTimeout(() => {
                  setResult(null);
                  setSelectedRoute(null);
                  setPaymentStep('idle');
                  setPaymentSuccess(false);
                  if (onTransferComplete) onTransferComplete();
                }, 2000);
              } else {
                throw new Error(verifyData.detail || 'Payment verification failed');
              }
            } catch (err) {
              setPaymentError(err.message);
              setPaymentStep('idle');
            } finally {
              setPaymentProcessing(false);
            }
          },
          prefill: {
            name: user?.full_name || "Sender",
            email: user?.email || "",
          },
          theme: { color: "#0f62fe" },
          modal: {
            ondismiss: function() {
              setPaymentProcessing(false);
              setPaymentStep('idle');
            }
          }
        };

        const rzp = new window.Razorpay(options);
        rzp.open();
        return;
      } else if (method === 'upi') {
        const res = await fetch('/payment/process-upi', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            upi_id: paymentData.receiverUpi, 
            sender_upi: paymentData.senderUpi,
            ...transferContext 
          }),
        });
        if (!res.ok) { const err = await res.json(); throw new Error(err.detail || 'UPI payment failed'); }
        setPaymentSuccess(true); setPaymentStep('success');
        setTimeout(() => { 
          setResult(null); 
          setSelectedRoute(null); 
          setChargeBreakdown(null); 
          setPaymentStep('idle'); 
          setPaymentSuccess(false); 
          if (onTransferComplete) onTransferComplete(); 
        }, 2000);
      } else if (method === 'wallet') {
        const res = await fetch('/payment/process-wallet', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ user_id: 'default', ...transferContext }),
        });
        if (!res.ok) { const err = await res.json(); throw new Error(err.detail || 'Wallet payment failed'); }
        const data = await res.json();
        setWalletBalance(data.new_balance); setPaymentSuccess(true); setPaymentStep('success');
        setTimeout(() => { 
          setResult(null); 
          setSelectedRoute(null); 
          setChargeBreakdown(null); 
          setPaymentStep('idle'); 
          setPaymentSuccess(false); 
          if (onTransferComplete) onTransferComplete(); 
        }, 2000);
      }
    } catch (err) {
      setPaymentError(err.message);
      setPaymentStep('error');
    } finally {
      // For card/netbanking, processing is finished in the handler or dismiss
      if (paymentData.method !== 'credit card' && paymentData.method !== 'debit card' && paymentData.method !== 'net banking') {
        setPaymentProcessing(false);
      }
    }
  };

  const initiatePayment = () => {
    setPaymentStep('paying');
    setPaymentError(null);
    setPaymentSuccess(false);
  };

  return (
    <>
      <div className="page-header">
        <h1>💸 Send Money</h1>
        <p>Real-time routes, transparent fees, and instant global transfers</p>
      </div>

      <div className="transfer-layout">
        {/* ─── Left Panel: Transfer Form ─── */}
        <div className="glass-panel">
          {error && <div className="error-message">{error}</div>}
          <form onSubmit={findRoutes}>
            <CountrySearch 
              label="Sender Country" 
              value={`${senderCountry.flag || ''} ${senderCountry.country_name} — ${senderCountry.currency}`} 
              onChange={setSenderCountry} 
              placeholder="Search sender country..." 
            />
            <CountrySearch 
              label="Receiver Country" 
              value={`${receiverCountry.flag || ''} ${receiverCountry.country_name} — ${receiverCountry.currency}`} 
              onChange={setReceiverCountry} 
              placeholder="Search receiver country..." 
            />
            
            <div className="form-group">
              <label>Transfer Amount ({senderCountry.currency})</label>
              <input type="number" className="form-control" value={amount} onChange={(e) => setAmount(e.target.value)} required min="1" step="any" />
            </div>

            <div className="form-group">
              <label>Transfer Speed</label>
              <select className="form-control" value={speed} onChange={(e) => setSpeed(e.target.value)}>
                <option value="economy">Economy (1-2 Days)</option>
                <option value="fast">Fast (4-12 Hours)</option>
                <option value="instant">Instant (Minutes)</option>
              </select>
            </div>

            <div className="form-group">
              <label>Payout Method</label>
              <select className="form-control" value={payoutMethod} onChange={(e) => setPayoutMethod(e.target.value)}>
                <option value="bank deposit">Bank Deposit</option>
                <option value="mobile wallet">Mobile Wallet</option>
                <option value="cash agent">Cash Agent</option>
                <option value="post office pickup">Post Office Pickup</option>
              </select>
            </div>

            <div className="form-group" style={{ position: 'relative' }}>
              <label>Payment Method</label>
              {!user && (
                  <div className="auth-gate-overlay">
                      <button type="button" className="btn-secondary btn-sm" onClick={() => navigate('/login')}>
                          🔒 Login to Select Payment
                      </button>
                  </div>
              )}
              <div className={`payment-method-selector grid ${!user ? 'blurred' : ''}`}>
                {[
                  { value: 'UPI', icon: '📱', label: 'UPI' },
                  { value: 'credit card', icon: '💳', label: 'Credit Card' },
                  { value: 'debit card', icon: '💳', label: 'Debit Card' },
                  { value: 'wallet', icon: '👛', label: 'Wallet' },
                  { value: 'net banking', icon: '🏦', label: 'Net Banking' },
                ].map(m => (
                  <button
                    key={m.value}
                    type="button"
                    className={`payment-method-btn ${paymentMethod === m.value ? 'active' : ''}`}
                    onClick={() => {
                        setPaymentMethod(m.value);
                        setPaymentStep('idle'); // Reset payment step if method changes
                    }}
                  >
                    <span className="pm-icon">{m.icon}</span>
                    <span className="pm-label">{m.label}</span>
                    {paymentMethod === m.value && <span className="pm-check">✓</span>}
                  </button>
                ))}
              </div>
            </div>

            {/* Dynamic Payment Specific Fields - visible BEFORE finding routes to feel "updated" */}
            <div className={`payment-inputs-preview glass-panel mini ${!user ? 'blurred' : ''}`}>
                <PaymentForm
                    paymentMethod={paymentMethod}
                    amount={amount}
                    currency={senderCountry.currency}
                    user={user}
                    walletBalance={walletBalance}
                    walletCurrency={walletCurrency}
                    onPaymentSubmit={() => {}} // Not submitting yet, just showing fields
                    onValidationChange={setIsPaymentValid}
                    sharedValues={paymentValues}
                    onSharedValueChange={setPaymentValues}
                    hideSubmit={true} // New prop to hide the pay button in the left panel
                    compact={true}
                />
            </div>

            <button type="submit" className="btn-primary" disabled={loading || !isPaymentValid} style={{ marginTop: '1.5rem' }}>
              {loading ? <><div className="loader"></div>Analyzing routes...</> : 'Compare Routes & Proceed'}
            </button>
          </form>
        </div>

        {/* ─── Right Panel: Routes + Payment ─── */}
        <div className="glass-panel" style={{ opacity: result ? 1 : 0.4, pointerEvents: result ? 'auto' : 'none' }}>
          {result ? (
            <div className="result-card">
              <h3>Select Transfer Route</h3>
              <div className="route-selection-list">
                {result.routes.map((r) => (
                  <div 
                    key={r.route_name} 
                    className={`route-card ${selectedRoute?.route_name === r.route_name ? 'selected' : ''}`}
                    onClick={() => handleRouteChange(r)}
                  >
                    <div className="route-card-header">
                      <span className={`route-badge ${routeBadgeClass(r.route_name)}`}>{r.route_name}</span>
                      {r.route_name === result.best_route && <span className="best-badge">Best Route</span>}
                    </div>
                    <div className="route-card-body">
                      <div className="route-stat">
                        <span className="label">Time:</span>
                        <span className="val">{r.transfer_time}</span>
                      </div>
                      <div className="route-stat">
                        <span className="label">FX:</span>
                        <span className="val">{r.exchange_rate.toFixed(4)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {chargeBreakdown && (
                <div className="fee-breakdown">
                  <h4>Transparent Charge Breakdown</h4>
                  <div className="fee-row">
                    <span>Route Base Fee</span>
                    <span>{currencyFmt(chargeBreakdown.route_fee, senderCountry.currency)}</span>
                  </div>
                  <div className="fee-row">
                    <span>Speed Fee ({speed})</span>
                    <span>{currencyFmt(chargeBreakdown.speed_fee, senderCountry.currency)}</span>
                  </div>
                  <div className="fee-row">
                    <span>Payout Fee ({payoutMethod})</span>
                    <span>{currencyFmt(chargeBreakdown.payout_fee, senderCountry.currency)}</span>
                  </div>
                  <div className="fee-row">
                    <span>Payment Method Fee ({paymentMethod})</span>
                    <span>{currencyFmt(chargeBreakdown.payment_gateway_fee, senderCountry.currency)}</span>
                  </div>
                  <div className="fee-row total">
                    <span>Total Service Fee</span>
                    <span>{currencyFmt(chargeBreakdown.total_fee, senderCountry.currency)}</span>
                  </div>
                  <hr />
                  <div className="fee-row highlight">
                    <span>Receiver Gets</span>
                    <span className="val">{currencyFmt(chargeBreakdown.receiver_amount, receiverCountry.currency)}</span>
                  </div>
                  
                  {/* ─── Payment Gate ─── */}
                  {paymentStep === 'idle' && (
                    <button
                      className="btn-primary"
                      style={{ marginTop: '1.5rem' }}
                      onClick={initiatePayment}
                    >
                      Proceed to Payment ({currencyFmt(chargeBreakdown.amount_sent, senderCountry.currency)})
                    </button>
                  )}
                </div>
              )}

              {/* ─── Dynamic Payment Form ─── */}
              {paymentStep !== 'idle' && chargeBreakdown && (
                <div className="payment-section">
                  <PaymentForm
                    paymentMethod={paymentMethod}
                    amount={currencyFmt(chargeBreakdown.amount_sent, senderCountry.currency)}
                    currency={senderCountry.currency}
                    walletBalance={walletBalance}
                    walletCurrency={walletCurrency}
                    onPaymentSubmit={handlePaymentSubmit}
                    processing={paymentProcessing}
                    paymentError={paymentError}
                    paymentSuccess={paymentSuccess}
                    sharedValues={paymentValues}
                    onSharedValueChange={setPaymentValues}
                  />
                </div>
              )}

              {result.flow && (
                <div className="decision-flow-box">
                  <span className="result-label">AI Optimization Path</span>
                  <ul>
                    {result.flow.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-icon">📊</div>
              <p>Compare available routes and transparent charges here</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

/* ──────────────────── Transactions Page ──────────────────── */

function TransactionsPage({ transactions, loading }) {
  if (loading) return <div className="page-loading"><div className="loader"></div>Loading transactions…</div>;

  return (
    <>
      <div className="page-header">
        <h1>📋 Transaction Status</h1>
        <p>Track your global transfers in real-time</p>
      </div>

      {transactions.length === 0 ? (
        <div className="glass-panel">
          <div className="empty-state">
            <div className="empty-icon">📭</div>
            <p>No transactions yet. Make your first transfer!</p>
          </div>
        </div>
      ) : (
        <div className="transaction-history-list">
          {[...transactions].reverse().map((tx) => (
            <div key={tx.id} className="transaction-status-card glass-panel">
              <div className="tx-header">
                <span className="tx-id">TX #{tx.id}</span>
                <span className={`status-badge ${tx.status}`}>{tx.status.replace(/_/g, ' ')}</span>
              </div>
              <div className="tx-body">
                <div className="tx-col">
                  <div className="tx-val">{tx.sender_country} → {tx.receiver_country}</div>
                  <div className="tx-sub">{new Date(tx.timestamp).toLocaleString()}</div>
                </div>
                <div className="tx-col">
                  <div className="tx-val">{currencyFmt(tx.amount)}</div>
                  <span className={`route-badge ${routeBadgeClass(tx.selected_route)}`}>{tx.selected_route}</span>
                </div>
                <div className="tx-col">
                  <div className="tx-label">Status Tracking</div>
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
    </>
  );
}

/* ──────────────────── Analytics Page ──────────────────── */

function AnalyticsPage({ analytics, loading }) {
  if (loading) return <div className="page-loading"><div className="loader"></div>Loading analytics…</div>;
  if (!analytics || analytics.total_transactions === 0) {
    return (
      <div className="glass-panel"><div className="empty-state"><div className="empty-icon">📊</div><p>No data yet.</p></div></div>
    );
  }

  return (
    <div className="stats-grid">
      <div className="stat-card">
        <div className="stat-label">Total Volume</div>
        <div className="stat-value green">{analytics.total_transactions} txns</div>
      </div>
      <div className="stat-card">
        <div className="stat-label">Busiest Route</div>
        <div className="stat-value purple">{analytics.most_used_corridor || '—'}</div>
      </div>
      <div className="stat-card">
        <div className="stat-label">Avg Fee</div>
        <div className="stat-value blue">₹{fmt(analytics.average_transfer_fee * 80)}</div>
      </div>
    </div>
  );
}


export default function SenderDashboard() {
  const [tab, setTab] = useState('transfer');
  const [transactions, setTransactions] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [txnLoading, setTxnLoading] = useState(false);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  const loadTransactions = useCallback(async () => {
    setTxnLoading(true);
    try {
      const res = await fetch('/transactions');
      if (res.ok) setTransactions(await res.json());
    } catch { /* ignore */ }
    finally { setTxnLoading(false); }
  }, []);

  const loadAnalytics = useCallback(async () => {
    setAnalyticsLoading(true);
    try {
      const res = await fetch('/analytics');
      if (res.ok) setAnalytics(await res.json());
    } catch { /* ignore */ }
    finally { setAnalyticsLoading(false); }
  }, []);

  useEffect(() => {
    if (tab === 'transactions') loadTransactions();
    if (tab === 'analytics') loadAnalytics();
  }, [tab, loadTransactions, loadAnalytics]);

  const handleTransferComplete = () => {
    loadTransactions();
    loadAnalytics();
  };

  return (
    <div className="dashboard-wrapper">
      <nav className="navbar">
        <div className="navbar-brand">
          <div className="logo-icon">RA</div>
          MJM IntelliPay Sender
        </div>
        <div className="nav-tabs">
          <button className={`nav-tab ${tab === 'transfer' ? 'active' : ''}`} onClick={() => setTab('transfer')}>New Transfer</button>
          <button className={`nav-tab ${tab === 'transactions' ? 'active' : ''}`} onClick={() => setTab('transactions')}>My History</button>
          <button className={`nav-tab ${tab === 'analytics' ? 'active' : ''}`} onClick={() => setTab('analytics')}>Analytics</button>
        </div>
      </nav>

      <main className="main-content">
        {tab === 'transfer' && <TransferPage onTransferComplete={handleTransferComplete} />}
        {tab === 'transactions' && <TransactionsPage transactions={transactions} loading={txnLoading} />}
        {tab === 'analytics' && <AnalyticsPage analytics={analytics} loading={analyticsLoading} />}
      </main>
    </div>
  );
}
