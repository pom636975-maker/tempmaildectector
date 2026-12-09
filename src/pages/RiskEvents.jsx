import { useEffect, useState } from 'react';
import { getRiskEvents, getBillingUsage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Download, Search, SlidersHorizontal, ChevronDown } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function RiskEvents() {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [billing, setBilling] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [endpoint, setEndpoint] = useState('all');
  const [sortOrder, setSortOrder] = useState('newest');

  useEffect(() => {
    Promise.all([
      getRiskEvents().catch((err) => { console.error('Failed to load risk events:', err); return []; }),
      getBillingUsage().catch(() => null),
    ]).then(([e, b]) => {
      setEvents(Array.isArray(e) ? e : []);
      setBilling(b);
    }).finally(() => setLoading(false));
  }, []);

  const rawList = events.map((e, idx) => ({
    id: e.id || `sig_${idx}`,
    email: e.email || 'unknown',
    ip: e.ip || e.ip_address || 'unknown',
    decision: (e.decision || e.action || 'ALLOW').toUpperCase(),
    riskScore: e.riskScore ?? e.risk_score ?? 0,
    detail: e.reasons?.[0] || 'Real-time edge check evaluated',
    timestamp: (e.timestamp || e.created_at) ? new Date(e.timestamp || e.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—',
  }));

  const allowRate = rawList.length > 0
    ? ((rawList.filter((i) => i.decision === 'ALLOW').length / rawList.length) * 100).toFixed(1)
    : '0.0';
  const blockRate = rawList.length > 0
    ? ((rawList.filter((i) => i.decision === 'BLOCK').length / rawList.length) * 100).toFixed(1)
    : '0.0';
  const monthlyLimit = billing?.monthly_limit ?? 10;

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
            Welcome back, {user?.full_name || user?.name || user?.email?.split('@')[0] || 'there'}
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
            <span>this period</span>
            <span className="font-['Spline_Sans_Mono',monospace]">{monthlyLimit.toLocaleString()} monthly limit</span>
          </div>
        </article>

        <article className="bg-white border border-[#D5DFDA] rounded-lg p-4 flex flex-col justify-between gap-2 h-full">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#4B5954]">Allow Rate</span>
            <span className="px-2 py-0.5 rounded-full bg-[#E7F6EE] text-[#1B7A4B] font-['Spline_Sans_Mono',monospace] text-xs font-medium">
              Live
            </span>
          </div>
          <p className="font-['Wix_Madefor_Display',sans-serif] text-2xl font-bold text-[#141D1A] tabular-nums">
            {allowRate}%
          </p>
          <div className="flex items-center justify-between text-xs text-[#4B5954]">
            <span>from live events</span>
            <span className="font-['Spline_Sans_Mono',monospace]">Target &gt; 85%</span>
          </div>
        </article>

        <article className="bg-white border border-[#D5DFDA] rounded-lg p-4 flex flex-col justify-between gap-2 h-full">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#4B5954]">Block Rate</span>
            <span className="px-2 py-0.5 rounded-full bg-[#E6F4F0] text-[#004536] font-['Spline_Sans_Mono',monospace] text-xs font-medium">
              Live
            </span>
          </div>
          <p className="font-['Wix_Madefor_Display',sans-serif] text-2xl font-bold text-[#141D1A] tabular-nums">
            {blockRate}%
          </p>
          <div className="flex items-center justify-between text-xs text-[#4B5954]">
            <span>from live events</span>
            <span className="font-['Spline_Sans_Mono',monospace]">Target &lt; 10%</span>
          </div>
        </article>

        <article className="bg-white border border-[#D5DFDA] rounded-lg p-4 flex flex-col justify-between gap-2 h-full">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#4B5954]">Checks Used</span>
            <span className="px-2 py-0.5 rounded-full bg-[#E7F6EE] text-[#1B7A4B] font-['Spline_Sans_Mono',monospace] text-xs font-medium">
              Quota
            </span>
          </div>
          <p className="font-['Wix_Madefor_Display',sans-serif] text-2xl font-bold text-[#141D1A] tabular-nums">
            {(billing?.checks_used ?? 0).toLocaleString()}
          </p>
          <div className="flex items-center justify-between text-xs text-[#4B5954]">
            <span>of {monthlyLimit.toLocaleString()}</span>
            <span className="font-['Spline_Sans_Mono',monospace]">{billing?.current_plan || 'Free'}</span>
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
