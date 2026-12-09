import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getAdminMetrics, getAdminUsers, updateAdminUser } from '../../services/api';

export default function AdminDashboard() {
  const [metrics, setMetrics] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      getAdminMetrics().catch(() => null),
      getAdminUsers().catch((err) => {
        setError(err.message || 'Failed to load users');
        return [];
      }),
    ])
      .then(([metricData, userList]) => {
        setMetrics(metricData);
        setUsers(Array.isArray(userList) ? userList : []);
      })
      .finally(() => setLoading(false));
  }, []);

  const toggleUserStatus = async (user) => {
    const nextStatus = (user.account_status || 'active') === 'active' ? 'suspended' : 'active';
    try {
      await updateAdminUser(user.id, { account_status: nextStatus });
      setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, account_status: nextStatus } : u)));
      setError('');
    } catch (err) {
      setError(err.message || 'Unable to update user status');
    }
  };

  const activeUsersCount = users.filter((u) => (u.account_status || 'active') === 'active').length;
  const suspendedUsersCount = users.filter((u) => u.account_status === 'suspended').length;
  const totalChecksUsed = users.reduce((sum, u) => sum + Number(u.checks_used || 0), 0);

  return (
    <div className="flex flex-col gap-8 pb-12 max-w-[1280px] w-full mx-auto">
      <section className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1 max-w-2xl">
          <span className="font-['Instrument_Sans',sans-serif] text-[12px] font-medium text-[#4B5954]">
            Global Governance &amp; Administration
          </span>
          <h2 className="font-['Wix_Madefor_Display',sans-serif] text-[30px] leading-[36px] font-semibold text-[#141D1A]">
            Admin Panel
          </h2>
          <p className="font-['Instrument_Sans',sans-serif] text-[14px] leading-[20px] text-[#4B5954]">
            Live multi-tenant user monitoring, account access enforcement, and platform risk overview.
          </p>
        </div>
        <Link
          to="/admin/users"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F5E4B] text-white hover:bg-[#004536] font-['Instrument_Sans',sans-serif] text-[14px] font-medium transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">manage_accounts</span>
          <span>Full User Control</span>
        </Link>
      </section>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      {/* Live Stat Tiles */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
        <article className="bg-white border border-[#D5DFDA] rounded-xl p-6 flex flex-col justify-between gap-4 shadow-[0_1px_3px_rgba(20,29,26,0.02)]">
          <div className="flex items-center justify-between">
            <span className="font-['Instrument_Sans',sans-serif] text-[14px] font-medium text-[#4B5954]">Registered Users</span>
            <span className="px-2 py-0.5 rounded-full bg-[#E7F6EE] text-[#1B7A4B] font-['Spline_Sans_Mono',monospace] text-[12px] font-medium tabular-nums">Live</span>
          </div>
          <p className="font-['Wix_Madefor_Display',sans-serif] text-[32px] font-bold text-[#141D1A] tabular-nums">
            {metrics?.total_users ?? users.length}
          </p>
          <div className="flex items-center justify-between text-[#4B5954] text-[13px] font-['Instrument_Sans',sans-serif]">
            <span>active accounts</span>
            <span className="font-['Spline_Sans_Mono',monospace] text-[12px] tabular-nums">{activeUsersCount} active</span>
          </div>
        </article>

        <article className="bg-white border border-[#D5DFDA] rounded-xl p-6 flex flex-col justify-between gap-4 shadow-[0_1px_3px_rgba(20,29,26,0.02)]">
          <div className="flex items-center justify-between">
            <span className="font-['Instrument_Sans',sans-serif] text-[14px] font-medium text-[#4B5954]">Suspended Accounts</span>
            <span className="px-2 py-0.5 rounded-full bg-[#EFF3F1] text-[#4B5954] font-['Spline_Sans_Mono',monospace] text-[12px] font-medium tabular-nums">Access</span>
          </div>
          <p className="font-['Wix_Madefor_Display',sans-serif] text-[32px] font-bold text-[#141D1A] tabular-nums">
            {suspendedUsersCount}
          </p>
          <div className="flex items-center justify-between text-[#4B5954] text-[13px] font-['Instrument_Sans',sans-serif]">
            <span>blocked from login</span>
            <span className="font-['Spline_Sans_Mono',monospace] text-[12px] tabular-nums">real-time</span>
          </div>
        </article>

        <article className="bg-white border border-[#D5DFDA] rounded-xl p-6 flex flex-col justify-between gap-4 shadow-[0_1px_3px_rgba(20,29,26,0.02)]">
          <div className="flex items-center justify-between">
            <span className="font-['Instrument_Sans',sans-serif] text-[14px] font-medium text-[#4B5954]">Total Risk Events</span>
            <span className="px-2 py-0.5 rounded-full bg-[#E7F6EE] text-[#1B7A4B] font-['Spline_Sans_Mono',monospace] text-[12px] font-medium tabular-nums">Live</span>
          </div>
          <p className="font-['Wix_Madefor_Display',sans-serif] text-[32px] font-bold text-[#141D1A] tabular-nums">
            {(metrics?.total_events ?? 0).toLocaleString()}
          </p>
          <div className="flex items-center justify-between text-[#4B5954] text-[13px] font-['Instrument_Sans',sans-serif]">
            <span>blocked signups</span>
            <span className="font-['Spline_Sans_Mono',monospace] text-[12px] tabular-nums">{metrics?.blocked_events ?? 0} blocked</span>
          </div>
        </article>

        <article className="bg-white border border-[#D5DFDA] rounded-xl p-6 flex flex-col justify-between gap-4 shadow-[0_1px_3px_rgba(20,29,26,0.02)]">
          <div className="flex items-center justify-between">
            <span className="font-['Instrument_Sans',sans-serif] text-[14px] font-medium text-[#4B5954]">Checks Used</span>
            <span className="px-2 py-0.5 rounded-full bg-[#E7F6EE] text-[#1B7A4B] font-['Spline_Sans_Mono',monospace] text-[12px] font-medium tabular-nums">Quota</span>
          </div>
          <p className="font-['Wix_Madefor_Display',sans-serif] text-[32px] font-bold text-[#141D1A] tabular-nums">
            {totalChecksUsed.toLocaleString()}
          </p>
          <div className="flex items-center justify-between text-[#4B5954] text-[13px] font-['Instrument_Sans',sans-serif]">
            <span>across workspaces</span>
            <span className="font-['Spline_Sans_Mono',monospace] text-[12px] tabular-nums">10 free default</span>
          </div>
        </article>
      </section>

      {/* Live Users Quick Access Controls */}
      <section className="bg-white border border-[#D5DFDA] rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(20,29,26,0.02)]">
        <header className="px-6 py-4 border-b border-[#D5DFDA] flex items-center justify-between gap-4 bg-[#EFF3F1]/40">
          <div className="flex items-center gap-2">
            <h2 className="font-['Wix_Madefor_Display',sans-serif] text-[18px] font-semibold text-[#141D1A]">
              Registered Users &amp; Access Controls
            </h2>
            <span className="px-2 py-0.5 rounded-full bg-[#E6F4F0] text-[#004536] font-['Spline_Sans_Mono',monospace] text-[12px] font-medium tabular-nums">
              {users.length}
            </span>
          </div>
          <Link
            to="/admin/users"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D5DFDA] bg-white text-[#141D1A] hover:bg-[#EFF3F1] font-['Instrument_Sans',sans-serif] text-[13px] font-medium transition-colors"
          >
            <span className="material-symbols-outlined text-[16px] text-[#4B5954]">tune</span>
            <span>Manage Quotas &amp; Plans</span>
          </Link>
        </header>

        {loading ? (
          <div className="px-6 py-10 text-center text-sm text-[#4B5954]">Loading live users...</div>
        ) : users.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-[#4B5954]">No registered users found.</div>
        ) : (
          <ul className="divide-y divide-[#D5DFDA]">
            {users.map((u) => {
              const isActive = (u.account_status || 'active') === 'active';
              const initials = (u.full_name || u.email || '?')
                .split(/\s+/)
                .slice(0, 2)
                .map((p) => p[0]?.toUpperCase())
                .join('');
              return (
                <li key={u.id} className="px-6 py-4 flex flex-wrap items-center justify-between gap-4 hover:bg-[#EFF3F1]/50 transition-colors">
                  <div className="flex items-center gap-3.5">
                    <span className="w-9 h-9 rounded-lg bg-[#E6F4F0] text-[#004536] flex items-center justify-center font-['Instrument_Sans',sans-serif] text-[13px] font-bold shrink-0">
                      {initials}
                    </span>
                    <div className="flex flex-col gap-0.5">
                      <span className="font-['Instrument_Sans',sans-serif] text-[15px] font-semibold text-[#141D1A]">
                        {u.full_name || u.email} {u.is_admin ? '(Admin)' : ''}
                      </span>
                      <span className="font-['Instrument_Sans',sans-serif] text-[13px] text-[#4B5954] tabular-nums">
                        {u.email} · {u.plan_name || 'Free'} ({Number(u.checks_used || 0).toLocaleString()}/{Number(u.monthly_limit ?? 10).toLocaleString()} checks)
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${isActive ? 'bg-[#E7F6EE] text-[#1B7A4B]' : 'bg-red-50 text-red-700'}`}>
                      {isActive ? 'Active' : 'Suspended'}
                    </span>
                    {!u.is_admin && (
                      <button
                        type="button"
                        role="switch"
                        aria-checked={isActive}
                        onClick={() => toggleUserStatus(u)}
                        aria-label={`Toggle access for ${u.email}`}
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#0F5E4B] ${
                          isActive ? 'bg-[#0F5E4B]' : 'bg-[#D5DFDA]'
                        }`}
                      >
                        <span
                          className={`inline-block h-5 w-5 transform rounded-full bg-white shadow mt-0.5 ml-0.5 transition duration-200 ease-in-out ${
                            isActive ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
