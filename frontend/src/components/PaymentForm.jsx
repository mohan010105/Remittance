import { useState, useEffect } from 'react';

/* ────────────────────── Validation Helpers ────────────────────── */

function luhnCheck(num) {
  const digits = num.replace(/\s+/g, '').split('').reverse().map(Number);
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = digits[i];
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}

function isFutureDate(expiry) {
  const parts = expiry.split('/');
  if (parts.length !== 2) return false;
  const [mm, yy] = parts.map(Number);
  if (mm < 1 || mm > 12) return false;
  const now = new Date();
  const expDate = new Date(2000 + yy, mm);
  return expDate > now;
}

/* ────────────────────── Card Form (Credit/Debit) ────────────────── */

function CardPaymentForm({ type, onSubmit, processing, amount, currency, hideSubmit, onValidationChange, values, onValueChange }) {
  // Use controlled values if provided, otherwise internal state
  const [internalCardNumber, setInternalCardNumber] = useState('');
  const [internalExpiry, setInternalExpiry] = useState('');
  const [internalCvv, setInternalCvv] = useState('');
  const [internalCardholderName, setInternalCardholderName] = useState('');

  const cardNumber = values?.cardNumber ?? internalCardNumber;
  const expiry = values?.expiry ?? internalExpiry;
  const cvv = values?.cvv ?? internalCvv;
  const cardholderName = values?.cardholderName ?? internalCardholderName;

  const setCardNumber = (v) => values ? onValueChange({ ...values, cardNumber: v }) : setInternalCardNumber(v);
  const setExpiry = (v) => values ? onValueChange({ ...values, expiry: v }) : setInternalExpiry(v);
  const setCvv = (v) => values ? onValueChange({ ...values, cvv: v }) : setInternalCvv(v);
  const setCardholderName = (v) => values ? onValueChange({ ...values, cardholderName: v }) : setInternalCardholderName(v);

  const [errors, setErrors] = useState({});

  // CVV is enabled only if card number is valid (16 digits + Luhn)
  const isCardNumberValid = cardNumber.length === 16 && /^\d+$/.test(cardNumber) && luhnCheck(cardNumber);

  // Validation state calculation
  useEffect(() => {
    if (onValidationChange) {
        const isValid = isCardNumberValid && 
                        isFutureDate(expiry) && 
                        cvv.length === 3 && 
                        cardholderName.trim().length > 0;
        onValidationChange(isValid);
    }
  }, [cardNumber, expiry, cvv, cardholderName, isCardNumberValid, onValidationChange]);

  const handleCardChange = (e) => {
    const val = e.target.value.replace(/\D/g, '').slice(0, 16);
    setCardNumber(val);
    if (val.length === 16 && !luhnCheck(val)) {
      setErrors(p => ({ ...p, cardNumber: 'Invalid Card Number (Luhn Check Failed)' }));
    } else {
      setErrors(p => { const n = { ...p }; delete n.cardNumber; return n; });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const eMsg = {};
    if (cardNumber.length !== 16) eMsg.cardNumber = 'Card Number must be exactly 16 digits';
    if (!isFutureDate(expiry)) eMsg.expiry = 'Invalid Expiry Date (Must be future)';
    if (cvv.length !== 3) eMsg.cvv = 'CVV must be exactly 3 digits';
    if (!cardholderName.trim()) eMsg.cardholderName = 'Cardholder Name is required';

    if (Object.keys(eMsg).length > 0) {
      setErrors(eMsg);
      return;
    }

    onSubmit({ method: type.toLowerCase(), cardNumber, expiry, cvv, cardholderName });
  };

  return (
    <div className="payment-form card-form">
      <h4>{type}</h4>
      <div className="payment-field">
        <label>Card Number (16 Digits)</label>
        <input 
          type="text" 
          className="form-control" 
          value={cardNumber} 
          onChange={handleCardChange} 
          placeholder="0000000000000000" 
        />
        {errors.cardNumber && <span className="field-error">{errors.cardNumber}</span>}
      </div>

      <div className="payment-field-row">
        <div className="payment-field">
          <label>Expiry Date (MM/YY)</label>
          <input 
            type="text" 
            className="form-control" 
            value={expiry} 
            onChange={(e) => setExpiry(e.target.value)} 
            placeholder="MM/YY" 
            maxLength={5} 
          />
          {errors.expiry && <span className="field-error">{errors.expiry}</span>}
        </div>
        <div className="payment-field">
          <label>CVV (3 Digits)</label>
          <input 
            type="password" 
            className="form-control" 
            value={cvv} 
            onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 3))} 
            placeholder="•••" 
            maxLength={3}
          />
          {errors.cvv && <span className="field-error">{errors.cvv}</span>}
        </div>
      </div>

      <div className="payment-field">
        <label>Cardholder Name</label>
        <input 
          type="text" 
          className="form-control" 
          value={cardholderName} 
          onChange={(e) => setCardholderName(e.target.value)} 
          placeholder="JOHANNES DOE" 
        />
        {errors.cardholderName && <span className="field-error">{errors.cardholderName}</span>}
      </div>

      {!hideSubmit && (
        <button className="btn-primary payment-submit-btn" onClick={handleSubmit} disabled={processing}>
          {processing ? 'Processing...' : `Pay ${amount} ${currency}`}
        </button>
      )}
    </div>
  );
}

/* ────────────────────── UPI Payment Form ──────────────────────── */

function UPIPaymentForm({ onSubmit, processing, amount, currency, hideSubmit, onValidationChange, values, onValueChange }) {
  const [internalSenderUpi, setInternalSenderUpi] = useState('');
  const [internalReceiverUpi, setInternalReceiverUpi] = useState('');

  const senderUpi = values?.senderUpi ?? internalSenderUpi;
  const receiverUpi = values?.receiverUpi ?? internalReceiverUpi;

  const setSenderUpi = (v) => values ? onValueChange({ ...values, senderUpi: v }) : setInternalSenderUpi(v);
  const setReceiverUpi = (v) => values ? onValueChange({ ...values, receiverUpi: v }) : setInternalReceiverUpi(v);

  const [errorpc, setErrorpc] = useState({});

  useEffect(() => {
    if (onValidationChange) {
      const isSenderValid = senderUpi.includes('@') && senderUpi.length > 3;
      const isReceiverValid = receiverUpi.includes('@') && receiverUpi.length > 3;
      onValidationChange(isSenderValid && isReceiverValid);
    }
  }, [senderUpi, receiverUpi, onValidationChange]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const errors = {};
    if (!senderUpi.includes('@')) errors.sender = 'Invalid Sender UPI ID';
    if (!receiverUpi.includes('@')) errors.receiver = 'Invalid Receiver UPI ID';
    
    if (Object.keys(errors).length > 0) {
      setErrorpc(errors);
      return;
    }
    onSubmit({ method: 'upi', senderUpi, receiverUpi });
  };

  return (
    <div className="payment-form upi-form">
      <h4>UPI Payment</h4>
      <div className="payment-field">
        <label>Sender UPI ID (Manual)</label>
        <input 
          type="text" 
          className="form-control" 
          value={senderUpi} 
          onChange={(e) => setSenderUpi(e.target.value)} 
          placeholder="yourname@bank"
        />
        {errorpc.sender && <span className="field-error">{errorpc.sender}</span>}
      </div>
      <div className="payment-field">
        <label>Receiver UPI ID</label>
        <input 
          type="text" 
          className="form-control" 
          value={receiverUpi} 
          onChange={(e) => setReceiverUpi(e.target.value)} 
          placeholder="username@bank"
        />
        {errorpc.receiver && <span className="field-error">{errorpc.receiver}</span>}
      </div>
      {!hideSubmit && (
        <button className="btn-primary payment-submit-btn" onClick={handleSubmit} disabled={processing}>
          {processing ? 'Verifying UPI...' : `Pay ${amount} ${currency}`}
        </button>
      )}
    </div>
  );
}

/* ────────────────────── Net Banking Form ──────────────────────── */

function NetBankingForm({ onSubmit, processing, amount, currency, hideSubmit, onValidationChange, bank, setBank }) {
  const [internalBank, setInternalBank] = useState('');
  const currentBank = bank ?? internalBank;
  const setCurrentBank = setBank ?? setInternalBank;

  const [credentials, setCredentials] = useState({ username: '', password: '' });
  const [step, setStep] = useState('select'); // select | login | success
  const [verifyError, setVerifyError] = useState('');

  useEffect(() => {
    if (onValidationChange) {
        // Net banking is "valid" for the first step if bank is selected,
        // or for the second step if credentials are entered
        const isValid = (step === 'select' && bank !== '') || 
                        (step === 'login' && credentials.username.length > 0 && credentials.password.length > 0) ||
                        (step === 'success');
        onValidationChange(isValid);
    }
  }, [bank, credentials, step, onValidationChange]);

  const handleLogin = async (e) => {
    e.preventDefault();
    setVerifyError('');
    try {
      const res = await fetch('/payment/netbanking/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bank_name: bank,
          username: credentials.username,
          password: credentials.password,
          amount: parseFloat(amount.replace(/[^\d.]/g, ''))
        })
      });
      const data = await res.json();
      if (data.success) {
        setStep('success');
        setTimeout(() => onSubmit({ method: 'net_banking', bank }), 1500);
      } else {
        setVerifyError(data.message);
      }
    } catch (err) {
      setVerifyError('Communication error with bank');
    }
  };

  if (step === 'success') {
    return (
      <div className="payment-form">
        <div className="payment-success-box">
          <span className="success-icon">✅</span>
          <div>
            <strong>Bank Connection Verified</strong>
            <p>Processing transfer via Secure Bank Portal...</p>
          </div>
        </div>
      </div>
    );
  }

  if (step === 'login') {
    return (
      <div className="payment-form netbanking-login">
        <h4>{bank} Secure Login</h4>
        <div className="payment-field">
          <label>Customer ID / Username</label>
          <input 
            type="text" 
            className="form-control" 
            value={credentials.username} 
            onChange={(e) => setCredentials(p => ({ ...p, username: e.target.value }))}
          />
        </div>
        <div className="payment-field">
          <label>NetBanking Password</label>
          <input 
            type="password" 
            className="form-control" 
            value={credentials.password} 
            onChange={(e) => setCredentials(p => ({ ...p, password: e.target.value }))}
          />
          {verifyError && <span className="field-error">{verifyError}</span>}
        </div>
        {!hideSubmit && (
          <button className="btn-primary payment-submit-btn" onClick={handleLogin}>
            Verify Credentials & Pay
          </button>
        )}
        <button className="btn-secondary" onClick={() => setStep('select')}>Cancel</button>
      </div>
    );
  }

  return (
    <div className="payment-form">
      <h4>Select Bank</h4>
      <div className="payment-field">
        <select className="form-control" value={currentBank} onChange={(e) => setCurrentBank(e.target.value)}>
          <option value="">-- Select Your Bank --</option>
          <option value="State Bank of India">State Bank of India</option>
          <option value="HDFC Bank">HDFC Bank</option>
          <option value="ICICI Bank">ICICI Bank</option>
          <option value="Axis Bank">Axis Bank</option>
        </select>
      </div>
      <button 
        className="btn-primary payment-submit-btn" 
        onClick={() => currentBank && setStep('login')} 
        disabled={!currentBank}
      >
        Redirect to Bank Portal →
      </button>
    </div>
  );
}

/* ────────────────────── Main Export ──────────────────────────── */

export default function PaymentForm({
  paymentMethod,
  amount,
  currency,
  walletBalance,
  walletCurrency,
  onPaymentSubmit,
  processing,
  paymentError,
  paymentSuccess,
  hideSubmit = false,
  compact = false,
  onValidationChange,
  sharedValues,
  onSharedValueChange
}) {
  const method = paymentMethod?.toLowerCase();

  // Handle Wallet Validation specially
  useEffect(() => {
    if (method === 'wallet' && onValidationChange) {
        const canPay = parseFloat(amount.toString().replace(/[^\d.]/g, '')) <= walletBalance;
        onValidationChange(canPay);
    }
  }, [method, amount, walletBalance, onValidationChange]);

  return (
    <div className={`payment-form-container ${compact ? 'compact' : ''}`}>
      {/* Global Status Messages */}
      {!compact && paymentError && (
        <div className="payment-error-box global-error">
          <span className="error-icon">❌</span>
          <div>
            <strong>Payment Failed</strong>
            <p>{typeof paymentError === 'object' ? (paymentError.message || JSON.stringify(paymentError)) : paymentError}</p>
          </div>
        </div>
      )}

      {paymentSuccess && (
        <div className="payment-success-box">
          <span className="success-icon">✅</span>
          <div>
            <strong>Payment Successful!</strong>
            <p>Your transfer is being processed.</p>
          </div>
        </div>
      )}

      {/* Dynamic Flow Rendering */}
      {method === 'upi' && (
        <UPIPaymentForm 
          onSubmit={onPaymentSubmit} 
          processing={processing} 
          amount={amount} 
          currency={currency} 
          hideSubmit={hideSubmit}
          onValidationChange={onValidationChange}
          values={sharedValues}
          onValueChange={onSharedValueChange}
        />
      )}

      {method === 'credit card' && (
        <CardPaymentForm 
          type="Credit Card" 
          onSubmit={onPaymentSubmit} 
          processing={processing} 
          amount={amount} 
          currency={currency} 
          hideSubmit={hideSubmit}
          onValidationChange={onValidationChange}
          values={sharedValues}
          onValueChange={onSharedValueChange}
        />
      )}

      {method === 'debit card' && (
        <CardPaymentForm 
          type="Debit Card" 
          onSubmit={onPaymentSubmit} 
          processing={processing} 
          amount={amount} 
          currency={currency} 
          hideSubmit={hideSubmit}
          onValidationChange={onValidationChange}
          values={sharedValues}
          onValueChange={onSharedValueChange}
        />
      )}

      {method === 'wallet' && (
        <div className="payment-form wallet-form">
          <h4>Wallet Payment</h4>
          <div className="wallet-balance-card">
            <span className="wallet-label">Available Balance</span>
            <span className="wallet-amount">
                {new Intl.NumberFormat('en-IN', { style: 'currency', currency: walletCurrency || 'INR' }).format(walletBalance || 0)}
            </span>
          </div>
          
          {parseFloat(amount.replace(/[^\d.]/g, '')) > walletBalance && (
            <div className="payment-error-box">
               <span className="error-icon">⚠️</span>
               <div><strong>Insufficient Wallet Balance</strong></div>
            </div>
          )}

          {!hideSubmit && (
            <button 
              className="btn-primary payment-submit-btn" 
              disabled={processing || parseFloat(amount.replace(/[^\d.]/g, '')) > walletBalance}
              onClick={() => onPaymentSubmit({ method: 'wallet' })}
            >
              {processing ? 'Deducting...' : `Pay ${amount} ${currency}`}
            </button>
          )}
        </div>
      )}

      {method === 'net banking' && (
        <NetBankingForm 
          onSubmit={onPaymentSubmit} 
          processing={processing} 
          amount={amount} 
          currency={currency} 
          hideSubmit={hideSubmit}
          onValidationChange={onValidationChange}
          bank={sharedValues?.bankName}
          setBank={(v) => onSharedValueChange({ ...sharedValues, bankName: v })}
        />
      )}
    </div>
  );
}
