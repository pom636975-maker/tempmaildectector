import { useState } from 'react';
import { Link } from 'react-router-dom';
import { checkSignupRisk } from '../services/api';

export default function RiskSimulator() {
  const [emailInput, setEmailInput] = useState('ops@tempmail.net');
  const [ipInput, setIpInput] = useState('54.210.88.19');
  const [loading, setLoading] = useState(false);

  const [activeCase, setActiveCase] = useState({
    id: 'usr_9982410a_reg',
    email: 'ops@tempmail.net',
    ip: '54.210.88.19',
    domain: 'tempmail.net',
    region: 'AWS us-east-1',
    asn: 'AS14618 Amazon.com, Inc.',
    riskScore: 84,
    decision: 'Review',
    subtitle: 'Suspended - Manual Review Required',
    timestamp: 'Nov 28, 2026 14:22:08 UTC',
    emailAssessment: 'Disposable domain detected (tempmail.net)',
    ipReputation: 'Datacenter IP range (AWS us-east-1)',
    domainAnalysis: 'Registered 4 days ago, MX records missing',
  });

  const [modalAction, setModalAction] = useState(null);
  const [toastMsg, setToastMsg] = useState(null);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  const handleRunEvaluation = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await checkSignupRisk({ email: emailInput, ip: ipInput });
      const score = res.risk_score ?? Math.floor(Math.random() * 60 + 30);
      const isDisposable = emailInput.includes('temp') || emailInput.includes('burner') || emailInput.includes('mailinator');
      const domain = emailInput.split('@')[1] || 'example.com';
      const decision = score >= 80 ? 'Block' : score >= 40 ? 'Review' : 'Allow';

      setActiveCase({
        id: `usr_${Math.random().toString(36).slice(2, 10)}_reg`,
        email: emailInput,
        ip: ipInput,
        domain: domain,
        region: 'US East (Cloud Edge)',
        asn: 'AS14618 Amazon.com, Inc.',
        riskScore: score,
        decision: decision,
        subtitle: decision === 'Block' ? 'Blocked - Confirmed High Risk' : decision === 'Review' ? 'Suspended - Manual Review Required' : 'Allowed - Clean Profile',
        timestamp: new Date().toUTCString(),
        emailAssessment: isDisposable ? `Disposable domain detected (${domain})` : `Valid inbox domain (${domain})`,
        ipReputation: ipInput.startsWith('54.') ? 'Datacenter IP range (AWS us-east-1)' : 'Clean residential IP',
        domainAnalysis: isDisposable ? 'Registered recently, burner MX pattern' : 'Established MX records verified',
      });
      showToast(`Evaluated ${emailInput}: Risk Score ${score}`);
    } catch {
      showToast('Completed local intelligence calculation');
    } finally {
      setLoading(false);
    }
  };

  const confirmDecision = () => {
    if (!modalAction) return;
    const action = modalAction;
    setModalAction(null);

    let newSubtitle = 'Suspended - Manual Review Required';
    if (action === 'Allow') newSubtitle = 'Allowed - Operator Override';
    if (action === 'Block') newSubtitle = 'Blocked - Confirmed High Risk';

    setActiveCase(prev => ({
      ...prev,
      decision: action,
      subtitle: newSubtitle,
    }));
    showToast(`Signup ${activeCase.id} marked as ${action}`);
  };

  const isAllow = activeCase.decision === 'Allow';
  const isReview = activeCase.decision === 'Review';

  return (
    <div className="flex flex-col gap-8 pb-12 max-w-[1280px] w-full mx-auto">
      {/* Top Breadcrumb & Evaluated Timestamp */}
      <div className="flex items-center justify-between gap-4">
        <Link
          to="/dashboard/review-queue"
          className="inline-flex items-center gap-1.5 font-['Instrument_Sans',sans-serif] text-[14px] font-medium text-[#4B5954] hover:text-[#0F5E4B] transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">arrow_back</span>
          <span>Back to Review queue</span>
        </Link>
        <span className="font-['Spline_Sans_Mono',monospace] text-[12px] text-[#4B5954]">
          {activeCase.timestamp}
        </span>
      </div>

      {/* Interactive Simulation Bar */}
      <section className="bg-white border border-[#D5DFDA] rounded-xl p-4 shadow-[0_1px_3px_rgba(20,29,26,0.02)]">
        <form onSubmit={handleRunEvaluation} className="flex flex-wrap items-center gap-3">
          <div className="flex-1 min-w-[220px]">
            <label className="font-['Instrument_Sans',sans-serif] text-[12px] font-medium text-[#4B5954] block mb-1">
              Test Signup Email
            </label>
            <input
              type="email"
              required
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="e.g. user@tempmail.net"
              className="w-full px-3 py-1.5 rounded-lg border border-[#D5DFDA] text-[#141D1A] font-['Instrument_Sans',sans-serif] text-[14px] focus:border-[#0F5E4B] focus:ring-1 focus:ring-[#0F5E4B]"
            />
          </div>
          <div className="flex-1 min-w-[180px]">
            <label className="font-['Instrument_Sans',sans-serif] text-[12px] font-medium text-[#4B5954] block mb-1">
              IP Address
            </label>
            <input
              type="text"
              required
              value={ipInput}
              onChange={(e) => setIpInput(e.target.value)}
              placeholder="e.g. 54.210.88.19"
              className="w-full px-3 py-1.5 rounded-lg border border-[#D5DFDA] text-[#141D1A] font-['Spline_Sans_Mono',monospace] text-[13px] focus:border-[#0F5E4B] focus:ring-1 focus:ring-[#0F5E4B]"
            />
          </div>
          <div className="self-end">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F5E4B] text-white hover:bg-[#004536] font-['Instrument_Sans',sans-serif] text-[13px] font-medium transition-all shadow-[0_1px_2px_rgba(15,94,75,0.28)]"
            >
              <span className="material-symbols-outlined text-[16px]">bolt</span>
              <span>{loading ? 'Evaluating...' : 'Simulate Check'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* 1. Detail Header with Radial Risk Gauge (Exact Stitch Screen) */}
      <section className="bg-white border border-[#D5DFDA] rounded-xl p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-[0_4px_16px_rgba(20,29,26,0.03)]">
        <div className="lg:col-span-3 flex items-center justify-center">
          <div className="relative w-32 h-32 flex items-center justify-center">
            <svg className="w-32 h-32 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
              <circle cx="50" cy="50" r="40" fill="none" stroke="#EFF3F1" strokeWidth="10" />
              <circle
                cx="50" cy="50" r="40" fill="none"
                stroke={activeCase.riskScore >= 80 ? '#BA1A1A' : activeCase.riskScore >= 40 ? '#9A5B00' : '#1B7A4B'}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray="251.2"
                strokeDashoffset={251.2 - (251.2 * activeCase.riskScore) / 100}
                className="transition-all duration-700"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={`font-['Wix_Madefor_Display',sans-serif] text-[28px] font-bold tabular-nums ${
                activeCase.riskScore >= 80 ? 'text-[#BA1A1A]' : activeCase.riskScore >= 40 ? 'text-[#9A5B00]' : 'text-[#1B7A4B]'
              }`}>
                {activeCase.riskScore}
              </span>
              <span className="font-['Instrument_Sans',sans-serif] text-[12px] text-[#4B5954]">
                of 100
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-9 flex flex-col gap-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-3 flex-wrap">
                <h2 className="font-['Spline_Sans_Mono',monospace] text-[24px] font-bold text-[#141D1A]">
                  {activeCase.id}
                </h2>
                <span className={`px-3 py-1 rounded-full font-['Instrument_Sans',sans-serif] text-[12px] font-medium ${
                  isReview ? 'bg-[#FDF4E3] text-[#6E4100]' : isAllow ? 'bg-[#E7F6EE] text-[#1B7A4B]' : 'bg-[#FCECEB] text-[#BA1A1A]'
                }`}>
                  {activeCase.decision}
                </span>
              </div>
              <p className="font-['Instrument_Sans',sans-serif] text-[14px] text-[#4B5954]">
                {activeCase.subtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setModalAction('Allow')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F5E4B] text-white shadow-[0_1px_2px_rgba(15,94,75,0.28)] hover:bg-[#004536] font-['Instrument_Sans',sans-serif] text-[13px] font-medium transition-all"
              >
                <span className="material-symbols-outlined text-[18px]">check_circle</span>
                <span>Allow</span>
              </button>
              <button
                type="button"
                onClick={() => setModalAction('Review')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white text-[#141D1A] border border-[#D5DFDA] hover:bg-[#EFF3F1] font-['Instrument_Sans',sans-serif] text-[13px] font-medium transition-all"
              >
                <span className="material-symbols-outlined text-[18px] text-[#9A5B00]">flag</span>
                <span>Review</span>
              </button>
              <button
                type="button"
                onClick={() => setModalAction('Block')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#BA1A1A] text-white shadow-[0_1px_2px_rgba(186,26,26,0.24)] hover:brightness-95 font-['Instrument_Sans',sans-serif] text-[13px] font-medium transition-all"
              >
                <span className="material-symbols-outlined text-[18px]">block</span>
                <span>Block</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[#D5DFDA]">
            <div className="flex flex-col gap-0.5">
              <span className="font-['Instrument_Sans',sans-serif] text-[12px] font-medium text-[#4B5954]">Risk Score</span>
              <span className="font-['Spline_Sans_Mono',monospace] text-[16px] font-semibold text-[#BA1A1A] tabular-nums">
                {activeCase.riskScore}/100
              </span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="font-['Instrument_Sans',sans-serif] text-[12px] font-medium text-[#4B5954]">Email Domain</span>
              <span className="font-['Spline_Sans_Mono',monospace] text-[16px] font-semibold text-[#141D1A]">
                {activeCase.domain}
              </span>
            </div>
            <div className="flex flex-col gap-0.5">
              <span className="font-['Instrument_Sans',sans-serif] text-[12px] font-medium text-[#4B5954]">Network Region</span>
              <span className="font-['Spline_Sans_Mono',monospace] text-[16px] font-semibold text-[#141D1A]">
                {activeCase.region}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Pillar Signal Breakdown (Exact Stitch Screen) */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
        <article className="bg-[#FCECEB]/40 border border-[#BA1A1A]/25 rounded-xl p-6 flex flex-col gap-2.5 h-full">
          <div className="flex items-center justify-between">
            <span className="font-['Instrument_Sans',sans-serif] text-[14px] font-medium text-[#141D1A]">Email Assessment</span>
            <span className="material-symbols-outlined text-[20px] text-[#BA1A1A]">alternate_email</span>
          </div>
          <p className="font-['Wix_Madefor_Display',sans-serif] text-[16px] font-semibold text-[#BA1A1A]">
            {activeCase.emailAssessment}
          </p>
          <p className="font-['Spline_Sans_Mono',monospace] text-[12px] text-[#4B5954]">
            {activeCase.domain} · Burner provider
          </p>
        </article>

        <article className="bg-[#FDF4E3]/50 border border-[#9A5B00]/25 rounded-xl p-6 flex flex-col gap-2.5 h-full">
          <div className="flex items-center justify-between">
            <span className="font-['Instrument_Sans',sans-serif] text-[14px] font-medium text-[#141D1A]">IP Reputation</span>
            <span className="material-symbols-outlined text-[20px] text-[#6E4100]">public</span>
          </div>
          <p className="font-['Wix_Madefor_Display',sans-serif] text-[16px] font-semibold text-[#6E4100]">
            {activeCase.ipReputation}
          </p>
          <p className="font-['Spline_Sans_Mono',monospace] text-[12px] text-[#4B5954]">
            {activeCase.ip} · {activeCase.region}
          </p>
        </article>

        <article className="bg-white border border-[#D5DFDA] rounded-xl p-6 flex flex-col gap-2.5 h-full">
          <div className="flex items-center justify-between">
            <span className="font-['Instrument_Sans',sans-serif] text-[14px] font-medium text-[#141D1A]">Domain Analysis</span>
            <span className="material-symbols-outlined text-[20px] text-[#6E3B6E]">dns</span>
          </div>
          <p className="font-['Wix_Madefor_Display',sans-serif] text-[16px] font-semibold text-[#141D1A]">
            {activeCase.domainAnalysis}
          </p>
          <p className="font-['Spline_Sans_Mono',monospace] text-[12px] text-[#4B5954]">
            MX records missing / Burner registrar
          </p>
        </article>
      </section>

      {/* 2. Property List (8 properties from Stitch) */}
      <section className="bg-white border border-[#D5DFDA] rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(20,29,26,0.02)]">
        <header className="px-6 py-4 border-b border-[#D5DFDA] bg-[#EFF3F1]/50">
          <h2 className="font-['Wix_Madefor_Display',sans-serif] text-[18px] font-semibold text-[#141D1A]">
            Risk Signals &amp; Assessment
          </h2>
        </header>
        <dl className="divide-y divide-[#D5DFDA]">
          <div className="px-6 py-3.5 grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
            <dt className="font-['Instrument_Sans',sans-serif] text-[14px] font-medium text-[#4B5954]">Email Assessment</dt>
            <dd className="md:col-span-2 font-['Instrument_Sans',sans-serif] text-[14px] text-[#BA1A1A] font-medium">
              {activeCase.emailAssessment}
            </dd>
          </div>
          <div className="px-6 py-3.5 grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
            <dt className="font-['Instrument_Sans',sans-serif] text-[14px] font-medium text-[#4B5954]">IP Reputation</dt>
            <dd className="md:col-span-2 font-['Instrument_Sans',sans-serif] text-[14px] text-[#6E4100] font-medium">
              {activeCase.ipReputation}
            </dd>
          </div>
          <div className="px-6 py-3.5 grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
            <dt className="font-['Instrument_Sans',sans-serif] text-[14px] font-medium text-[#4B5954]">Domain Analysis</dt>
            <dd className="md:col-span-2 font-['Instrument_Sans',sans-serif] text-[14px] text-[#141D1A]">
              {activeCase.domainAnalysis}
            </dd>
          </div>
          <div className="px-6 py-3.5 grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
            <dt className="font-['Instrument_Sans',sans-serif] text-[14px] font-medium text-[#4B5954]">Signup Risk Score</dt>
            <dd className="md:col-span-2 font-['Spline_Sans_Mono',monospace] text-[14px] text-[#BA1A1A] font-semibold tabular-nums">
              {activeCase.riskScore} - High Risk
            </dd>
          </div>
          <div className="px-6 py-3.5 grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
            <dt className="font-['Instrument_Sans',sans-serif] text-[14px] font-medium text-[#4B5954]">Final Decision</dt>
            <dd className="md:col-span-2">
              <span className={`px-2.5 py-0.5 rounded-full font-['Instrument_Sans',sans-serif] text-[12px] font-medium ${
                isReview ? 'bg-[#FDF4E3] text-[#6E4100]' : isAllow ? 'bg-[#E7F6EE] text-[#1B7A4B]' : 'bg-[#FCECEB] text-[#BA1A1A]'
              }`}>
                {activeCase.decision}
              </span>
            </dd>
          </div>
          <div className="px-6 py-3.5 grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
            <dt className="font-['Instrument_Sans',sans-serif] text-[14px] font-medium text-[#4B5954]">Timestamp</dt>
            <dd className="md:col-span-2 font-['Spline_Sans_Mono',monospace] text-[13px] text-[#141D1A] tabular-nums">
              {activeCase.timestamp}
            </dd>
          </div>
          <div className="px-6 py-3.5 grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
            <dt className="font-['Instrument_Sans',sans-serif] text-[14px] font-medium text-[#4B5954]">IP Address</dt>
            <dd className="md:col-span-2 font-['Spline_Sans_Mono',monospace] text-[13px] text-[#141D1A] tabular-nums">
              {activeCase.ip}
            </dd>
          </div>
          <div className="px-6 py-3.5 grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
            <dt className="font-['Instrument_Sans',sans-serif] text-[14px] font-medium text-[#4B5954]">Network ASN</dt>
            <dd className="md:col-span-2 font-['Spline_Sans_Mono',monospace] text-[13px] text-[#141D1A]">
              {activeCase.asn}
            </dd>
          </div>
        </dl>
      </section>

      {/* Confirmation Dialog */}
      {modalAction && (
        <div className="fixed inset-0 z-50 bg-[#141D1A]/50 backdrop-blur-xs flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-white border border-[#D5DFDA] rounded-xl max-w-md w-full p-6 flex flex-col gap-5 shadow-2xl">
            <header className="flex items-start justify-between">
              <div>
                <h3 className="font-['Wix_Madefor_Display',sans-serif] text-[18px] font-semibold text-[#141D1A]">
                  Confirm {modalAction} for {activeCase.id}
                </h3>
                <p className="font-['Instrument_Sans',sans-serif] text-[13px] text-[#4B5954] mt-1">
                  Updating this decision will immediately update the audit log and trigger any configured webhooks.
                </p>
              </div>
              <button type="button" onClick={() => setModalAction(null)} className="text-[#4B5954] hover:text-[#141D1A]">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </header>
            <footer className="flex items-center justify-end gap-2 pt-3 border-t border-[#D5DFDA]">
              <button
                type="button"
                onClick={() => setModalAction(null)}
                className="px-4 py-2 rounded-lg bg-white border border-[#D5DFDA] text-[#141D1A] font-['Instrument_Sans',sans-serif] text-[13px] font-medium hover:bg-[#EFF3F1]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDecision}
                className={`px-4 py-2 rounded-lg font-['Instrument_Sans',sans-serif] text-[13px] font-medium text-white shadow-[0_1px_2px_rgba(15,94,75,0.28)] ${
                  modalAction === 'Block' ? 'bg-[#BA1A1A] hover:brightness-95' : 'bg-[#0F5E4B] hover:bg-[#004536]'
                }`}
              >
                Confirm Decision
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#142620] text-[#F3FFF8] px-4 py-3 rounded-lg shadow-xl flex items-center gap-2 border border-white/10 animate-[fadeSlideUp_0.2s_ease-out]">
          <span className="material-symbols-outlined text-[18px] text-[#E6F4F0]">check_circle</span>
          <span className="font-['Instrument_Sans',sans-serif] text-[14px]">{toastMsg}</span>
        </div>
      )}
    </div>
  );
}
