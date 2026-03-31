import { useState } from 'react';
import { supabase } from '../services/supabaseClient';
import { Link } from 'react-router-dom';

export default function ResetPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const handleReset = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin + '/update-password',
      });

      if (error) throw error;

      setSuccess("Password reset link sent to your email.");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="glass-panel auth-card">
        <h2>Reset Password</h2>
        <p className="auth-subtitle">We'll send you instructions by email</p>
        
        {error && <div className="error-message">{error}</div>}
        {success && <div className="success-message">{success}</div>}

        {!success ? (
          <form onSubmit={handleReset}>
            <div className="form-group">
              <label>Email Address</label>
              <input 
                type="email" 
                className="form-control" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required 
                placeholder="john@example.com"
              />
            </div>
            
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? <div className="loader"></div> : 'Send Reset Link'}
            </button>
          </form>
        ) : (
          <Link to="/login" className="btn-primary" style={{ textDecoration: 'none' }}>
            Back to Login
          </Link>
        )}

        <div className="auth-footer" style={{ marginTop: '1rem' }}>
          Remember your password? <Link to="/login">Login</Link>
        </div>
      </div>
    </div>
  );
}
