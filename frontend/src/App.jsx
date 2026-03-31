import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import Login from './auth/Login';
import Signup from './auth/Signup';
import ResetPassword from './auth/ResetPassword';
import ProtectedRoute from './auth/ProtectedRoute';

import DashboardLayout from './components/DashboardLayout';
import DashboardHome from './pages/DashboardHome';
import SendTransactions from './pages/SendTransactions';
import ReceivedTransactions from './pages/ReceivedTransactions';
import TransactionHistory from './pages/TransactionHistory';
import NewTransfer from './pages/NewTransfer';

import SenderDashboard from './pages/SenderDashboard';

import AdminDashboard from './pages/AdminDashboard';
import AdminFXAgents from './pages/AdminFXAgents';
import AdminCorridors from './pages/AdminCorridors';
import AdminRoutes from './pages/AdminRoutes';
import AdminTreasury from './pages/AdminTreasury';
import AdminFraud from './pages/AdminFraud';

import PaymentSuccess from './pages/PaymentSuccess';
import PaymentFailed from './pages/PaymentFailed';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Auth */}
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* Standalone sender (legacy) */}
        <Route path="/sender" element={<SenderDashboard />} />

        {/* Payment result pages (public — user arrives from Stripe redirect) */}
        <Route path="/payment/success" element={<PaymentSuccess />} />
        <Route path="/payment/failed" element={<PaymentFailed />} />

        {/* Protected Dashboard */}
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<DashboardLayout />}>
            <Route index element={<DashboardHome />} />
            <Route path="send" element={<SendTransactions />} />
            <Route path="received" element={<ReceivedTransactions />} />
            <Route path="history" element={<TransactionHistory />} />
            <Route path="new-transfer" element={<NewTransfer />} />

            {/* Admin */}
            <Route path="admin" element={<AdminDashboard />} />
            <Route path="admin/fx" element={<AdminFXAgents />} />
            <Route path="admin/corridors" element={<AdminCorridors />} />
            <Route path="admin/routes" element={<AdminRoutes />} />
            <Route path="admin/treasury" element={<AdminTreasury />} />
            <Route path="admin/fraud" element={<AdminFraud />} />
          </Route>
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
