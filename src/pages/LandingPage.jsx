import { Link } from 'react-router-dom';
import { useState, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { joinEarlyAccess } from '../services/api';
import {
  Shield,
  Check,
  Copy,
  ChevronDown,
  Menu,
  X,
  Search,
  ArrowRight,
  Code,
} from 'lucide-react';

const SCENARIOS = {
  review: {
    id: 'review',
    tabLabel: 'ops@tempmail.net',
    identity: 'ops@tempmail.net · 54.210.88.19',
    signupId: 'usr_9982410a_reg',
    score: 84,
    riskLabel: '84 / 100 · Elevated Risk',
    offset: 40.2,
    ringColor: '#9A5B00',
    pillBg: 'bg-[#FDF4E3]',
    pillText: 'text-[#6E4100]',
    dotBg: 'bg-[#9A5B00]',
    decisionText: 'Review',
    email: 'Disposable domain',
    emailW: '88%',
    emailColor: 'text-[#BA1A1A]',
    emailBarColor: 'bg-[#BA1A1A]',
    ip: 'Datacenter IP (AWS)',
    ipW: '76%',
    ipColor: 'text-[#6E4100]',
    ipBarColor: 'bg-[#9A5B00]',
    domain: 'Age 4d · Missing MX',
    domainW: '82%',
    domainColor: 'text-[#141D1A]',
    domainBarColor: 'bg-[#6E3B6E]',
    json: `{
  "signup_id": "usr_9982410a_reg",
  "decision": "review",
  "risk_score": 84,
  "email_assessment": "Disposable domain detected (tempmail.net)",
  "ip_reputation": "Datacenter IP range (AWS us-east-1)",
  "domain_analysis": "Registered 4 days ago, MX records missing"
}`,
  },
  block: {
    id: 'block',
    tabLabel: 'alex.k@protonmail.ch',
    identity: 'alex.k@protonmail.ch · 185.220.101.4',
    signupId: 'sig_99a81b2e',
    score: 94,
    riskLabel: '94 / 100 · High Risk',
    offset: 15.1,
    ringColor: '#BA1A1A',
    pillBg: 'bg-[#FCECEB]',
    pillText: 'text-[#BA1A1A]',
    dotBg: 'bg-[#BA1A1A]',
    decisionText: 'Block',
    email: 'Known burner provider',
    emailW: '95%',
    emailColor: 'text-[#BA1A1A]',
    emailBarColor: 'bg-[#BA1A1A]',
    ip: 'Tor Exit Node (185.220.101.4)',
    ipW: '92%',
    ipColor: 'text-[#BA1A1A]',
    ipBarColor: 'bg-[#BA1A1A]',
    domain: 'High-risk relay',
    domainW: '90%',
    domainColor: 'text-[#BA1A1A]',
    domainBarColor: 'bg-[#BA1A1A]',
    json: `{
  "signup_id": "sig_99a81b2e",
  "decision": "block",
  "risk_score": 94,
  "email_assessment": "Disposable email detected",
  "ip_reputation": "Tor exit node match",
  "domain_analysis": "High-risk relay domain"
}`,
  },
  allow: {
    id: 'allow',
    tabLabel: 'marcus.t@acme-logistics.com',
    identity: 'marcus.t@acme-logistics.com · 198.51.100.14',
    signupId: 'sig_77e63d4f',
    score: 12,
    riskLabel: '12 / 100 · Low Risk',
    offset: 221.1,
    ringColor: '#1B7A4B',
    pillBg: 'bg-[#E7F6EE]',
    pillText: 'text-[#1B7A4B]',
    dotBg: 'bg-[#1B7A4B]',
    decisionText: 'Allow',
    email: 'Corporate domain verified',
    emailW: '12%',
    emailColor: 'text-[#1B7A4B]',
    emailBarColor: 'bg-[#1B7A4B]',
    ip: 'Clean residential ISP',
    ipW: '8%',
    ipColor: 'text-[#1B7A4B]',
    ipBarColor: 'bg-[#1B7A4B]',
    domain: 'Established · Valid MX',
    domainW: '10%',
    domainColor: 'text-[#1B7A4B]',
    domainBarColor: 'bg-[#1B7A4B]',
    json: `{
  "signup_id": "sig_77e63d4f",
  "decision": "allow",
  "risk_score": 12,
  "email_assessment": "Corporate domain verified",
  "ip_reputation": "Clean ISP reputation",
  "domain_analysis": "Established domain with valid MX"
}`,
  },
};

const CODE_TABS = {
  curl: `curl -X POST https://api.stravotech.com/v1/signups/check \\
  -H "Authorization: Bearer stv_live_..." \\
  -H "Content-Type: application/json" \\
  -d '{
    "email": "marcus.t@acme-logistics.com",
    "ip_address": "198.51.100.14",
    "signup_id": "sig_77e63d4f"
  }'`,
  typescript: `// Next.js Edge / Cloudflare Workers
import { Stravotech } from '@stravotech/edge';

const client = new Stravotech({ apiKey: process.env.STRAVOTECH_KEY });

export async function middleware(request: Request) {
  const { email, ip } = await request.clone().json();
  const res = await client.verifySignup({ email, ip });

  if (res.decision === 'block') {
    return Response.json({ error: 'Signup blocked: disposable address' }, { status: 403 });
  }
}`,
  python: `# FastAPI / Python
import httpx
from fastapi import FastAPI, HTTPException, Request

app = FastAPI()

@app.post("/v1/register")
async def register_user(request: Request):
    data = await request.json()
    async with httpx.AsyncClient() as client:
        r = await client.post(
            "https://api.stravotech.com/v1/signups/check",
            headers={"Authorization": "Bearer stv_live_..."},
            json={"email": data["email"], "ip_address": request.client.host}
        )
        verdict = r.json()
    if verdict.get("decision") == "block":
        raise HTTPException(status_code=403, detail="Signup rejected")`,
};

export default function LandingPage() {
  const { user } = useAuth();

  // Selected scenario
  const [activeScenarioKey, setActiveScenarioKey] = useState('review');
  const [customEmail, setCustomEmail] = useState('');
  const [activeCodeLang, setActiveCodeLang] = useState('curl');
  const [copiedCode, setCopiedCode] = useState(false);

  // Early Access / Waitlist Form
  const [waitlistEmail, setWaitlistEmail] = useState('');
  const [waitlistStatus, setWaitlistStatus] = useState(null);
  const [waitlistMsg, setWaitlistMsg] = useState('');

  // Mobile menu toggle
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // FAQ Accordion State
  const [openFaq, setOpenFaq] = useState(0);

  // Current scenario calculation
  const activeScenario = useMemo(() => {
    if (!customEmail) return SCENARIOS[activeScenarioKey];

    const lower = customEmail.toLowerCase().trim();
    if (
      lower.includes('temp') ||
      lower.includes('mail') ||
      lower.includes('dispostable') ||
      lower.includes('guerrilla') ||
      lower.includes('10minute') ||
      lower.includes('shark') ||
      lower.includes('throwaway')
    ) {
      return {
        id: 'custom-blocked',
        tabLabel: customEmail,
        identity: `${customEmail} · 185.220.101.4`,
        signupId: 'usr_custom_reg',
        score: 96,
        riskLabel: '96 / 100 · High Risk',
        offset: 10.0,
        ringColor: '#BA1A1A',
        pillBg: 'bg-[#FCECEB]',
        pillText: 'text-[#BA1A1A]',
        dotBg: 'bg-[#BA1A1A]',
        decisionText: 'Block',
        email: 'Disposable domain',
        emailW: '98%',
        emailColor: 'text-[#BA1A1A]',
        emailBarColor: 'bg-[#BA1A1A]',
        ip: 'High churn datacenter',
        ipW: '90%',
        ipColor: 'text-[#BA1A1A]',
        ipBarColor: 'bg-[#BA1A1A]',
        domain: 'Burner relay domain',
        domainW: '94%',
        domainColor: 'text-[#BA1A1A]',
        domainBarColor: 'bg-[#BA1A1A]',
        json: `{\n  "signup_id": "usr_custom_reg",\n  "decision": "block",\n  "risk_score": 96,\n  "email_assessment": "Disposable domain detected (${customEmail})",\n  "ip_reputation": "High churn datacenter IP",\n  "domain_analysis": "Active disposable mailbox provider"\n}`,
      };
    }

    if (lower.includes('+')) {
      return {
        id: 'custom-alias',
        tabLabel: customEmail,
        identity: `${customEmail} · 54.210.88.19`,
        signupId: 'usr_custom_reg',
        score: 65,
        riskLabel: '65 / 100 · Elevated Risk',
        offset: 87.9,
        ringColor: '#9A5B00',
        pillBg: 'bg-[#FDF4E3]',
        pillText: 'text-[#6E4100]',
        dotBg: 'bg-[#9A5B00]',
        decisionText: 'Review',
        email: 'Sub-addressing (+alias)',
        emailW: '68%',
        emailColor: 'text-[#6E4100]',
        emailBarColor: 'bg-[#9A5B00]',
        ip: 'Datacenter / Cloud Proxy',
        ipW: '60%',
        ipColor: 'text-[#6E4100]',
        ipBarColor: 'bg-[#9A5B00]',
        domain: 'Valid MX · Loop Detected',
        domainW: '65%',
        domainColor: 'text-[#6E3B6E]',
        domainBarColor: 'bg-[#6E3B6E]',
        json: `{\n  "signup_id": "usr_custom_reg",\n  "decision": "review",\n  "risk_score": 65,\n  "email_assessment": "Plus-addressing detected (canonical mapping needed)",\n  "ip_reputation": "Cloud proxy range",\n  "domain_analysis": "Established domain"\n}`,
      };
    }

    return {
      id: 'custom-clean',
      tabLabel: customEmail,
      identity: `${customEmail} · 198.51.100.14`,
      signupId: 'usr_custom_reg',
      score: 8,
      riskLabel: '8 / 100 · Low Risk',
      offset: 231.1,
      ringColor: '#1B7A4B',
      pillBg: 'bg-[#E7F6EE]',
      pillText: 'text-[#1B7A4B]',
      dotBg: 'bg-[#1B7A4B]',
      decisionText: 'Allow',
      email: 'Clean mailbox verified',
      emailW: '8%',
      emailColor: 'text-[#1B7A4B]',
      emailBarColor: 'bg-[#1B7A4B]',
      ip: 'Clean residential ISP',
      ipW: '5%',
      ipColor: 'text-[#1B7A4B]',
      ipBarColor: 'bg-[#1B7A4B]',
      domain: 'Established · Valid SPF/DKIM',
      domainW: '6%',
      domainColor: 'text-[#1B7A4B]',
      domainBarColor: 'bg-[#1B7A4B]',
      json: `{\n  "signup_id": "usr_custom_reg",\n  "decision": "allow",\n  "risk_score": 8,\n  "email_assessment": "Verified mailbox",\n  "ip_reputation": "Clean residential ISP",\n  "domain_analysis": "Established domain with valid MX"\n}`,
    };
  }, [customEmail, activeScenarioKey]);

  const handleCopyCode = () => {
    navigator.clipboard.writeText(CODE_TABS[activeCodeLang]);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleWaitlistSubmit = async (e) => {
    e.preventDefault();
    if (!waitlistEmail || !waitlistEmail.includes('@')) {
      setWaitlistStatus('error');
      setWaitlistMsg('Please enter a valid work email.');
      return;
    }
    setWaitlistStatus('loading');
    setWaitlistMsg('');
    try {
      const res = await joinEarlyAccess(waitlistEmail.trim());
      setWaitlistStatus('success');
      setWaitlistMsg(res?.message || 'Access granted! Your API trial credentials have been sent.');
      setWaitlistEmail('');
    } catch (err) {
      setWaitlistStatus('error');
      setWaitlistMsg(err?.message || 'Failed to submit. Please try again.');
    }
  };

  const faqs = [
    {
      q: 'How does Stravotech detect disposable emails before account creation?',
      a: 'We evaluate every incoming signup against a real-time Bloom filter of 480,000+ burner domains, catch-all forwarders, and DNS records. The check finishes in sub-14ms without adding latency to your registration flow.',
    },
    {
      q: 'Can it strip Gmail and Outlook +alias trial loopers?',
      a: 'Yes. Stravotech automatically canonicalizes addresses by stripping provider tags (e.g. user+1@gmail.com becomes user@gmail.com) and normalizing Unicode periods so abusive users cannot repeatedly claim trial credits.',
    },
    {
      q: 'How does it integrate with our existing backend or auth provider?',
      a: 'Call our POST /v1/signups/check endpoint from your backend signup controller, Next.js Edge Middleware, or auth webhook (Clerk, Supabase, Auth0). We return an instant Allow, Review, or Block verdict.',
    },
    {
      q: 'Does Stravotech require client-side CAPTCHAs or scripts?',
      a: 'No. Stravotech runs entirely server-to-server or at the edge. Legitimate users experience zero puzzles, image clicking, or UI friction.',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F7FAF7] text-[#141D1A] font-['Instrument_Sans',sans-serif] antialiased selection:bg-[#E6F4F0] selection:text-[#004536]">
      {/* Top Nav Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#D5DFDA]">
        <div className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F5E4B] rounded-md"
          >
            <span className="w-8 h-8 rounded-md bg-[#0F5E4B] text-white flex items-center justify-center shadow-[0_1px_2px_rgba(15,94,75,0.28)]">
              <Shield className="w-4 h-4" />
            </span>
            <span className="font-['Wix_Madefor_Display',sans-serif] font-bold text-lg text-[#141D1A] tracking-tight">
              Stravotech
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium" aria-label="Primary">
            <a href="#product" className="text-[#4B5954] hover:text-[#0F5E4B] transition-colors">
              Product
            </a>
            <a href="#workflow" className="text-[#4B5954] hover:text-[#0F5E4B] transition-colors">
              API
            </a>
            <a href="#decision-routing" className="text-[#4B5954] hover:text-[#0F5E4B] transition-colors">
              Workflow
            </a>
            <a href="#faq" className="text-[#4B5954] hover:text-[#0F5E4B] transition-colors">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            {user ? (
              <Link
                to="/dashboard"
                className="font-medium text-sm text-white bg-[#0F5E4B] hover:bg-[#004536] px-4 py-2 rounded-md shadow-xs transition-colors"
              >
                Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="font-medium text-sm text-[#4B5954] hover:text-[#141D1A] px-3 py-1.5 rounded-md whitespace-nowrap transition-colors"
                >
                  Sign in
                </Link>
                <a
                  href="#cta"
                  className="group inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md bg-[#0F5E4B] text-white shadow-[0_1px_2px_rgba(15,94,75,0.28),inset_0_1px_0_rgba(255,255,255,0.18)] hover:bg-[#004536] hover:-translate-y-px active:translate-y-0 active:scale-[0.98] font-medium text-sm whitespace-nowrap transition-all"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                </a>
              </>
            )}

            {/* Mobile menu button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-1.5 rounded-md text-[#4B5954] hover:text-[#141D1A] hover:bg-slate-100"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu dropdown */}
        {mobileMenuOpen && (
          <div className="md:hidden px-4 pt-2 pb-5 bg-white border-b border-[#D5DFDA] space-y-2">
            <a
              href="#product"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-1.5 text-sm font-medium text-[#4B5954] hover:text-[#0F5E4B]"
            >
              Product
            </a>
            <a
              href="#workflow"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-1.5 text-sm font-medium text-[#4B5954] hover:text-[#0F5E4B]"
            >
              API
            </a>
            <a
              href="#decision-routing"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-1.5 text-sm font-medium text-[#4B5954] hover:text-[#0F5E4B]"
            >
              Workflow
            </a>
            <a
              href="#faq"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-1.5 text-sm font-medium text-[#4B5954] hover:text-[#0F5E4B]"
            >
              FAQ
            </a>
            <div className="pt-3 border-t border-[#D5DFDA] flex flex-col gap-2">
              <Link
                to="/login"
                className="w-full text-center py-2 text-sm font-medium text-[#4B5954] hover:bg-slate-50 rounded-md"
              >
                Sign in
              </Link>
              <a
                href="#cta"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center py-2 text-sm font-medium text-white bg-[#0F5E4B] rounded-md shadow-xs"
              >
                Get Started
              </a>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* Hero Section with Layered Interactive Signup-Analysis Flow */}
        <section className="border-b border-[#D5DFDA] bg-white relative overflow-hidden">
          <div className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Hero Column */}
            <div className="lg:col-span-5 flex flex-col gap-6 items-start reveal-up">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E6F4F0] text-[#004536] border border-[#0F5E4B]/15">
                <span className="w-1.5 h-1.5 rounded-full bg-[#0F5E4B] pulse-dot"></span>
                <span className="font-['Spline_Sans_Mono',monospace] text-xs font-medium">
                  Signup Risk Protection · Sample Demo
                </span>
              </div>

              <h1 className="font-['Wix_Madefor_Display',sans-serif] text-4xl sm:text-5xl lg:text-[52px] font-bold text-[#141D1A] leading-[1.12] tracking-tight">
                Know who's really signing up.
              </h1>

              <p className="text-base sm:text-lg text-[#4B5954] max-w-prose leading-relaxed">
                Understand signup risk with email, IP and domain intelligence before automated signups burn your trial quotas or pollute your database.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href="#cta"
                  className="group inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-[#0F5E4B] text-white shadow-[0_1px_2px_rgba(15,94,75,0.28),inset_0_1px_0_rgba(255,255,255,0.18)] hover:bg-[#004536] hover:-translate-y-px active:translate-y-0 active:scale-[0.98] transition-all font-medium text-sm"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                </a>
                <a
                  href="#workflow"
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-white text-[#141D1A] border border-[#D5DFDA] shadow-xs hover:bg-[#E6F4F0]/45 hover:border-[#0F5E4B]/40 hover:text-[#004536] hover:-translate-y-px active:translate-y-0 active:scale-[0.98] transition-all font-medium text-sm"
                >
                  <Code className="w-4 h-4 text-[#0F5E4B]" />
                  <span>Explore the API</span>
                </a>
              </div>
            </div>

            {/* Right Hero Column: Layered Interactive Signup-Analysis Preview */}
            <div className="lg:col-span-7 reveal-up">
              <div className="bg-[#F7FAF7] border border-[#D5DFDA] rounded-xl overflow-hidden shadow-[0_14px_36px_rgba(20,29,26,0.07)]">
                {/* Scenario Switcher Bar */}
                <div className="bg-[#EFF3F1] border-b border-[#D5DFDA] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Sample signup checks">
                    {Object.values(SCENARIOS).map((scenario) => {
                      const isActive = activeScenario.id === scenario.id && !customEmail;
                      return (
                        <button
                          key={scenario.id}
                          type="button"
                          onClick={() => {
                            setActiveScenarioKey(scenario.id);
                            setCustomEmail('');
                          }}
                          className={`px-3 py-1 rounded-md font-['Spline_Sans_Mono',monospace] text-xs transition-colors ${
                            isActive
                              ? 'bg-white text-[#141D1A] border border-[#D5DFDA] shadow-xs font-semibold'
                              : 'text-[#4B5954] hover:text-[#141D1A]'
                          }`}
                        >
                          {scenario.tabLabel}
                        </button>
                      );
                    })}
                  </div>
                  <span className="text-xs font-medium text-[#4B5954]">Sample Preview</span>
                </div>

                {/* Custom Test Input Bar */}
                <div className="bg-white px-4 py-2.5 border-b border-[#D5DFDA] flex items-center gap-2">
                  <Search className="w-3.5 h-3.5 text-[#4B5954] shrink-0" />
                  <input
                    type="text"
                    value={customEmail}
                    onChange={(e) => setCustomEmail(e.target.value)}
                    placeholder="Or test custom email (e.g. founder+trial@gmail.com)..."
                    className="w-full text-xs font-['Spline_Sans_Mono',monospace] text-[#141D1A] placeholder:text-[#4B5954]/60 bg-transparent focus:outline-none"
                  />
                  {customEmail && (
                    <button
                      type="button"
                      onClick={() => setCustomEmail('')}
                      className="text-[11px] text-[#4B5954] hover:text-[#141D1A] px-1.5 py-0.5 rounded"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {/* 3-Layer Analysis Pipeline */}
                <div className="p-5 sm:p-6 flex flex-col gap-3">
                  {/* Layer 1: Signup Identity */}
                  <div className="bg-white border border-[#D5DFDA] rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-md bg-[#E6F4F0] text-[#0F5E4B] flex items-center justify-center shrink-0">
                        <Search className="w-4 h-4" />
                      </span>
                      <div className="flex flex-col">
                        <span className="text-xs font-medium text-[#4B5954]">Signup Identity</span>
                        <span className="font-['Spline_Sans_Mono',monospace] text-sm text-[#141D1A]">
                          {activeScenario.identity}
                        </span>
                      </div>
                    </div>
                    <span className="font-['Spline_Sans_Mono',monospace] text-xs text-[#4B5954] bg-[#EFF3F1] px-2 py-0.5 rounded">
                      {activeScenario.signupId}
                    </span>
                  </div>

                  {/* Connector Arrow Down */}
                  <div className="flex justify-center -my-1" aria-hidden="true">
                    <div className="flex flex-col items-center">
                      <span className="w-px h-3 bg-[#0F5E4B]/40"></span>
                      <ChevronDown className="w-3.5 h-3.5 text-[#0F5E4B] -mt-1" />
                    </div>
                  </div>

                  {/* Layer 2: Email, IP & Domain Intelligence */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="bg-white border border-[#D5DFDA] rounded-lg p-3 flex flex-col gap-1">
                      <div className="flex items-center justify-between text-xs text-[#4B5954]">
                        <span>Email Intelligence</span>
                        <span className="text-[#0F5E4B]">@</span>
                      </div>
                      <span className={`font-['Spline_Sans_Mono',monospace] text-xs ${activeScenario.emailColor}`}>
                        {activeScenario.email}
                      </span>
                      <div className="h-1.5 rounded-full bg-[#EFF3F1] overflow-hidden mt-1">
                        <div
                          className={`h-full ${activeScenario.emailBarColor} rounded-full transition-all duration-300`}
                          style={{ width: activeScenario.emailW }}
                        ></div>
                      </div>
                    </div>

                    <div className="bg-white border border-[#D5DFDA] rounded-lg p-3 flex flex-col gap-1">
                      <div className="flex items-center justify-between text-xs text-[#4B5954]">
                        <span>IP Reputation</span>
                        <span className="text-[#0F5E4B]">🌐</span>
                      </div>
                      <span className={`font-['Spline_Sans_Mono',monospace] text-xs ${activeScenario.ipColor}`}>
                        {activeScenario.ip}
                      </span>
                      <div className="h-1.5 rounded-full bg-[#EFF3F1] overflow-hidden mt-1">
                        <div
                          className={`h-full ${activeScenario.ipBarColor} rounded-full transition-all duration-300`}
                          style={{ width: activeScenario.ipW }}
                        ></div>
                      </div>
                    </div>

                    <div className="bg-white border border-[#D5DFDA] rounded-lg p-3 flex flex-col gap-1">
                      <div className="flex items-center justify-between text-xs text-[#4B5954]">
                        <span>Domain Analysis</span>
                        <span className="text-[#0F5E4B]">DNS</span>
                      </div>
                      <span className={`font-['Spline_Sans_Mono',monospace] text-xs ${activeScenario.domainColor}`}>
                        {activeScenario.domain}
                      </span>
                      <div className="h-1.5 rounded-full bg-[#EFF3F1] overflow-hidden mt-1">
                        <div
                          className={`h-full ${activeScenario.domainBarColor} rounded-full transition-all duration-300`}
                          style={{ width: activeScenario.domainW }}
                        ></div>
                      </div>
                    </div>
                  </div>

                  {/* Connector Arrow Down */}
                  <div className="flex justify-center -my-1" aria-hidden="true">
                    <div className="flex flex-col items-center">
                      <span className="w-px h-3 bg-[#0F5E4B]/40"></span>
                      <ChevronDown className="w-3.5 h-3.5 text-[#0F5E4B] -mt-1" />
                    </div>
                  </div>

                  {/* Layer 3: Risk Score Gauge & Final Decision */}
                  <div className="bg-white border border-[#D5DFDA] rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      {/* SVG Gauge */}
                      <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
                        <svg className="w-14 h-14 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                          <circle cx="50" cy="50" r="40" fill="none" stroke="#EFF3F1" strokeWidth="11" />
                          <circle
                            cx="50"
                            cy="50"
                            r="40"
                            fill="none"
                            stroke={activeScenario.ringColor}
                            strokeWidth="11"
                            strokeLinecap="round"
                            strokeDasharray="251.2"
                            strokeDashoffset={activeScenario.offset}
                            style={{ transition: 'stroke-dashoffset 0.35s ease, stroke 0.25s ease' }}
                          />
                        </svg>
                        <span className="absolute font-['Wix_Madefor_Display',sans-serif] font-bold text-sm text-[#141D1A] tabular-nums">
                          {activeScenario.score}
                        </span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-xs text-[#4B5954]">Risk Score</span>
                        <span className="font-semibold text-sm text-[#141D1A]">
                          {activeScenario.riskLabel}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      <span className="text-xs text-[#4B5954]">Final Decision</span>
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-medium text-xs ${activeScenario.pillBg} ${activeScenario.pillText}`}
                      >
                        <span className={`w-2 h-2 rounded-full ${activeScenario.dotBg}`}></span>
                        <span>{activeScenario.decisionText}</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Live API Contract Preview in Dark Pine Box */}
                <div className="bg-[#142620] text-[#F3FFF8] px-5 py-4 font-['Spline_Sans_Mono',monospace] text-xs overflow-x-auto leading-relaxed border-t border-[#D5DFDA]">
                  <pre className="m-0">
                    <code>{activeScenario.json}</code>
                  </pre>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Signal Intelligence Section */}
        <section id="product" className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5 flex flex-col gap-4">
            <span className="font-['Spline_Sans_Mono',monospace] text-xs font-semibold text-[#0F5E4B] uppercase tracking-wider">
              Signal Intelligence
            </span>
            <h2 className="font-['Wix_Madefor_Display',sans-serif] text-3xl sm:text-4xl font-bold text-[#141D1A] tracking-tight">
              Every signup evaluated before account creation
            </h2>
            <p className="text-base text-[#4B5954] leading-relaxed">
              Combine email hygiene, IP reputation, and domain checks into a transparent risk score and an immediate Allow, Review, or Block decision.
            </p>

            <div className="divide-y divide-[#D5DFDA] border-y border-[#D5DFDA] mt-3">
              <div className="py-3.5 flex items-start gap-3">
                <span className="text-base text-[#0F5E4B] mt-0.5">@</span>
                <div>
                  <h3 className="font-semibold text-sm text-[#141D1A]">Email & disposable checks</h3>
                  <p className="text-xs text-[#4B5954] mt-0.5">
                    Identify burner providers, role addresses, and malformed domains.
                  </p>
                </div>
              </div>

              <div className="py-3.5 flex items-start gap-3">
                <span className="text-base text-[#0F5E4B] mt-0.5">🌐</span>
                <div>
                  <h3 className="font-semibold text-sm text-[#141D1A]">IP reputation & network ASN</h3>
                  <p className="text-xs text-[#4B5954] mt-0.5">
                    Spot datacenter ranges, VPN exit nodes, and high-risk relays.
                  </p>
                </div>
              </div>

              <div className="py-3.5 flex items-start gap-3">
                <span className="text-base text-[#0F5E4B] mt-0.5">DNS</span>
                <div>
                  <h3 className="font-semibold text-sm text-[#141D1A]">Domain age & MX verification</h3>
                  <p className="text-xs text-[#4B5954] mt-0.5">
                    Flag newly registered domains and missing mail exchange records.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Layered Decision Matrix Visual */}
          <div id="decision-routing" className="lg:col-span-7 bg-white border border-[#D5DFDA] rounded-xl p-6 sm:p-8 flex flex-col gap-6 shadow-[0_8px_24px_rgba(20,29,26,0.04)]">
            <div className="flex items-center justify-between border-b border-[#D5DFDA] pb-4">
              <div>
                <h3 className="font-['Wix_Madefor_Display',sans-serif] font-bold text-lg text-[#141D1A]">
                  Automated Decision Routing
                </h3>
                <p className="text-xs text-[#4B5954]">Operator threshold policy</p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[#E6F4F0] text-[#004536] font-['Spline_Sans_Mono',monospace] text-xs font-medium">
                Standard Policy
              </span>
            </div>

            <div className="flex flex-col gap-3">
              <div className="p-4 rounded-lg bg-[#E7F6EE]/50 border border-[#1B7A4B]/20 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#E7F6EE] text-[#1B7A4B] font-semibold text-xs">
                    Allow
                  </span>
                  <span className="text-sm text-[#141D1A]">
                    Score 0 – 49 · Verified corporate or clean residential signup
                  </span>
                </div>
                <span className="font-['Spline_Sans_Mono',monospace] text-xs text-[#1B7A4B] font-medium shrink-0">
                  Auto-create
                </span>
              </div>

              <div className="p-4 rounded-lg bg-[#FDF4E3]/60 border border-[#9A5B00]/25 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#FDF4E3] text-[#6E4100] font-semibold text-xs">
                    Review
                  </span>
                  <span className="text-sm text-[#141D1A]">
                    Score 50 – 85 · Routed to operator Review Queue
                  </span>
                </div>
                <span className="font-['Spline_Sans_Mono',monospace] text-xs text-[#6E4100] font-medium shrink-0">
                  Manual check
                </span>
              </div>

              <div className="p-4 rounded-lg bg-[#FCECEB]/50 border border-[#BA1A1A]/20 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#FCECEB] text-[#BA1A1A] font-semibold text-xs">
                    Block
                  </span>
                  <span className="text-sm text-[#141D1A]">
                    Score 86 – 100 · Disposable domain or Tor exit node
                  </span>
                </div>
                <span className="font-['Spline_Sans_Mono',monospace] text-xs text-[#BA1A1A] font-medium shrink-0">
                  Reject request
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Dark-Pine Developer Integration Band */}
        <section id="workflow" className="bg-[#142620] text-[#F3FFF8] border-y border-[#D5DFDA]">
          <div className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-5 flex flex-col gap-4">
              <span className="font-['Spline_Sans_Mono',monospace] text-xs font-semibold text-[#E6F4F0] uppercase tracking-wider">
                Developer Experience
              </span>
              <h2 className="font-['Wix_Madefor_Display',sans-serif] text-3xl sm:text-4xl font-bold text-[#F3FFF8] tracking-tight">
                One endpoint in your registration flow
              </h2>
              <p className="text-base text-[#F3FFF8]/80 leading-relaxed">
                Call <code className="font-['Spline_Sans_Mono',monospace] text-[#E6F4F0] bg-white/10 px-1 py-0.5 rounded">POST /v1/signups/check</code> before creating an account to receive a risk score, signal breakdown, and recommended decision.
              </p>
              <div className="pt-2 flex items-center gap-2">
                {['curl', 'typescript', 'python'].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveCodeLang(tab)}
                    className={`px-3 py-1 rounded-md text-xs font-['Spline_Sans_Mono',monospace] transition-colors ${
                      activeCodeLang === tab
                        ? 'bg-white/20 text-white font-semibold'
                        : 'text-[#F3FFF8]/70 hover:text-white'
                    }`}
                  >
                    {tab === 'curl' ? 'cURL' : tab === 'typescript' ? 'Next.js' : 'Python'}
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 bg-[#142620] border border-white/15 rounded-xl p-5 font-['Spline_Sans_Mono',monospace] text-xs text-[#F3FFF8] overflow-x-auto leading-relaxed relative group">
              <button
                onClick={handleCopyCode}
                className="absolute top-4 right-4 p-1.5 rounded-md bg-white/10 hover:bg-white/20 text-[#F3FFF8] transition-colors flex items-center gap-1 text-[11px]"
              >
                {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedCode ? 'Copied' : 'Copy'}</span>
              </button>
              <pre className="m-0 pt-2">
                <code>{CODE_TABS[activeCodeLang]}</code>
              </pre>
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section id="faq" className="max-w-[900px] mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="text-center mb-10">
            <h2 className="font-['Wix_Madefor_Display',sans-serif] text-3xl font-bold text-[#141D1A]">
              Frequently Asked Questions
            </h2>
            <p className="text-sm text-[#4B5954] mt-1">
              Architecture and operational details for security and engineering teams.
            </p>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={idx}
                  className="bg-white border border-[#D5DFDA] rounded-lg overflow-hidden transition-all"
                >
                  <button
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between font-semibold text-sm text-[#141D1A] hover:bg-slate-50 transition-colors"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#4B5954] transition-transform ${
                        isOpen ? 'rotate-180 text-[#0F5E4B]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 pt-1 text-xs text-[#4B5954] leading-relaxed border-t border-[#D5DFDA]/60">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Closing Call to Action */}
        <section id="cta" className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 pb-20">
          <div className="bg-[#E6F4F0]/70 border border-[#0F5E4B]/20 rounded-xl p-8 sm:p-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
            <div className="flex flex-col gap-2 max-w-xl">
              <h2 className="font-['Wix_Madefor_Display',sans-serif] text-2xl sm:text-3xl font-bold text-[#141D1A] tracking-tight">
                Secure your signups today
              </h2>
              <p className="text-base text-[#4B5954]">
                Integrate with our REST API and inspect every flagged registration in one workspace.
              </p>
            </div>

            <form onSubmit={handleWaitlistSubmit} className="flex flex-wrap items-center gap-3 w-full md:w-auto">
              <input
                type="email"
                value={waitlistEmail}
                onChange={(e) => setWaitlistEmail(e.target.value)}
                placeholder="founder@company.com"
                aria-label="Work email"
                required
                className="px-4 py-2.5 rounded-md bg-white border border-[#D5DFDA] text-[#141D1A] placeholder:text-[#4B5954]/60 text-sm focus:border-[#0F5E4B] focus:ring-2 focus:ring-[#0F5E4B]/20 focus:outline-none min-w-[240px]"
              />
              <button
                type="submit"
                disabled={waitlistStatus === 'loading'}
                className="group inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-md bg-[#0F5E4B] text-white shadow-[0_1px_2px_rgba(15,94,75,0.28),inset_0_1px_0_rgba(255,255,255,0.18)] hover:bg-[#004536] hover:-translate-y-px active:translate-y-0 active:scale-[0.98] font-medium text-sm transition-all whitespace-nowrap"
              >
                <span>{waitlistStatus === 'loading' ? 'Submitting...' : 'Get Started'}</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              </button>
            </form>
          </div>
          {waitlistMsg && (
            <p
              className={`text-center mt-3 text-xs font-medium ${
                waitlistStatus === 'success' ? 'text-emerald-700' : 'text-rose-600'
              }`}
            >
              {waitlistMsg}
            </p>
          )}
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#D5DFDA] bg-white">
        <div className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-md bg-[#0F5E4B] text-white flex items-center justify-center">
                <Shield className="w-4 h-4" />
              </span>
              <span className="font-['Wix_Madefor_Display',sans-serif] font-bold text-base text-[#141D1A]">
                Stravotech
              </span>
            </div>
            <p className="text-xs text-[#4B5954]">
              © {new Date().getFullYear()} Stravotech Inc. All rights reserved.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <h3 className="font-semibold text-xs text-[#141D1A] uppercase tracking-wider">Product</h3>
            <a href="#workflow" className="text-xs text-[#4B5954] hover:text-[#0F5E4B]">
              API Reference
            </a>
            <a href="#product" className="text-xs text-[#4B5954] hover:text-[#0F5E4B]">
              Signal Intelligence
            </a>
            <a href="#decision-routing" className="text-xs text-[#4B5954] hover:text-[#0F5E4B]">
              Decision Policy
            </a>
          </div>

          <div className="flex flex-col gap-2">
            <h3 className="font-semibold text-xs text-[#141D1A] uppercase tracking-wider">Security</h3>
            <a href="#workflow" className="text-xs text-[#4B5954] hover:text-[#0F5E4B]">
              Developer Docs
            </a>
            <a href="#product" className="text-xs text-[#4B5954] hover:text-[#0F5E4B]">
              IP Intelligence
            </a>
            <Link to="/login" className="text-xs text-[#4B5954] hover:text-[#0F5E4B]">
              Admin Panel
            </Link>
          </div>

          <div className="flex flex-col gap-2">
            <h3 className="font-semibold text-xs text-[#141D1A] uppercase tracking-wider">Platform</h3>
            <Link to="/dashboard" className="text-xs text-[#4B5954] hover:text-[#0F5E4B]">
              Dashboard
            </Link>
            <Link to="/login" className="text-xs text-[#4B5954] hover:text-[#0F5E4B]">
              Sign In
            </Link>
            <a href="#cta" className="text-xs text-[#4B5954] hover:text-[#0F5E4B]">
              Request Early Access
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
