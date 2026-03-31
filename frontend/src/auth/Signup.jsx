import { useState, useRef } from 'react';
import { supabase } from '../services/supabaseClient';
import { useNavigate, Link } from 'react-router-dom';

export default function Signup() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'sender'
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const lastRequestTime = useRef(0);

  const handleSignup = async (e) => {
    if (e) e.preventDefault();
    if (loading) return;

    const now = Date.now();
    if (now - lastRequestTime.current < 3000) {
      setError("Please wait a moment before trying again.");
      return;
    }
    lastRequestTime.current = now;

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      // Sign up with user metadata (bypasses RLS entirely)
      const { data, error: signupError } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
        options: {
          data: {
            name: formData.name,
            role: formData.role
          }
        }
      });

      if (signupError) throw signupError;
      if (!data?.user) throw new Error("Signup failed. Please try again.");

      // Try profile insert (best-effort, won't block signup if it fails)
      try {
        await supabase.from('profiles').insert([{
          id: data.user.id,
          name: formData.name,
          email: formData.email,
          role: formData.role
        }]);
      } catch (profileErr) {
        console.warn("Profile insert skipped (RLS). Role stored in user_metadata instead.");
      }

      setSuccess("Signup successful! Redirecting to login...");
      setTimeout(() => navigate('/login'), 2000);

    } catch (err) {
      let msg = err.message || "Signup failed";
      if (err.status === 429 || msg.toLowerCase().includes('rate limit')) {
        msg = "Too many attempts. Please wait 60 seconds and try again.";
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="glass-panel auth-card">
        <h2>Create Account</h2>
        <p className="auth-subtitle">Join the MJM IntelliPay platform</p>
        
        {error && <div className="error-message">{error}</div>}
        {success && <div className="success-message">{success}</div>}

        <form onSubmit={handleSignup}>
          <div className="form-group">
            <label>Full Name</label>
            <input type="text" className="form-control" value={formData.name}
              onChange={(e) => setFormData({...formData, name: e.target.value})}
              required disabled={loading} placeholder="John Doe" />
          </div>
          <div className="form-group">
            <label>Email Address</label>
            <input type="email" className="form-control" value={formData.email}
              onChange={(e) => setFormData({...formData, email: e.target.value})}
              required disabled={loading} placeholder="john@example.com" />
          </div>
          <div className="form-group">
            <label>Password</label>
            <div style={{ position: 'relative' }}>
              <input type={showPassword ? "text" : "password"} className="form-control" value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
                required disabled={loading} placeholder="••••••••" style={{ paddingRight: '2.5rem' }} />
              <button 
                type="button" 
                onClick={() => setShowPassword(!showPassword)}
                style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '1.2rem' }}
                title={showPassword ? "Hide Password" : "Show Password"}
              >
                {showPassword ? '👁️‍🗨️' : '👁️'}
              </button>
            </div>
          </div>
          <div className="form-group">
            <label>I am a</label>
            <select className="form-control" value={formData.role}
              onChange={(e) => setFormData({...formData, role: e.target.value})} disabled={loading}>
              <option value="sender">Sender (I want to send money)</option>
              <option value="receiver">Receiver (I want to receive money)</option>
            </select>
          </div>
          
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? <><div className="loader"></div>Creating account...</> : 'Sign Up'}
          </button>
        </form>

        <div className="auth-footer">
          Already have an account? <Link to="/login">Login</Link>
        </div>
      </div>
    </div>
  );
}
