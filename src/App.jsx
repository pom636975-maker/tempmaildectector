import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import DashboardLayout from './components/DashboardLayout';
import Dashboard from './pages/Dashboard';
import RiskEvents from './pages/RiskEvents';
import ApiKeys from './pages/ApiKeys';
import Rules from './pages/Rules';
import Analytics from './pages/Analytics';
import Integrations from './pages/Integrations';
import Billing from './pages/Billing';
import Settings from './pages/Settings';
import Docs from './pages/Docs';
import Reports from './pages/Reports';
import Alerts from './pages/Alerts';
import Blocklist from './pages/Blocklist';
import RiskSimulator from './pages/RiskSimulator';
import ReviewQueue from './pages/ReviewQueue';
import Projects from './pages/Projects';
import FunnelProtection from './pages/FunnelProtection';
import Subscription from './pages/Subscription';
import SubscriptionResult from './pages/SubscriptionResult';
import SubscriptionGuard from './components/SubscriptionGuard';
import AdminRoute from './components/AdminRoute';
import AdminLayout from './components/AdminLayout';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsers from './pages/admin/AdminUsers';
import AdminSubscriptions from './pages/admin/AdminSubscriptions';
import AdminSettings from './pages/admin/AdminSettings';
import AdminGlobalRules from './pages/admin/AdminGlobalRules';
import AdminReview from './pages/admin/AdminReview';
import GlobalWarningBanner from './components/GlobalWarningBanner';
import ChatWidget from './components/ChatWidget';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  // Allow authenticated users to access protected routes.
  // Account status gating is handled inside the dashboard UI where appropriate.
  return children;
};

const PublicRoute = ({ children }) => {
  const { user, isAuthenticated, loading } = useAuth();
  if (loading) return null;
  if (!isAuthenticated) return children;
  return <Navigate to={user?.is_admin ? "/admin" : "/dashboard"} replace />;
};

const GA_MEASUREMENT_ID = import.meta.env.VITE_GA_MEASUREMENT_ID || 'G-RKZ634SRHP';

function GoogleAnalyticsTracker() {
  const location = useLocation();

  useEffect(() => {
    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag !== 'function') {
      window.gtag = function gtag() {
        window.dataLayer.push(arguments);
      };
      window.gtag('js', new Date());
      window.gtag('config', GA_MEASUREMENT_ID, { send_page_view: false });
    }
    window.gtag('event', 'page_view', {
      page_path: location.pathname + location.search,
      page_location: window.location.href,
      page_title: document.title,
    });
  }, [location.pathname, location.search]);

  return null;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <GoogleAnalyticsTracker />
        <GlobalWarningBanner />
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
          <Route path="/signup" element={<PublicRoute><SignupPage /></PublicRoute>} />
          <Route path="/subscription" element={<ProtectedRoute><Subscription /></ProtectedRoute>} />
          <Route path="/subscription/result" element={<ProtectedRoute><SubscriptionResult /></ProtectedRoute>} />
          <Route path="/dashboard" element={<ProtectedRoute><SubscriptionGuard><DashboardLayout /></SubscriptionGuard></ProtectedRoute>}>
            <Route index element={<Dashboard />} />
            <Route path="risk-events" element={<RiskEvents />} />
            <Route path="api-keys" element={<ApiKeys />} />
            <Route path="rules" element={<Rules />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="integrations" element={<Integrations />} />
            <Route path="billing" element={<Billing />} />
            <Route path="settings" element={<Settings />} />
            <Route path="docs" element={<Docs />} />
            <Route path="reports" element={<Reports />} />
            <Route path="alerts" element={<Alerts />} />
            <Route path="blocklist" element={<Blocklist />} />
            <Route path="risk-simulator" element={<RiskSimulator />} />
            <Route path="investigation" element={<RiskSimulator />} />
            <Route path="investigation/:id" element={<RiskSimulator />} />
            <Route path="review-queue" element={<ReviewQueue />} />
            <Route path="projects" element={<Projects />} />
            <Route path="funnel-protection" element={<FunnelProtection />} />
          </Route>
          <Route path="/admin" element={<AdminRoute><AdminLayout /></AdminRoute>}>
            <Route index element={<AdminDashboard />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="subscriptions" element={<AdminSubscriptions />} />
            <Route path="settings" element={<AdminSettings />} />
            <Route path="global-rules" element={<AdminGlobalRules />} />
            <Route path="review" element={<AdminReview />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <ChatWidget />
      </BrowserRouter>
    </AuthProvider>
  );
}
