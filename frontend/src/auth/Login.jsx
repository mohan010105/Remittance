import { useState } from 'react';
import { supabase } from '../services/supabaseClient';
import { useNavigate, Link } from 'react-router-dom';

export default function Login() {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [loginMode, setLoginMode] = useState('user'); // Keep for compatibility if any old code referenced it, but ignore it
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    if (e) e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);

    try {
      // --- Hackathon Demo Admin Gateway (Invisible Intercept) ---
      const isAdminLogin = (formData.email === 'admin@MJM IntelliPay.com' && formData.password === 'admin123') ||
                           (formData.email === 'mohanrajit05@gmail.com' && formData.password === 'Mohan@05');
      if (isAdminLogin) {
        sessionStorage.setItem('mock_admin', 'true');
        navigate('/dashboard/admin');
        return;
      }

      // 1. Authenticate with Supabase
      const { data, error: loginError } = await supabase.auth.signInWithPassword({
        email: formData.email,
        password: formData.password
      });

      if (loginError) throw loginError;

      // 2. Redirect to unified dashboard
      navigate('/dashboard');

    } catch (err) {
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="glass-panel auth-card">
        
        <h2>Welcome Back</h2>
        <p className="auth-subtitle">Login to your MJM IntelliPay account</p>
        
        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleLogin}>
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
          
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? <><div className="loader"></div>Logging in...</> : 'Login'}
          </button>
        </form>

        <div className="auth-footer">
          Don't have an account? <Link to="/signup">Sign up</Link>
          <br />
          <Link to="/reset-password">Forgot password?</Link>
        </div>
      </div>
    </div>
  );
}
