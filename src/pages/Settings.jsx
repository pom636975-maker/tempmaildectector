import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import { getBillingUsage } from '../services/api';

export default function Settings() {
  const { user } = useAuth();
  const [billing, setBilling] = useState(null);
  useEffect(() => {
    getBillingUsage().then(setBilling).catch(() => {});
  }, []);
  const [profile, setProfile] = useState({
    name: user?.full_name || user?.name || user?.fullName || user?.email?.split('@')[0] || '',
    email: user?.email || '',
    company: user?.company || '',
    lead: user?.full_name || user?.name || user?.email?.split('@')[0] || ''
  });
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(true);
  const [saved, setSaved] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [notifications, setNotifications] = useState({
    highRiskEmail: true,
    weeklyDigest: true,
    apiAlerts: false,
    reviewQueue: true,
  });

  const save = (e) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const copySecret = () => {
    navigator.clipboard.writeText('whsec_9f8b7291a4c02948bb1123e2a');
    setCopiedSecret(true);
    setTimeout(() => setCopiedSecret(false), 2000);
  };

  return (
    <div className="flex flex-col gap-8 pb-12 max-w-[960px] w-full mx-auto">
      {/* Page Header */}
      <section className="flex flex-col gap-1">
        <span className="font-['Instrument_Sans',sans-serif] text-[12px] font-medium text-[#4B5954]">
          Preferences &amp; Governance
        </span>
        <h2 className="font-['Wix_Madefor_Display',sans-serif] text-[30px] leading-[36px] font-semibold text-[#141D1A]">
          Account Settings
        </h2>
        <p className="font-['Instrument_Sans',sans-serif] text-[14px] leading-[20px] text-[#4B5954]">
          Configure company profile, security policies, webhook secrets, and alert preferences.
        </p>
      </section>

      {/* Organization Group (Exact Stitch Screen) */}
      <section className="bg-white border border-[#D5DFDA] rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(20,29,26,0.02)]">
        <header className="px-6 py-4 border-b border-[#D5DFDA] bg-[#EFF3F1]/50">
          <h2 className="font-['Wix_Madefor_Display',sans-serif] text-[18px] font-semibold text-[#141D1A]">
            Organization
          </h2>
        </header>
        <ul className="divide-y divide-[#D5DFDA]">
          <li className="px-6 py-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-col gap-0.5">
              <span className="font-['Instrument_Sans',sans-serif] text-[14px] font-semibold text-[#141D1A]">Organization Name</span>
              <span className="font-['Instrument_Sans',sans-serif] text-[13px] text-[#4B5954]">
                Legal entity associated with your Stravotech risk intelligence contract
              </span>
            </div>
            <input
              type="text"
              value={profile.company}
              onChange={(e) => setProfile(p => ({ ...p, company: e.target.value }))}
              className="px-3 py-1.5 rounded-lg border border-[#D5DFDA] text-[#141D1A] font-['Instrument_Sans',sans-serif] text-[14px] w-48 focus:border-[#0F5E4B] focus:ring-1 focus:ring-[#0F5E4B]"
            />
          </li>
          <li className="px-6 py-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-col gap-0.5">
              <span className="font-['Instrument_Sans',sans-serif] text-[14px] font-semibold text-[#141D1A]">Risk Operations Lead</span>
              <span className="font-['Instrument_Sans',sans-serif] text-[13px] text-[#4B5954]">
                Primary contact for signup risk alerts and escalation policies
              </span>
            </div>
            <span className="font-['Instrument_Sans',sans-serif] text-[14px] font-medium text-[#141D1A]">
              {profile.lead}
            </span>
          </li>
          <li className="px-6 py-4 flex flex-wrap items-center justify-between gap-4 hover:bg-[#EFF3F1]/50 transition-colors">
            <div className="flex flex-col gap-0.5">
              <span className="font-['Instrument_Sans',sans-serif] text-[14px] font-semibold text-[#141D1A]">Billing Tier</span>
              <span className="font-['Instrument_Sans',sans-serif] text-[13px] text-[#4B5954]">
                Current plan governing your signup volume and API rate limits
              </span>
            </div>
            <Link to="/dashboard/billing" className="flex items-center gap-1 text-[#0F5E4B] hover:underline font-['Instrument_Sans',sans-serif] text-[14px] font-medium">
              <span>{billing?.current_plan || billing?.plan_name || 'Free'} ({(billing?.monthly_limit ?? 10).toLocaleString()} checks/mo)</span>
              <span className="material-symbols-outlined text-[18px]">chevron_right</span>
            </Link>
          </li>
        </ul>
      </section>

      {/* Security Group (Exact Stitch Screen) */}
      <section className="bg-white border border-[#D5DFDA] rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(20,29,26,0.02)]">
        <header className="px-6 py-4 border-b border-[#D5DFDA] bg-[#EFF3F1]/50">
          <h2 className="font-['Wix_Madefor_Display',sans-serif] text-[18px] font-semibold text-[#141D1A]">
            Security
          </h2>
        </header>
        <ul className="divide-y divide-[#D5DFDA]">
          <li className="px-6 py-4 flex flex-wrap items-center justify-between gap-4 hover:bg-[#EFF3F1]/50 transition-colors">
            <div className="flex flex-col gap-0.5">
              <span className="font-['Instrument_Sans',sans-serif] text-[14px] font-semibold text-[#141D1A]">IP Reputation Thresholds</span>
              <span className="font-['Instrument_Sans',sans-serif] text-[13px] text-[#4B5954]">
                Global edge node sensitivity for blocking high-risk proxies and VPNs
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#E6F4F0] text-[#004536] font-['Instrument_Sans',sans-serif] text-[12px] font-medium">
                Strict (Score &gt; 75)
              </span>
              <span className="material-symbols-outlined text-[18px] text-[#4B5954]">chevron_right</span>
            </div>
          </li>

          <li className="px-6 py-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-col gap-0.5">
              <span className="font-['Instrument_Sans',sans-serif] text-[14px] font-semibold text-[#141D1A]">Webhook Signing Secret</span>
              <span className="font-['Instrument_Sans',sans-serif] text-[13px] text-[#4B5954]">
                Secret key used to verify incoming decision payloads
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-['Spline_Sans_Mono',monospace] text-[13px] text-[#141D1A] bg-[#EFF3F1] border border-[#D5DFDA] px-3 py-1 rounded-md">
                whsec_9f8b...3e2a
              </span>
              <button
                type="button"
                onClick={copySecret}
                className="p-1.5 rounded-lg border border-[#D5DFDA] bg-white text-[#4B5954] hover:text-[#0F5E4B] hover:bg-[#EFF3F1] transition-colors"
                title="Copy webhook secret"
              >
                <span className="material-symbols-outlined text-[16px]">
                  {copiedSecret ? 'check' : 'content_copy'}
                </span>
              </button>
            </div>
          </li>

          <li className="px-6 py-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-col gap-0.5">
              <span className="font-['Instrument_Sans',sans-serif] text-[14px] font-semibold text-[#141D1A]">Two-Factor Authentication</span>
              <span className="font-['Instrument_Sans',sans-serif] text-[13px] text-[#4B5954]">
                Mandatory sign-in verification for all operator accounts
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-['Instrument_Sans',sans-serif] text-[13px] font-medium text-[#1B7A4B]">
                {twoFactorEnabled ? 'Enabled (Hardware Key)' : 'Disabled'}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={twoFactorEnabled}
                onClick={() => setTwoFactorEnabled(!twoFactorEnabled)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#0F5E4B] ${
                  twoFactorEnabled ? 'bg-[#0F5E4B]' : 'bg-[#D5DFDA]'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow mt-0.5 ml-0.5 transition duration-200 ease-in-out ${
                    twoFactorEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </li>
        </ul>
      </section>

      {/* Operator Profile Details */}
      <section className="bg-white border border-[#D5DFDA] rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(20,29,26,0.02)]">
        <header className="px-6 py-4 border-b border-[#D5DFDA] bg-[#EFF3F1]/50">
          <h2 className="font-['Wix_Madefor_Display',sans-serif] text-[18px] font-semibold text-[#141D1A]">
            Operator Profile &amp; Notifications
          </h2>
        </header>

        <form onSubmit={save} className="p-6 flex flex-col gap-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="font-['Instrument_Sans',sans-serif] text-[13px] font-medium text-[#141D1A] block mb-1">
                Full Name
              </label>
              <input
                type="text"
                value={profile.name}
                onChange={(e) => setProfile(p => ({ ...p, name: e.target.value }))}
                className="w-full px-3.5 py-2 rounded-lg border border-[#D5DFDA] text-[#141D1A] font-['Instrument_Sans',sans-serif] text-[14px] focus:border-[#0F5E4B] focus:ring-1 focus:ring-[#0F5E4B]"
              />
            </div>

            <div>
              <label className="font-['Instrument_Sans',sans-serif] text-[13px] font-medium text-[#141D1A] block mb-1">
                Email Address
              </label>
              <input
                type="email"
                value={profile.email}
                disabled
                className="w-full px-3.5 py-2 rounded-lg border border-[#D5DFDA] bg-[#EFF3F1] text-[#4B5954] font-['Instrument_Sans',sans-serif] text-[14px] cursor-not-allowed"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-[#D5DFDA]">
            <span className="font-['Instrument_Sans',sans-serif] text-[14px] font-semibold text-[#141D1A] block mb-3">
              Email Notifications
            </span>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[
                { key: 'highRiskEmail', label: 'High-Risk Alerts', desc: 'Alert when a score ≥ 80 is detected' },
                { key: 'weeklyDigest', label: 'Weekly Protection Digest', desc: 'Summary of blocked disposable signups' },
                { key: 'apiAlerts', label: 'API Quota Alerts', desc: 'Warn when monthly volume reaches 90%' },
                { key: 'reviewQueue', label: 'Review Queue Pending', desc: 'Daily notification for held signups' },
              ].map((n) => (
                <label key={n.key} className="flex items-start gap-3 p-3 rounded-lg border border-[#D5DFDA] hover:bg-[#EFF3F1]/50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={notifications[n.key]}
                    onChange={(e) => setNotifications(prev => ({ ...prev, [n.key]: e.target.checked }))}
                    className="mt-0.5 rounded border-[#D5DFDA] text-[#0F5E4B] focus:ring-[#0F5E4B]"
                  />
                  <div>
                    <span className="font-['Instrument_Sans',sans-serif] text-[14px] font-semibold text-[#141D1A] block">
                      {n.label}
                    </span>
                    <span className="font-['Instrument_Sans',sans-serif] text-[12px] text-[#4B5954]">
                      {n.desc}
                    </span>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="font-['Instrument_Sans',sans-serif] text-[13px] text-[#4B5954]">
              {saved && '✓ Settings saved successfully'}
            </span>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#0F5E4B] text-white hover:bg-[#004536] font-['Instrument_Sans',sans-serif] text-[14px] font-medium shadow-[0_1px_2px_rgba(15,94,75,0.28)] transition-all"
            >
              {saved ? 'Saved!' : 'Save Changes'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
