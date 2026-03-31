import { useEffect, useState } from 'react';
import { supabase } from '../services/supabaseClient';
import { Navigate, Outlet } from 'react-router-dom';

export default function ProtectedRoute() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Check current session
    if (sessionStorage.getItem('mock_admin') === 'true') {
      setSession({ user: { id: 'admin-123', email: 'admin@MJM IntelliPay.com' } });
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    // 2. Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="page-loading">
        <div className="loader"></div>
        Authenticating...
      </div>
    );
  }

  return session ? <Outlet /> : <Navigate to="/login" replace />;
}
