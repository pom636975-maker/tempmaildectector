import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useState } from 'react';

const ADMIN_NAV = [
  { to: '/admin',              label: 'Admin Panel',       end: true, icon: 'admin_panel_settings' },
  { to: '/admin/users',        label: 'Users Control',     icon: 'group' },
  { to: '/admin/subscriptions', label: 'Subscriptions',    icon: 'payments' },
  { to: '/admin/settings',     label: 'System Controls',   icon: 'tune' },
  { to: '/admin/global-rules', label: 'Global Rules',     icon: 'gavel' },
  { to: '/admin/review',       label: 'Signups Review',    icon: 'how_to_reg' },
];

const ADMIN_BOTTOM = [
  { to: '/dashboard', label: 'Back to App', icon: 'arrow_back' },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <div className="min-h-screen bg-[#F7FAF7] text-[#141D1A] font-['Instrument_Sans',sans-serif]">
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
        />
      )}

      {/* ── Admin Sidebar (Stravotech Palette) ── */}
      <aside className={`fixed left-0 top-0 h-full w-60 bg-[#142620] text-white flex flex-col justify-between py-6 px-4 z-50 transition-transform duration-300 ${mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
        <div>
          {/* Logo */}
          <div className="mb-8 px-2">
            <div className="flex items-center gap-2.5 mb-1.5">
              <div className="w-8 h-8 bg-[#0F5E4B] rounded-lg flex items-center justify-center text-white shadow-[0_1px_2px_rgba(15,94,75,0.28)]">
                <span className="material-symbols-outlined text-[20px]">verified_user</span>
              </div>
              <h1 className="font-['Wix_Madefor_Display',sans-serif] text-[17px] font-bold text-white tracking-tight">Stravotech</h1>
            </div>
            <div className="ml-10 flex items-center gap-2">
              <span className="px-1.5 py-0.5 rounded bg-[#0F5E4B] text-[9px] font-bold tracking-widest text-[#F3FFF8] uppercase font-['Spline_Sans_Mono',monospace]">
                ADMIN
              </span>
              <span className="text-[11px] text-white/50">Control Panel</span>
            </div>
          </div>

          {/* Main Nav */}
          <nav className="flex flex-col gap-1">
            <span className="font-['Instrument_Sans',sans-serif] text-[11px] font-medium text-white/40 uppercase tracking-wider px-2 mb-1">
              Admin Governance
            </span>
            {ADMIN_NAV.map(({ to, label, icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-2 rounded-lg transition-all text-[13px] font-medium ${
                    isActive
                      ? 'bg-[#0F5E4B] text-white shadow-sm'
                      : 'text-white/70 hover:text-white hover:bg-white/5'
                  }`
                }
              >
                <span className="material-symbols-outlined text-[18px]">{icon}</span>
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Bottom Nav */}
        <div className="border-t border-white/10 pt-4 flex flex-col gap-1">
          {ADMIN_BOTTOM.map(({ to, label, icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-white/70 hover:text-white hover:bg-white/5 text-[13px] font-medium transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">{icon}</span>
              <span>{label}</span>
            </NavLink>
          ))}
          <button
            onClick={handleLogout}
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-white/70 hover:text-[#BA1A1A] hover:bg-white/5 text-[13px] font-medium transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">logout</span>
            <span>Sign Out</span>
          </button>

          {/* Admin user info */}
          <div className="mt-3 px-2 py-2.5 rounded-lg bg-white/5 border border-white/10 flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-full bg-[#0F5E4B] text-white flex items-center justify-center text-[12px] font-bold">
              {user?.full_name?.[0] || user?.name?.[0] || 'A'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[12px] font-semibold text-white truncate">{user?.full_name || user?.name || 'Administrator'}</p>
              <p className="text-[10px] text-white/40 truncate">{user?.email}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* ── Top Header ── */}
      <header className="flex justify-between items-center w-full pl-6 pr-6 h-14 md:ml-60 md:max-w-[calc(100%-240px)] bg-white/95 backdrop-blur border-b border-[#D5DFDA] fixed top-0 z-40">
        <button
          className="md:hidden p-1.5 hover:bg-[#EFF3F1] transition-all rounded-lg mr-2"
          onClick={() => setMobileOpen(o => !o)}
        >
          <span className="material-symbols-outlined text-[#4B5954]">menu</span>
        </button>

        <div className="flex items-center gap-2.5">
          <span className="material-symbols-outlined text-[#0F5E4B] text-[20px]">admin_panel_settings</span>
          <h2 className="font-['Wix_Madefor_Display',sans-serif] text-[16px] font-semibold text-[#141D1A]">
            Admin Control Center
          </h2>
          <span className="hidden sm:inline-block px-2 py-0.5 bg-[#FDF4E3] text-[#6E4100] text-[10px] font-bold rounded-full font-['Spline_Sans_Mono',monospace] uppercase">
            Root Authority
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#1B7A4B] animate-pulse"></span>
            <span className="font-['Spline_Sans_Mono',monospace] text-[11px] text-[#4B5954]">Edge Mesh Online</span>
          </div>
        </div>
      </header>

      {/* ── Page Content ── */}
      <main className="md:ml-60 pt-14 min-h-screen">
        <div className="p-8 max-w-[1280px] mx-auto animate-[fadeSlideUp_0.2s_ease-out]">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
