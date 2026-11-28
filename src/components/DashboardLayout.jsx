import { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getPublicConfig } from '../services/api';
import {
  Shield,
  LayoutDashboard,
  ClipboardCheck,
  CheckSquare,
  KeyRound,
  CreditCard,
  Settings,
  ShieldAlert,
  Search,
  Bell,
  LogOut,
  Menu,
  X,
  Sliders,
  Filter,
} from 'lucide-react';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', end: true, icon: LayoutDashboard },
  { to: '/dashboard/risk-events', label: 'Signup activity', icon: ClipboardCheck },
  { to: '/dashboard/review-queue', label: 'Review queue', badge: '14', icon: CheckSquare },
  { to: '/dashboard/integrations', label: 'API and integrations', icon: KeyRound },
  { to: '/dashboard/rules', label: 'Rules & Filters', icon: Filter },
  { to: '/dashboard/risk-simulator', label: 'Investigation Sandbox', icon: Sliders },
];

const SECONDARY_NAV = [
  { to: '/dashboard/billing', label: 'Billing and usage', icon: CreditCard },
  { to: '/dashboard/settings', label: 'Account settings', icon: Settings },
];

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);

  useEffect(() => {
    getPublicConfig()
      .then((data) => {
        if (data?.announcement) setAnnouncement(data.announcement);
      })
      .catch((err) => console.error('Failed to load global config:', err));
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const userInitials = user?.fullName
    ? user.fullName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : user?.email
    ? user.email.slice(0, 2).toUpperCase()
    : 'MC';

  const userDisplayName = user?.fullName || (user?.email ? user.email.split('@')[0] : 'Marcus Chen');
  const userOrgName = user?.organization || 'Acme Corp';

  return (
    <div className="min-h-screen flex bg-[#F7FAF7] text-[#141D1A] font-['Instrument_Sans',sans-serif] antialiased">
      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 bg-black/40 z-40 md:hidden"
        />
      )}

      {/* Persistent Left Sidebar */}
      <aside
        className={`fixed md:sticky top-0 h-screen w-60 shrink-0 bg-white border-r border-[#D5DFDA] flex flex-col justify-between z-50 transition-transform duration-300 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="p-4 flex flex-col gap-6 overflow-y-auto">
          {/* Brand Logo Header */}
          <div className="flex items-center justify-between">
            <Link
              to="/"
              className="flex items-center gap-2.5 px-2 py-1 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F5E4B]"
            >
              <span className="w-7 h-7 rounded-md bg-[#0F5E4B] text-white flex items-center justify-center shadow-[0_1px_2px_rgba(15,94,75,0.28)]">
                <Shield className="w-4 h-4" />
              </span>
              <span className="font-['Wix_Madefor_Display',sans-serif] font-bold text-base text-[#141D1A]">
                Stravotech
              </span>
            </Link>
            <button
              onClick={() => setMobileOpen(false)}
              className="md:hidden p-1 text-[#4B5954] hover:text-[#141D1A]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="flex flex-col gap-6" aria-label="Main navigation">
            <div className="flex flex-col gap-1">
              <span className="font-['Spline_Sans_Mono',monospace] text-[11px] font-semibold text-[#4B5954] uppercase tracking-wider px-2 mb-1">
                Navigate
              </span>

              {NAV_ITEMS.map(({ to, label, icon: Icon, badge, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center justify-between px-2.5 py-2 rounded-md font-medium text-sm transition-colors ${
                      isActive
                        ? 'bg-[#E6F4F0] text-[#004536] border-l-2 border-[#0F5E4B] font-semibold'
                        : 'text-[#4B5954] hover:bg-[#EFF3F1] hover:text-[#141D1A]'
                    }`
                  }
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{label}</span>
                  </span>
                  {badge && (
                    <span className="px-2 py-0.5 rounded-full bg-[#FDF4E3] text-[#6E4100] font-['Spline_Sans_Mono',monospace] text-[11px] font-medium">
                      {badge}
                    </span>
                  )}
                </NavLink>
              ))}
            </div>

            <div className="pt-3 border-t border-[#D5DFDA] flex flex-col gap-1">
              {SECONDARY_NAV.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-2.5 py-2 rounded-md font-medium text-sm transition-colors ${
                      isActive
                        ? 'bg-[#E6F4F0] text-[#004536] border-l-2 border-[#0F5E4B] font-semibold'
                        : 'text-[#4B5954] hover:bg-[#EFF3F1] hover:text-[#141D1A]'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{label}</span>
                </NavLink>
              ))}

              <NavLink
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[#4B5954] hover:bg-[#EFF3F1] hover:text-[#141D1A] font-medium text-sm transition-colors"
              >
                <ShieldAlert className="w-4 h-4 text-[#0F5E4B]" />
                <span>Admin panel</span>
              </NavLink>
            </div>
          </nav>
        </div>

        {/* User Profile Pill at Bottom */}
        <div className="p-4 border-t border-[#D5DFDA] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-full bg-[#E6F4F0] text-[#004536] flex items-center justify-center font-semibold text-xs shrink-0">
              {userInitials}
            </span>
            <div className="flex flex-col min-w-0">
              <span className="font-semibold text-xs text-[#141D1A] truncate">
                {userDisplayName}
              </span>
              <span className="text-[11px] text-[#4B5954] truncate">
                {userOrgName}
              </span>
            </div>
          </div>
          <button
            onClick={handleLogout}
            title="Log out"
            className="p-1.5 text-[#4B5954] hover:text-[#BA1A1A] hover:bg-[#FCECEB] rounded transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky App Header */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-[#D5DFDA] px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-1 text-[#4B5954] hover:text-[#141D1A]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-['Wix_Madefor_Display',sans-serif] font-bold text-lg text-[#141D1A]">
              Dashboard
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-[#E6F4F0] text-[#004536] font-['Spline_Sans_Mono',monospace] text-xs font-medium">
              Live Edge v2.4
            </span>
          </div>

          <div className="flex items-center gap-2 relative">
            {announcement && (
              <span className="hidden sm:inline text-xs bg-amber-50 text-amber-800 border border-amber-200 px-2.5 py-1 rounded-md">
                {announcement}
              </span>
            )}

            <button
              type="button"
              onClick={() => navigate('/dashboard/risk-events')}
              aria-label="Search"
              title="Search"
              className="inline-flex items-center justify-center w-8 h-8 rounded-md text-[#4B5954] bg-white border border-[#D5DFDA] hover:bg-[#EFF3F1] hover:text-[#141D1A] transition-colors"
            >
              <Search className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setNotifOpen(!notifOpen)}
              aria-label="Notifications"
              title="Notifications"
              className="relative inline-flex items-center justify-center w-8 h-8 rounded-md text-[#4B5954] bg-white border border-[#D5DFDA] hover:bg-[#EFF3F1] hover:text-[#141D1A] transition-colors"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#0F5E4B]"></span>
            </button>

            {/* Notification Popover */}
            {notifOpen && (
              <div className="absolute right-0 top-11 w-72 bg-white border border-[#D5DFDA] rounded-lg shadow-lg p-3 flex flex-col gap-2 z-30">
                <span className="font-semibold text-xs text-[#4B5954]">Recent Security Alerts</span>
                <Link
                  to="/dashboard/risk-events"
                  onClick={() => setNotifOpen(false)}
                  className="p-2 rounded-md hover:bg-[#EFF3F1] flex flex-col gap-0.5 text-left"
                >
                  <span className="font-semibold text-xs text-[#141D1A]">
                    usr_9982410a_reg flagged
                  </span>
                  <span className="text-[11px] text-[#4B5954]">Score 84 · Disposable domain</span>
                </Link>
                <Link
                  to="/dashboard/review-queue"
                  onClick={() => setNotifOpen(false)}
                  className="p-2 rounded-md hover:bg-[#EFF3F1] flex flex-col gap-0.5 text-left border-t border-[#D5DFDA]"
                >
                  <span className="font-semibold text-xs text-[#6E4100]">
                    14 accounts awaiting human review
                  </span>
                  <span className="text-[11px] text-[#4B5954]">Open Review Queue →</span>
                </Link>
              </div>
            )}
          </div>
        </header>

        {/* Nested Page Body */}
        <main className="flex-1 p-6 lg:p-8 max-w-[1280px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
