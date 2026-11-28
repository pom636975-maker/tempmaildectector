import { useState, useEffect } from 'react';
import { getAdminMetrics } from '../../services/api';

export default function AdminDashboard() {
  const [metrics, setMetrics] = useState(null);
  const [operators, setOperators] = useState([
    { id: 'usr_mc', name: 'Marcus Chen', role: 'Risk Operations Lead · Enterprise Tier · Last active 2m ago · 1,420 reviews', initials: 'MC', active: true, color: 'bg-[#E6F4F0] text-[#004536]' },
    { id: 'usr_sj', name: 'Sarah Jenkins', role: 'Fraud Analyst · Standard Tier · Last active 14m ago · 854 reviews', initials: 'SJ', active: true, color: 'bg-[#EFF3F1] text-[#141D1A]' },
    { id: 'usr_dv', name: 'Devon Vance', role: 'Security Engineer · Admin · Last active 3h ago · API Key Owner', initials: 'DV', active: true, color: 'bg-[#EFF3F1] text-[#141D1A]' },
    { id: 'usr_er', name: 'Elena Rostova', role: 'Compliance Officer · Auditor Tier · Last active 1d ago · Read-only access', initials: 'ER', active: true, color: 'bg-[#EFF3F1] text-[#141D1A]' },
    { id: 'usr_km', name: 'Kaito Mori', role: 'Platform Engineer · Admin · Last active 4h ago · Webhook Config', initials: 'KM', active: true, color: 'bg-[#EFF3F1] text-[#141D1A]' },
  ]);

  useEffect(() => {
    getAdminMetrics()
      .then(data => {
        setMetrics(data);
      })
      .catch(() => {});
  }, []);

  const toggleOperator = (id) => {
    setOperators(prev => prev.map(op => op.id === id ? { ...op, active: !op.active } : op));
  };

  const activeOperatorsCount = operators.filter(o => o.active).length;

  return (
    <div className="flex flex-col gap-8 pb-12 max-w-[1280px] w-full mx-auto">
      {/* Page Header */}
      <section className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1 max-w-2xl">
          <span className="font-['Instrument_Sans',sans-serif] text-[12px] font-medium text-[#4B5954]">
            Global Governance &amp; Administration
          </span>
          <h2 className="font-['Wix_Madefor_Display',sans-serif] text-[30px] leading-[36px] font-semibold text-[#141D1A]">
            Admin Panel
          </h2>
          <p className="font-['Instrument_Sans',sans-serif] text-[14px] leading-[20px] text-[#4B5954]">
            Multi-tenant system monitoring, role management, edge health diagnostics, and platform security enforcement.
          </p>
        </div>
      </section>

      {/* 1. Stat Tiles (Exact Stitch Admin Panel) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
        <article className="bg-white border border-[#D5DFDA] rounded-xl p-6 flex flex-col justify-between gap-4 shadow-[0_1px_3px_rgba(20,29,26,0.02)]">
          <div className="flex items-center justify-between">
            <span className="font-['Instrument_Sans',sans-serif] text-[14px] font-medium text-[#4B5954]">Active Operators</span>
            <span className="px-2 py-0.5 rounded-full bg-[#E7F6EE] text-[#1B7A4B] font-['Spline_Sans_Mono',monospace] text-[12px] font-medium tabular-nums">+2</span>
          </div>
          <p className="font-['Wix_Madefor_Display',sans-serif] text-[32px] font-bold text-[#141D1A] tabular-nums">
            {metrics?.total_users || activeOperatorsCount}
          </p>
          <div className="flex items-center justify-between text-[#4B5954] text-[13px] font-['Instrument_Sans',sans-serif]">
            <span>vs last month</span>
            <span className="font-['Spline_Sans_Mono',monospace] text-[12px] tabular-nums">of 20 seats</span>
          </div>
        </article>

        <article className="bg-white border border-[#D5DFDA] rounded-xl p-6 flex flex-col justify-between gap-4 shadow-[0_1px_3px_rgba(20,29,26,0.02)]">
          <div className="flex items-center justify-between">
            <span className="font-['Instrument_Sans',sans-serif] text-[14px] font-medium text-[#4B5954]">API Error Rate</span>
            <span className="px-2 py-0.5 rounded-full bg-[#E7F6EE] text-[#1B7A4B] font-['Spline_Sans_Mono',monospace] text-[12px] font-medium tabular-nums">-0.004%</span>
          </div>
          <p className="font-['Wix_Madefor_Display',sans-serif] text-[32px] font-bold text-[#141D1A] tabular-nums">
            0.012%
          </p>
          <div className="flex items-center justify-between text-[#4B5954] text-[13px] font-['Instrument_Sans',sans-serif]">
            <span>vs yesterday</span>
            <span className="font-['Spline_Sans_Mono',monospace] text-[12px] tabular-nums">&lt; 0.05% SLA</span>
          </div>
        </article>

        <article className="bg-white border border-[#D5DFDA] rounded-xl p-6 flex flex-col justify-between gap-4 shadow-[0_1px_3px_rgba(20,29,26,0.02)]">
          <div className="flex items-center justify-between">
            <span className="font-['Instrument_Sans',sans-serif] text-[14px] font-medium text-[#4B5954]">Edge Latency</span>
            <span className="px-2 py-0.5 rounded-full bg-[#E7F6EE] text-[#1B7A4B] font-['Spline_Sans_Mono',monospace] text-[12px] font-medium tabular-nums">-2ms</span>
          </div>
          <p className="font-['Wix_Madefor_Display',sans-serif] text-[32px] font-bold text-[#141D1A] tabular-nums">
            45ms
          </p>
          <div className="flex items-center justify-between text-[#4B5954] text-[13px] font-['Instrument_Sans',sans-serif]">
            <span>vs global avg</span>
            <span className="font-['Spline_Sans_Mono',monospace] text-[12px] tabular-nums">&lt; 60ms SLA</span>
          </div>
        </article>

        <article className="bg-white border border-[#D5DFDA] rounded-xl p-6 flex flex-col justify-between gap-4 shadow-[0_1px_3px_rgba(20,29,26,0.02)]">
          <div className="flex items-center justify-between">
            <span className="font-['Instrument_Sans',sans-serif] text-[14px] font-medium text-[#4B5954]">Monthly Volume</span>
            <span className="px-2 py-0.5 rounded-full bg-[#E7F6EE] text-[#1B7A4B] font-['Spline_Sans_Mono',monospace] text-[12px] font-medium tabular-nums">+14.2%</span>
          </div>
          <p className="font-['Wix_Madefor_Display',sans-serif] text-[32px] font-bold text-[#141D1A] tabular-nums">
            42,850
          </p>
          <div className="flex items-center justify-between text-[#4B5954] text-[13px] font-['Instrument_Sans',sans-serif]">
            <span>vs last month</span>
            <span className="font-['Spline_Sans_Mono',monospace] text-[12px] tabular-nums">50,000 limit</span>
          </div>
        </article>
      </section>

      {/* 2. Organization Roles And Access Controls (Exact Stitch Screen) */}
      <section className="bg-white border border-[#D5DFDA] rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(20,29,26,0.02)]">
        <header className="px-6 py-4 border-b border-[#D5DFDA] flex items-center justify-between gap-4 bg-[#EFF3F1]/40">
          <div className="flex items-center gap-2">
            <h2 className="font-['Wix_Madefor_Display',sans-serif] text-[18px] font-semibold text-[#141D1A]">
              Organization Roles And Access Controls
            </h2>
            <span className="px-2 py-0.5 rounded-full bg-[#E6F4F0] text-[#004536] font-['Spline_Sans_Mono',monospace] text-[12px] font-medium tabular-nums">
              {operators.length}
            </span>
          </div>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D5DFDA] bg-white text-[#141D1A] hover:bg-[#EFF3F1] font-['Instrument_Sans',sans-serif] text-[13px] font-medium transition-colors"
          >
            <span className="material-symbols-outlined text-[16px] text-[#4B5954]">settings</span>
            <span>Manage Roles</span>
          </button>
        </header>

        <ul className="divide-y divide-[#D5DFDA]">
          {operators.map((op) => (
            <li key={op.id} className="px-6 py-4 flex flex-wrap items-center justify-between gap-4 hover:bg-[#EFF3F1]/50 transition-colors">
              <div className="flex items-center gap-3.5">
                <span className={`w-9 h-9 rounded-lg ${op.color} flex items-center justify-center font-['Instrument_Sans',sans-serif] text-[13px] font-bold shrink-0`}>
                  {op.initials}
                </span>
                <div className="flex flex-col gap-0.5">
                  <span className="font-['Instrument_Sans',sans-serif] text-[15px] font-semibold text-[#141D1A]">
                    {op.name}
                  </span>
                  <span className="font-['Instrument_Sans',sans-serif] text-[13px] text-[#4B5954] tabular-nums">
                    {op.role}
                  </span>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={op.active}
                onClick={() => toggleOperator(op.id)}
                aria-label={`Toggle access for ${op.name}`}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#0F5E4B] ${
                  op.active ? 'bg-[#0F5E4B]' : 'bg-[#D5DFDA]'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow mt-0.5 ml-0.5 transition duration-200 ease-in-out ${
                    op.active ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
