import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getBillingUsage, getBillingPlans, getDashboardMetrics } from '../services/api';

export default function Billing() {
  const navigate = useNavigate();
  const [billing, setBilling] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    Promise.all([
      getBillingUsage().catch(() => null),
      getBillingPlans().catch(() => []),
      getDashboardMetrics().catch(() => null),
    ]).then(([usage, , metricData]) => {
      setBilling(usage);
      setMetrics(metricData);
    }).catch(() => {});
  }, []);

  const planName = billing?.current_plan || billing?.plan_name || 'Free';
  const checksUsed = billing?.checks_used ?? 0;
  const checksLimit = billing?.monthly_limit ?? 10;
  const usagePct = checksLimit > 0 ? ((checksUsed / checksLimit) * 100).toFixed(1) : '0.0';
  const checksRemaining = Math.max(0, checksLimit - checksUsed);
  const renewalDate = billing?.next_reset_date || billing?.billing_period?.end || 'End of month';
  const invoices = Array.isArray(billing?.invoices) ? billing.invoices : [];
  const totalChecks = Number(metrics?.total_checks || 0);
  const allowRate = totalChecks > 0 ? ((Number(metrics?.allowed_signups || 0) / totalChecks) * 100).toFixed(1) : '0.0';
  const blockRate = totalChecks > 0 ? ((Number(metrics?.fake_signups_blocked || 0) / totalChecks) * 100).toFixed(1) : '0.0';

  const downloadAllInvoices = () => {
    if (invoices.length === 0) return;
    setDownloading(true);
    setTimeout(() => {
      const rows = invoices.map(inv => `${inv.id},${inv.date || ''},${planName},${inv.amount || '$0.00'},${inv.status || 'Paid'}`);
      const csv = ['Invoice,Date,Tier,Amount,Status', ...rows].join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'stravotech_invoices_history.csv';
      a.click();
      setDownloading(false);
    }, 300);
  };

  return (
    <div className="flex flex-col gap-8 pb-12 max-w-[1280px] w-full mx-auto">
      {/* Page Header */}
      <section className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1 max-w-2xl">
          <span className="font-['Instrument_Sans',sans-serif] text-[12px] font-medium text-[#4B5954]">
            Subscription &amp; Quota
          </span>
          <h2 className="font-['Wix_Madefor_Display',sans-serif] text-[30px] leading-[36px] font-semibold text-[#141D1A]">
            Billing and Usage
          </h2>
          <p className="font-['Instrument_Sans',sans-serif] text-[14px] leading-[20px] text-[#4B5954]">
            Monitor active subscription quotas, edge volume limits, historical monthly invoices, and contract terms.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/subscription')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F5E4B] text-white shadow-[0_1px_2px_rgba(15,94,75,0.28)] hover:bg-[#004536] active:scale-[0.98] font-['Instrument_Sans',sans-serif] text-[14px] font-medium transition-all"
        >
          <span className="material-symbols-outlined text-[18px]">upgrade</span>
          <span>Upgrade Tier</span>
        </button>
      </section>

      {/* Monthly Quota Visual Banner (Stitch Design) */}
      <section className="bg-white border border-[#D5DFDA] rounded-xl p-8 flex flex-col gap-5 shadow-[0_1px_3px_rgba(20,29,26,0.02)]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-['Instrument_Sans',sans-serif] text-[12px] font-semibold text-[#0F5E4B] uppercase tracking-wider">
              {planName} Plan
            </span>
            <h2 className="font-['Wix_Madefor_Display',sans-serif] text-[24px] font-semibold text-[#141D1A] mt-1">
              {checksUsed.toLocaleString()} of {checksLimit.toLocaleString()} monthly checks used
            </h2>
          </div>
          <span className="font-['Spline_Sans_Mono',monospace] text-[22px] font-bold text-[#0F5E4B] tabular-nums">
            {usagePct}%
          </span>
        </div>

        <div className="w-full h-3 rounded-full bg-[#EFF3F1] overflow-hidden">
          <div
            className="h-full bg-[#0F5E4B] rounded-full transition-all duration-700"
            style={{ width: `${Math.min(100, Math.max(checksUsed > 0 ? 3 : 0, Number(usagePct)))}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 text-[#4B5954] text-[13px] font-['Instrument_Sans',sans-serif]">
          <span>{checksRemaining.toLocaleString()} checks remaining in current billing period</span>
          <span className="font-['Spline_Sans_Mono',monospace] text-[12px] tabular-nums">Resets {renewalDate}</span>
        </div>
      </section>

      {/* 1. Recent Invoices List */}
      <section className="bg-white border border-[#D5DFDA] rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(20,29,26,0.02)]">
        <header className="px-6 py-4 border-b border-[#D5DFDA] flex items-center justify-between gap-4 bg-[#EFF3F1]/40">
          <div className="flex items-center gap-2">
            <h2 className="font-['Wix_Madefor_Display',sans-serif] text-[18px] font-semibold text-[#141D1A]">
              Recent Invoices
            </h2>
            <span className="px-2 py-0.5 rounded-full bg-[#E6F4F0] text-[#004536] font-['Spline_Sans_Mono',monospace] text-[12px] font-medium tabular-nums">
              {invoices.length}
            </span>
          </div>
          {invoices.length > 0 && (
            <button
              type="button"
              onClick={downloadAllInvoices}
              disabled={downloading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D5DFDA] bg-white text-[#141D1A] shadow-[0_1px_2px_rgba(20,29,26,0.04)] hover:bg-[#EFF3F1] font-['Instrument_Sans',sans-serif] text-[13px] font-medium transition-all"
            >
              <span className="material-symbols-outlined text-[16px] text-[#0F5E4B]">download</span>
              <span>{downloading ? 'Preparing...' : 'Download all'}</span>
            </button>
          )}
        </header>

        <ul className="divide-y divide-[#D5DFDA]">
          {invoices.length === 0 ? (
            <li className="px-6 py-8 text-center text-[13px] text-[#4B5954]">
              No billing invoices yet. You are currently on the {planName} plan ({checksLimit.toLocaleString()} checks/month).
            </li>
          ) : invoices.map((inv) => (
            <li key={inv.id} className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-[#EFF3F1]/50 transition-colors">
              <div className="flex items-start gap-3.5">
                <span className="w-9 h-9 rounded-lg bg-[#EFF3F1] text-[#4B5954] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]">receipt</span>
                </span>
                <div className="flex flex-col gap-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-['Instrument_Sans',sans-serif] text-[15px] font-semibold text-[#141D1A]">
                      Invoice {inv.id}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#E7F6EE] text-[#1B7A4B] font-['Instrument_Sans',sans-serif] text-[12px] font-medium">
                      {inv.status || 'Paid'}
                    </span>
                  </div>
                  <span className="font-['Instrument_Sans',sans-serif] text-[13px] text-[#4B5954]">
                    {inv.desc}
                  </span>
                </div>
              </div>
              <span className="font-['Spline_Sans_Mono',monospace] text-[16px] font-semibold text-[#141D1A] tabular-nums">
                {inv.amount}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* 2. Settings Group: Plan & Billing + Usage Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <section className="bg-white border border-[#D5DFDA] rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(20,29,26,0.02)]">
          <header className="px-6 py-4 border-b border-[#D5DFDA] bg-[#EFF3F1]/50">
            <h2 className="font-['Wix_Madefor_Display',sans-serif] text-[18px] font-semibold text-[#141D1A]">
              Plan &amp; Billing
            </h2>
          </header>
          <ul className="divide-y divide-[#D5DFDA]">
            <li className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-[#EFF3F1]/50 transition-colors">
              <div className="flex flex-col gap-0.5">
                <span className="font-['Instrument_Sans',sans-serif] text-[14px] font-semibold text-[#141D1A]">Current Plan</span>
                <span className="font-['Instrument_Sans',sans-serif] text-[13px] text-[#4B5954]">
                  {checksLimit.toLocaleString()} signup checks per month included with API &amp; review queue
                </span>
              </div>
              <button
                type="button"
                onClick={() => navigate('/subscription')}
                className="flex items-center gap-1 shrink-0 text-[#0F5E4B] hover:underline font-['Instrument_Sans',sans-serif] text-[14px] font-medium"
              >
                <span>{planName} Plan</span>
                <span className="material-symbols-outlined text-[18px]">chevron_right</span>
              </button>
            </li>
            <li className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-[#EFF3F1]/50 transition-colors">
              <div className="flex flex-col gap-0.5">
                <span className="font-['Instrument_Sans',sans-serif] text-[14px] font-semibold text-[#141D1A]">Billing Cycle</span>
                <span className="font-['Instrument_Sans',sans-serif] text-[13px] text-[#4B5954]">
                  Resets {renewalDate}
                </span>
              </div>
              <span className="font-['Instrument_Sans',sans-serif] text-[14px] font-medium text-[#141D1A] shrink-0">
                Monthly Quota
              </span>
            </li>
            <li className="px-6 py-4 flex items-center justify-between gap-4">
              <div className="flex flex-col gap-0.5">
                <span className="font-['Instrument_Sans',sans-serif] text-[14px] font-semibold text-[#141D1A]">Primary Currency</span>
                <span className="font-['Instrument_Sans',sans-serif] text-[13px] text-[#4B5954]">
                  Invoicing and overage billing denomination
                </span>
              </div>
              <span className="font-['Spline_Sans_Mono',monospace] text-[14px] font-medium text-[#141D1A] shrink-0">
                USD ($)
              </span>
            </li>
          </ul>
        </section>

        <section className="bg-white border border-[#D5DFDA] rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(20,29,26,0.02)]">
          <header className="px-6 py-4 border-b border-[#D5DFDA] bg-[#EFF3F1]/50">
            <h2 className="font-['Wix_Madefor_Display',sans-serif] text-[18px] font-semibold text-[#141D1A]">
              Usage Metrics
            </h2>
          </header>
          <ul className="divide-y divide-[#D5DFDA]">
            <li className="px-6 py-4 flex items-center justify-between gap-4">
              <div className="flex flex-col gap-0.5">
                <span className="font-['Instrument_Sans',sans-serif] text-[14px] font-semibold text-[#141D1A]">Signup Checks Volume</span>
                <span className="font-['Instrument_Sans',sans-serif] text-[13px] text-[#4B5954]">Total signup checks processed this month</span>
              </div>
              <span className="font-['Spline_Sans_Mono',monospace] text-[14px] font-medium text-[#141D1A] tabular-nums shrink-0">
                {checksUsed.toLocaleString()} checks
              </span>
            </li>
            <li className="px-6 py-4 flex items-center justify-between gap-4">
              <div className="flex flex-col gap-0.5">
                <span className="font-['Instrument_Sans',sans-serif] text-[14px] font-semibold text-[#141D1A]">Average Risk Latency</span>
                <span className="font-['Instrument_Sans',sans-serif] text-[13px] text-[#4B5954]">Response time across global edge nodes</span>
              </div>
              <span className="font-['Spline_Sans_Mono',monospace] text-[14px] font-medium text-[#1B7A4B] tabular-nums shrink-0">
                45ms
              </span>
            </li>
            <li className="px-6 py-4 flex items-center justify-between gap-4">
              <div className="flex flex-col gap-0.5">
                <span className="font-['Instrument_Sans',sans-serif] text-[14px] font-semibold text-[#141D1A]">Decision Breakdown</span>
                <span className="font-['Instrument_Sans',sans-serif] text-[13px] text-[#4B5954]">Current month automated decision distribution</span>
              </div>
              <span className="font-['Spline_Sans_Mono',monospace] text-[12px] font-medium text-[#141D1A] tabular-nums shrink-0">
                {allowRate}% Allow / {blockRate}% Block
              </span>
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}
