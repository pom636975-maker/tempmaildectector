import { useEffect, useState, useMemo } from 'react';
import { getRiskEvents } from '../services/api';
import { Download, Search, SlidersHorizontal, ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function RiskEvents() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [endpoint, setEndpoint] = useState('all');
  const [sortOrder, setSortOrder] = useState('newest');

  useEffect(() => {
    getRiskEvents()
      .then((e) => setEvents(Array.isArray(e) ? e : []))
      .catch((err) => console.error('Failed to load risk events:', err))
      .finally(() => setLoading(false));
  }, []);

  // Stitch fallback mock events if backend is empty
  const defaultEvents = useMemo(() => [
    {
      id: 'sig_99a81b2e',
      email: 'alex.k@protonmail.ch',
      ip: '185.220.101.4',
      decision: 'BLOCK',
      riskScore: 94,
      detail: 'Disposable email detected',
      timestamp: 'Nov 28, 14:32',
    },
    {
      id: 'sig_88f72c3d',
      email: 'sarah.j@company-mail.net',
      ip: '45.154.255.82',
      decision: 'REVIEW',
      riskScore: 72,
      detail: 'VPN exit node match',
      timestamp: 'Nov 28, 14:28',
    },
    {
      id: 'sig_77e63d4f',
      email: 'marcus.t@acme-logistics.com',
      ip: '198.51.100.14',
      decision: 'ALLOW',
      riskScore: 12,
      detail: 'Corporate domain verified',
      timestamp: 'Nov 28, 14:25',
    },
    {
      id: 'sig_66d54e5a',
      email: 'dev.ops@stripe-partners.io',
      ip: '54.240.197.23',
      decision: 'ALLOW',
      riskScore: 5,
      detail: 'Trusted cloud provider IP',
      timestamp: 'Nov 28, 14:19',
    },
    {
      id: 'sig_55c43f6b',
      email: 'banned.user99@temp-mail.org',
      ip: '194.26.29.116',
      decision: 'BLOCK',
      riskScore: 98,
      detail: 'Known disposable domain',
      timestamp: 'Nov 28, 14:15',
    },
    {
      id: 'sig_44b32e7c',
      email: 'hello@indie-maker.app',
      ip: '104.28.19.8',
      decision: 'ALLOW',
      riskScore: 18,
      detail: 'Standard consumer domain',
      timestamp: 'Nov 28, 14:11',
    },
    {
      id: 'sig_33a21d8d',
      email: 'nina.patel@northstar-ops.com',
      ip: '72.14.201.44',
      decision: 'ALLOW',
      riskScore: 9,
      detail: 'Valid MX & established domain',
      timestamp: 'Nov 28, 14:04',
    },
    {
      id: 'sig_22f10c9e',
      email: 'ops@tempmail.net',
      ip: '54.210.88.19',
      decision: 'REVIEW',
      riskScore: 84,
      detail: 'Newly registered domain (4d)',
      timestamp: 'Nov 28, 13:58',
    },
    {
      id: 'sig_11e09b0f',
      email: 'daniel.park@vanguard-dev.io',
      ip: '98.142.33.17',
      decision: 'ALLOW',
      riskScore: 7,
      detail: 'Clean residential IP',
      timestamp: 'Nov 28, 13:51',
    },
    {
      id: 'sig_00d98a1g',
      email: 'claire.vance@linear-ops.com',
      ip: '172.58.14.90',
      decision: 'ALLOW',
      riskScore: 6,
      detail: 'Corporate domain verified',
      timestamp: 'Nov 28, 13:44',
    },
  ], []);

  const rawList = events.length > 0 ? events.map((e, idx) => ({
    id: e.id || `sig_${idx}`,
    email: e.email || 'user@example.com',
    ip: e.ip || '198.51.100.14',
    decision: (e.decision || 'ALLOW').toUpperCase(),
    riskScore: e.riskScore ?? e.risk_score ?? 10,
    detail: e.reasons?.[0] || 'Real-time edge check evaluated',
    timestamp: (e.timestamp || e.created_at) ? new Date(e.timestamp || e.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '14:12',
  })) : defaultEvents;

  const filtered = rawList.filter((item) => {
    if (activeFilter === 'BLOCKED' && item.decision !== 'BLOCK') return false;
    if (activeFilter === 'REVIEW' && item.decision !== 'REVIEW') return false;
    if (activeFilter === 'ALLOWED' && item.decision !== 'ALLOW') return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      if (!item.email.toLowerCase().includes(q) && !item.ip.includes(q) && !item.id.toLowerCase().includes(q)) {
        return false;
      }
    }
    return true;
  });

  const exportCSV = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      ['Signup ID,Decision,Email,IP,Risk Score,Timestamp']
        .concat(
          filtered.map(
            (e) => `"${e.id}","${e.decision}","${e.email}","${e.ip}","${e.riskScore}","${e.timestamp}"`
          )
        )
        .join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `stravotech_signups_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex flex-col gap-6 animate-fadeSlideUp">
      {/* 1. Page Header */}
      <section className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1 max-w-2xl">
          <span className="font-['Spline_Sans_Mono',monospace] text-xs text-[#4B5954]">
            Welcome back, Marcus
          </span>
          <h2 className="font-['Wix_Madefor_Display',sans-serif] text-2xl sm:text-3xl font-bold text-[#141D1A]">
            Signup Activity
          </h2>
          <p className="text-sm text-[#4B5954]">
            Analyze total signup checks, risk distribution, recent activity, and decision breakdowns across your endpoints.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={exportCSV}
            type="button"
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-md bg-white text-[#141D1A] border border-[#D5DFDA] shadow-xs hover:bg-[#E6F4F0]/45 hover:border-[#0F5E4B]/40 hover:text-[#004536] text-xs font-medium transition-all"
          >
            <Download className="w-4 h-4 text-[#0F5E4B]" />
            <span>Export CSV</span>
          </button>
        </div>
      </section>

      {/* 2. Search Bar with Endpoint Selector */}
      <section className="flex flex-wrap items-center gap-3">
        <div className="flex items-center flex-1 min-w-[280px] bg-white border border-[#D5DFDA] rounded-md overflow-hidden focus-within:border-[#0F5E4B] focus-within:ring-2 focus-within:ring-[#0F5E4B]/20">
          <select
            value={endpoint}
            onChange={(e) => setEndpoint(e.target.value)}
            aria-label="Endpoint scope"
            className="bg-[#EFF3F1] border-0 border-r border-[#D5DFDA] px-3 py-2 text-xs font-semibold text-[#141D1A] focus:ring-0 outline-none"
          >
            <option value="all">All endpoints</option>
            <option value="check">/v1/signups/check</option>
            <option value="register">/v1/auth/register</option>
          </select>
          <div className="relative flex-1 flex items-center">
            <Search className="w-4 h-4 text-[#4B5954] ml-3 shrink-0" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by signup ID, email or IP..."
              className="w-full border-0 bg-transparent px-2.5 py-2 text-xs text-[#141D1A] placeholder:text-[#4B5954]/60 focus:ring-0 outline-none"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => setActiveFilter('ALL')}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-md bg-white border border-[#D5DFDA] text-[#141D1A] hover:bg-[#EFF3F1] text-xs font-medium transition-colors"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#4B5954]" />
          <span>Filters</span>
          <span className="px-1.5 py-0.2 rounded-full bg-[#E6F4F0] text-[#004536] font-['Spline_Sans_Mono',monospace] text-[10px] font-bold">
            3
          </span>
        </button>
      </section>

      {/* 3. Filter Chips */}
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Activity filters">
          {[
            { key: 'ALL', label: 'All Activity' },
            { key: 'BLOCKED', label: 'Blocked Signups' },
            { key: 'REVIEW', label: 'Flagged Reviews' },
            { key: 'ALLOWED', label: 'Allowed Signups' },
          ].map((chip) => {
            const active = activeFilter === chip.key;
            return (
              <button
                key={chip.key}
                type="button"
                onClick={() => setActiveFilter(chip.key)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                  active
                    ? 'bg-[#0F5E4B] text-white shadow-xs'
                    : 'bg-white border border-[#D5DFDA] text-[#4B5954] hover:text-[#141D1A] hover:bg-[#EFF3F1]'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setSortOrder(sortOrder === 'newest' ? 'oldest' : 'newest')}
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-white border border-[#D5DFDA] text-[#141D1A] text-xs hover:bg-[#EFF3F1] font-medium"
        >
          <span>{sortOrder === 'newest' ? 'Newest first' : 'Oldest first'}</span>
          <ChevronDown className="w-3.5 h-3.5 text-[#4B5954]" />
        </button>
      </section>

      {/* 4. Stat Tiles */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
        <article className="bg-white border border-[#D5DFDA] rounded-lg p-4 flex flex-col justify-between gap-2 h-full">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#4B5954]">Total Checks</span>
            <span className="px-2 py-0.5 rounded-full bg-[#E7F6EE] text-[#1B7A4B] font-['Spline_Sans_Mono',monospace] text-xs font-medium">
              +14.2%
            </span>
          </div>
          <p className="font-['Wix_Madefor_Display',sans-serif] text-2xl font-bold text-[#141D1A] tabular-nums">
            {rawList.length.toLocaleString()}
          </p>
          <div className="flex items-center justify-between text-xs text-[#4B5954]">
            <span>vs last period</span>
            <span className="font-['Spline_Sans_Mono',monospace]">50,000 monthly limit</span>
          </div>
        </article>

        <article className="bg-white border border-[#D5DFDA] rounded-lg p-4 flex flex-col justify-between gap-2 h-full">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#4B5954]">Allow Rate</span>
            <span className="px-2 py-0.5 rounded-full bg-[#E7F6EE] text-[#1B7A4B] font-['Spline_Sans_Mono',monospace] text-xs font-medium">
              +1.1%
            </span>
          </div>
          <p className="font-['Wix_Madefor_Display',sans-serif] text-2xl font-bold text-[#141D1A] tabular-nums">
            88.4%
          </p>
          <div className="flex items-center justify-between text-xs text-[#4B5954]">
            <span>vs last period</span>
            <span className="font-['Spline_Sans_Mono',monospace]">Target &gt; 85%</span>
          </div>
        </article>

        <article className="bg-white border border-[#D5DFDA] rounded-lg p-4 flex flex-col justify-between gap-2 h-full">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#4B5954]">Block Rate</span>
            <span className="px-2 py-0.5 rounded-full bg-[#E6F4F0] text-[#004536] font-['Spline_Sans_Mono',monospace] text-xs font-medium">
              -0.4%
            </span>
          </div>
          <p className="font-['Wix_Madefor_Display',sans-serif] text-2xl font-bold text-[#141D1A] tabular-nums">
            7.2%
          </p>
          <div className="flex items-center justify-between text-xs text-[#4B5954]">
            <span>vs last period</span>
            <span className="font-['Spline_Sans_Mono',monospace]">Target &lt; 10%</span>
          </div>
        </article>

        <article className="bg-white border border-[#D5DFDA] rounded-lg p-4 flex flex-col justify-between gap-2 h-full">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#4B5954]">Avg Latency</span>
            <span className="px-2 py-0.5 rounded-full bg-[#E7F6EE] text-[#1B7A4B] font-['Spline_Sans_Mono',monospace] text-xs font-medium">
              -2ms
            </span>
          </div>
          <p className="font-['Wix_Madefor_Display',sans-serif] text-2xl font-bold text-[#141D1A] tabular-nums">
            45ms
          </p>
          <div className="flex items-center justify-between text-xs text-[#4B5954]">
            <span>vs last period</span>
            <span className="font-['Spline_Sans_Mono',monospace]">SLA &lt; 80ms</span>
          </div>
        </article>
      </section>

      {/* 5. Interactive Table */}
      <section className="bg-white border border-[#D5DFDA] rounded-lg overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#EFF3F1] border-b border-[#D5DFDA]">
                <th scope="col" className="px-5 py-3 font-semibold text-xs text-[#4B5954] uppercase tracking-wider">
                  Signup ID
                </th>
                <th scope="col" className="px-5 py-3 font-semibold text-xs text-[#4B5954] uppercase tracking-wider">
                  Decision
                </th>
                <th scope="col" className="px-5 py-3 font-semibold text-xs text-[#4B5954] uppercase tracking-wider">
                  Email
                </th>
                <th scope="col" className="px-5 py-3 font-semibold text-xs text-[#4B5954] uppercase tracking-wider">
                  IP Address
                </th>
                <th scope="col" className="px-5 py-3 font-semibold text-xs text-[#4B5954] uppercase tracking-wider text-right">
                  Risk Score
                </th>
                <th scope="col" className="px-5 py-3 font-semibold text-xs text-[#4B5954] uppercase tracking-wider text-right">
                  Timestamp
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D5DFDA]">
              {filtered.map((item) => {
                const isBlock = item.decision === 'BLOCK';
                const isReview = item.decision === 'REVIEW';
                return (
                  <tr
                    key={item.id}
                    className={`transition-colors ${
                      isBlock
                        ? 'bg-[#FCECEB]/30 hover:bg-[#FCECEB]/50'
                        : isReview
                        ? 'bg-[#FDF4E3]/30 hover:bg-[#FDF4E3]/50'
                        : 'hover:bg-[#EFF3F1]'
                    }`}
                  >
                    <td className="px-5 py-3">
                      <Link
                        to="/dashboard/risk-simulator"
                        className="font-['Spline_Sans_Mono',monospace] text-xs font-semibold text-[#0F5E4B] hover:underline block"
                      >
                        {item.id}
                      </Link>
                      <span className="text-[11px] text-[#4B5954]">
                        {item.detail}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                          isBlock
                            ? 'bg-[#FCECEB] text-[#BA1A1A]'
                            : isReview
                            ? 'bg-[#FDF4E3] text-[#6E4100]'
                            : 'bg-[#E7F6EE] text-[#1B7A4B]'
                        }`}
                      >
                        {item.decision}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-xs text-[#141D1A] font-medium">
                      {item.email}
                    </td>
                    <td className="px-5 py-3 font-['Spline_Sans_Mono',monospace] text-xs text-[#4B5954]">
                      {item.ip}
                    </td>
                    <td
                      className={`px-5 py-3 text-right font-['Spline_Sans_Mono',monospace] text-xs font-bold ${
                        isBlock
                          ? 'text-[#BA1A1A]'
                          : isReview
                          ? 'text-[#6E4100]'
                          : 'text-[#1B7A4B]'
                      }`}
                    >
                      {item.riskScore}
                    </td>
                    <td className="px-5 py-3 text-right font-['Spline_Sans_Mono',monospace] text-xs text-[#4B5954]">
                      {item.timestamp}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <footer className="px-5 py-3 border-t border-[#D5DFDA] bg-white flex items-center justify-between gap-4 text-xs">
          <span className="text-[#4B5954]">
            Showing 1–{filtered.length} of {rawList.length} checks
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled
              className="px-3 py-1 rounded-md border border-[#D5DFDA] bg-[#EFF3F1] text-[#4B5954] cursor-not-allowed text-xs font-medium"
            >
              Previous
            </button>
            <button
              type="button"
              className="px-2.5 py-1 rounded-md bg-[#0F5E4B] text-white font-['Spline_Sans_Mono',monospace] text-xs font-semibold"
            >
              1
            </button>
            <button
              type="button"
              className="px-3 py-1 rounded-md border border-[#D5DFDA] bg-white text-[#141D1A] hover:bg-[#EFF3F1] text-xs font-medium"
            >
              Next
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
