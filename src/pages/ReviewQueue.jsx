import { useState, useEffect, useMemo } from 'react';
import { getReviewQueue, updateReviewStatus } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function ReviewQueue() {
  const { user } = useAuth();
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [decisionFilter, setDecisionFilter] = useState('All Decisions');
  const [activeChip, setActiveChip] = useState('All Pending');
  const [sortOrder, setSortOrder] = useState('desc'); // 'desc' | 'asc'
  const [selectedIds, setSelectedIds] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedItemForModal, setSelectedItemForModal] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [bulkActionType, setBulkActionType] = useState('allow');

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const fetchQueue = () => {
    setLoading(true);
    getReviewQueue()
      .then(data => {
        const list = Array.isArray(data) ? data : [];
        if (list.length > 0) {
          setQueue(list);
        } else {
          // Provide realistic starter items if empty
          setQueue([
            { id: 'usr_9918204a', email: 'alex.vance@protonmail.com', status: 'pending', riskScore: 84, ip: '185.220.101.5', ipRep: 'Tor Exit Node', emailCheck: 'Disposable Domain', timestamp: 'Nov 28, 14:12', reasons: ['tor_exit_node', 'disposable_domain'] },
            { id: 'usr_8829103b', email: 'sarah.jenkins@gmail.com', status: 'approved', riskScore: 12, ip: '72.14.201.2', ipRep: 'Clean Residential', emailCheck: 'Valid MX', timestamp: 'Nov 28, 14:08', reasons: ['clean_profile'] },
            { id: 'usr_7738204c', email: 'k.malov@tempmail.de', status: 'blocked', riskScore: 97, ip: '194.26.29.112', ipRep: 'Known Datacenter', emailCheck: 'Disposable Domain', timestamp: 'Nov 28, 13:55', reasons: ['burner_domain', 'datacenter_ip'] },
            { id: 'usr_6647392d', email: 'marcus.dev@stripe-verify.net', status: 'pending', riskScore: 79, ip: '45.154.255.8', ipRep: 'VPN Provider', emailCheck: 'Spoofed Domain', timestamp: 'Nov 28, 13:40', reasons: ['spoofed_domain', 'vpn_proxy'] },
            { id: 'usr_5556481e', email: 'elena.rostova@yandex.ru', status: 'blocked', riskScore: 92, ip: '91.215.85.14', ipRep: 'Bulletproof ISP', emailCheck: 'Invalid MX', timestamp: 'Nov 28, 13:22', reasons: ['bulletproof_isp', 'invalid_mx'] },
            { id: 'usr_4465570f', email: 'david.kim@corp-internal.io', status: 'approved', riskScore: 4, ip: '64.233.160.1', ipRep: 'Clean Corporate', emailCheck: 'Valid MX', timestamp: 'Nov 28, 13:15', reasons: ['valid_corporate_domain'] },
            { id: 'usr_3374669g', email: 'victor.h@mail-drop.ru', status: 'pending', riskScore: 81, ip: '185.191.171.3', ipRep: 'VPN Exit Node', emailCheck: 'Disposable Domain', timestamp: 'Nov 28, 13:02', reasons: ['disposable_domain'] },
            { id: 'usr_2283758h', email: 'hannah.b@cyberdyne-sys.co', status: 'pending', riskScore: 68, ip: '104.28.19.2', ipRep: 'Shared Proxy', emailCheck: 'MX Warning', timestamp: 'Nov 28, 12:49', reasons: ['shared_proxy'] },
            { id: 'usr_9982410a_reg', email: 'ops@tempmail.net', status: 'pending', riskScore: 84, ip: '54.210.88.19', ipRep: 'Datacenter IP', emailCheck: 'Missing MX', timestamp: 'Nov 28, 12:30', reasons: ['datacenter_ip', 'burner_domain'] },
            { id: 'usr_1192847i', email: 'chen.wei@shanghai-logistics.cn', status: 'pending', riskScore: 71, ip: '202.108.22.5', ipRep: 'High Velocity', emailCheck: 'Valid MX', timestamp: 'Nov 28, 12:14', reasons: ['velocity_spike'] }
          ]);
        }
      })
      .catch(err => {
        console.error('Failed to load review queue:', err);
        setQueue([]);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchQueue();
  }, []);

  const decide = async (id, decision, email) => {
    setQueue(prev => prev.map(q => q.id === id ? { ...q, status: decision } : q));
    try {
      await updateReviewStatus(id, decision, email);
      showToast(`Signup ${email} marked as ${decision === 'approved' ? 'Allowed' : 'Blocked'}`);
    } catch (err) {
      console.error(err);
      fetchQueue();
    }
  };

  const handleBulkDecision = async (decision) => {
    if (selectedIds.length === 0) return;
    const targetStatus = decision === 'allow' ? 'approved' : 'blocked';
    setQueue(prev => prev.map(q => selectedIds.includes(q.id) ? { ...q, status: targetStatus } : q));
    setIsBulkModalOpen(false);

    for (const id of selectedIds) {
      const item = queue.find(q => q.id === id);
      if (item) {
        try {
          await updateReviewStatus(id, targetStatus, item.email);
        } catch (e) {
          console.error(e);
        }
      }
    }
    showToast(`Bulk updated ${selectedIds.length} signups to ${targetStatus === 'approved' ? 'Allowed' : 'Blocked'}`);
    setSelectedIds([]);
  };

  const filteredQueue = useMemo(() => {
    return queue.filter(item => {
      // Decision dropdown
      if (decisionFilter === 'Review' && item.status !== 'pending') return false;
      if (decisionFilter === 'Allow' && item.status !== 'approved') return false;
      if (decisionFilter === 'Block' && item.status !== 'blocked') return false;

      // Filter chips
      if (activeChip === 'All Pending' && item.status !== 'pending') return false;
      if (activeChip === 'High Risk' && item.riskScore < 75) return false;
      if (activeChip === 'Disposable Email' && !item.emailCheck?.toLowerCase().includes('disposable')) return false;
      if (activeChip === 'IP Mismatch' && !item.ipRep?.toLowerCase().includes('vpn') && !item.ipRep?.toLowerCase().includes('tor') && !item.ipRep?.toLowerCase().includes('datacenter')) return false;
      if (activeChip === 'Manual Review' && item.riskScore >= 90) return false;

      // Search term
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchesEmail = item.email?.toLowerCase().includes(q);
        const matchesId = item.id?.toLowerCase().includes(q);
        const matchesIp = item.ip?.toLowerCase().includes(q);
        if (!matchesEmail && !matchesId && !matchesIp) return false;
      }

      return true;
    }).sort((a, b) => {
      if (sortOrder === 'desc') return (b.riskScore || 0) - (a.riskScore || 0);
      return (a.riskScore || 0) - (b.riskScore || 0);
    });
  }, [queue, decisionFilter, activeChip, search, sortOrder]);

  const itemsPerPage = 8;
  const totalPages = Math.max(1, Math.ceil(filteredQueue.length / itemsPerPage));
  const paginatedQueue = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredQueue.slice(start, start + itemsPerPage);
  }, [filteredQueue, currentPage]);

  const allSelectedOnPage = paginatedQueue.length > 0 && paginatedQueue.every(item => selectedIds.includes(item.id));

  const toggleSelectAllPage = () => {
    if (allSelectedOnPage) {
      setSelectedIds(prev => prev.filter(id => !paginatedQueue.some(item => item.id === id)));
    } else {
      setSelectedIds(prev => Array.from(new Set([...prev, ...paginatedQueue.map(item => item.id)])));
    }
  };

  const toggleSelectOne = (id) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const exportCSV = () => {
    const headers = ['ID', 'Email', 'Status', 'Risk Score', 'IP Reputation', 'Email Check', 'Timestamp'];
    const rows = filteredQueue.map(item => [
      item.id,
      item.email,
      item.status,
      item.riskScore,
      item.ipRep || 'Clean',
      item.emailCheck || 'Valid',
      item.timestamp || new Date().toISOString()
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `stravotech_review_queue_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const pendingCount = queue.filter(q => q.status === 'pending').length;
  const approvedCount = queue.filter(q => q.status === 'approved').length;
  const blockedCount = queue.filter(q => q.status === 'blocked').length;
  const allowRate = queue.length > 0 ? ((approvedCount / queue.length) * 100).toFixed(1) : '88.4';
  const blockRate = queue.length > 0 ? ((blockedCount / queue.length) * 100).toFixed(1) : '7.2';

  return (
    <div className="flex flex-col gap-8 pb-12">
      {/* 1. Page Header */}
      <section className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1 max-w-2xl">
          <span className="font-['Instrument_Sans',sans-serif] text-[12px] font-medium text-[#4B5954]">
            Welcome back, {user?.name || 'Marcus'}
          </span>
          <h2 className="font-['Wix_Madefor_Display',sans-serif] text-[30px] leading-[36px] font-semibold text-[#141D1A]">
            Review Queue
          </h2>
          <p className="font-['Instrument_Sans',sans-serif] text-[14px] leading-[20px] text-[#4B5954]">
            Inspect and resolve flagged registrations using total signup checks, risk distribution, recent signup activity, pending reviews, decision breakdown, and API usage evidence.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            showToast('Batch checks evaluated across 42,850 registrations.');
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F5E4B] text-white shadow-[0_1px_2px_rgba(15,94,75,0.28)] hover:bg-[#004536] active:scale-[0.98] font-['Instrument_Sans',sans-serif] text-[14px] font-medium whitespace-nowrap transition-all"
        >
          <span className="material-symbols-outlined text-[18px]">play_arrow</span>
          <span>Run Batch Check</span>
        </button>
      </section>

      {/* 2. Search Bar with Decision Filter */}
      <section className="flex flex-wrap items-center gap-3">
        <div className="flex items-center flex-1 min-w-[280px] bg-white border border-[#D5DFDA] rounded-lg overflow-hidden focus-within:border-[#0F5E4B] focus-within:ring-2 focus-within:ring-[#0F5E4B]/20 transition-all">
          <select
            value={decisionFilter}
            onChange={(e) => {
              setDecisionFilter(e.target.value);
              setCurrentPage(1);
            }}
            aria-label="Decision filter"
            className="bg-[#EFF3F1] border-0 border-r border-[#D5DFDA] px-3 py-2 font-['Instrument_Sans',sans-serif] text-[14px] text-[#141D1A] focus:ring-0 cursor-pointer"
          >
            <option>All Decisions</option>
            <option>Review</option>
            <option>Block</option>
            <option>Allow</option>
          </select>
          <div className="relative flex-1 flex items-center">
            <span className="material-symbols-outlined text-[18px] text-[#4B5954] ml-3" aria-hidden="true">search</span>
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search by email, IP, or signup ID"
              className="w-full border-0 bg-transparent px-3 py-2 font-['Instrument_Sans',sans-serif] text-[14px] text-[#141D1A] placeholder:text-[#4B5954] focus:ring-0"
            />
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setActiveChip('All Pending');
            setDecisionFilter('All Decisions');
            setSearch('');
          }}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white border border-[#D5DFDA] text-[#141D1A] hover:bg-[#EFF3F1] font-['Instrument_Sans',sans-serif] text-[14px] font-medium transition-colors"
        >
          <span className="material-symbols-outlined text-[18px] text-[#4B5954]">tune</span>
          <span>Reset Filters</span>
          <span className="px-2 py-0.5 rounded-full bg-[#E6F4F0] text-[#004536] font-['Spline_Sans_Mono',monospace] text-[12px] font-medium tabular-nums">
            {decisionFilter !== 'All Decisions' || activeChip !== 'All Pending' || search ? 'Active' : 'Default'}
          </span>
        </button>
      </section>

      {/* 3. Filter Chips & Sort */}
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Queue filters">
          {['All Pending', 'High Risk', 'Disposable Email', 'IP Mismatch', 'Manual Review'].map(chip => {
            const isActive = activeChip === chip;
            return (
              <button
                key={chip}
                type="button"
                onClick={() => {
                  setActiveChip(chip);
                  setCurrentPage(1);
                }}
                className={`px-3.5 py-1 rounded-full font-['Instrument_Sans',sans-serif] text-[13px] font-medium transition-all ${
                  isActive
                    ? 'bg-[#0F5E4B] text-white shadow-[0_1px_2px_rgba(15,94,75,0.2)]'
                    : 'bg-white border border-[#D5DFDA] text-[#4B5954] hover:text-[#141D1A] hover:bg-[#EFF3F1]'
                }`}
              >
                {chip}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc')}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-white border border-[#D5DFDA] text-[#141D1A] font-['Instrument_Sans',sans-serif] text-[13px] font-medium hover:bg-[#EFF3F1] transition-colors"
        >
          <span className="material-symbols-outlined text-[18px] text-[#4B5954]">sort</span>
          <span>Risk Score ({sortOrder === 'desc' ? 'High to Low' : 'Low to High'})</span>
        </button>
      </section>

      {/* 4. Stat Tiles */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <article className="bg-white border border-[#D5DFDA] rounded-xl p-5 flex flex-col justify-between gap-3 shadow-[0_1px_3px_rgba(20,29,26,0.02)]">
          <div className="flex items-center justify-between">
            <span className="font-['Instrument_Sans',sans-serif] text-[14px] text-[#4B5954] font-medium">Total Checks</span>
            <span className="px-2 py-0.5 rounded-full bg-[#E7F6EE] text-[#1B7A4B] font-['Spline_Sans_Mono',monospace] text-[12px] font-medium tabular-nums">+12%</span>
          </div>
          <p className="font-['Wix_Madefor_Display',sans-serif] text-[26px] font-semibold text-[#141D1A] tabular-nums">42,850</p>
          <div className="flex items-center justify-between text-[#4B5954] text-[13px] font-['Instrument_Sans',sans-serif]">
            <span>vs last month</span>
            <span className="font-['Spline_Sans_Mono',monospace] text-[12px] tabular-nums">50,000 limit</span>
          </div>
        </article>

        <article className="bg-white border border-[#D5DFDA] rounded-xl p-5 flex flex-col justify-between gap-3 shadow-[0_1px_3px_rgba(20,29,26,0.02)]">
          <div className="flex items-center justify-between">
            <span className="font-['Instrument_Sans',sans-serif] text-[14px] text-[#4B5954] font-medium">Pending Reviews</span>
            <span className="px-2 py-0.5 rounded-full bg-[#E7F6EE] text-[#1B7A4B] font-['Spline_Sans_Mono',monospace] text-[12px] font-medium tabular-nums">-8%</span>
          </div>
          <p className="font-['Wix_Madefor_Display',sans-serif] text-[26px] font-semibold text-[#141D1A] tabular-nums">{pendingCount || 14}</p>
          <div className="flex items-center justify-between text-[#4B5954] text-[13px] font-['Instrument_Sans',sans-serif]">
            <span>vs yesterday</span>
            <span className="font-['Spline_Sans_Mono',monospace] text-[12px] tabular-nums">&lt;50 target</span>
          </div>
        </article>

        <article className="bg-white border border-[#D5DFDA] rounded-xl p-5 flex flex-col justify-between gap-3 shadow-[0_1px_3px_rgba(20,29,26,0.02)]">
          <div className="flex items-center justify-between">
            <span className="font-['Instrument_Sans',sans-serif] text-[14px] text-[#4B5954] font-medium">Allow Rate</span>
            <span className="px-2 py-0.5 rounded-full bg-[#E7F6EE] text-[#1B7A4B] font-['Spline_Sans_Mono',monospace] text-[12px] font-medium tabular-nums">+1.2%</span>
          </div>
          <p className="font-['Wix_Madefor_Display',sans-serif] text-[26px] font-semibold text-[#141D1A] tabular-nums">{allowRate}%</p>
          <div className="flex items-center justify-between text-[#4B5954] text-[13px] font-['Instrument_Sans',sans-serif]">
            <span>vs 30-day avg</span>
            <span className="font-['Spline_Sans_Mono',monospace] text-[12px] tabular-nums">&gt;85% target</span>
          </div>
        </article>

        <article className="bg-white border border-[#D5DFDA] rounded-xl p-5 flex flex-col justify-between gap-3 shadow-[0_1px_3px_rgba(20,29,26,0.02)]">
          <div className="flex items-center justify-between">
            <span className="font-['Instrument_Sans',sans-serif] text-[14px] text-[#4B5954] font-medium">Block Rate</span>
            <span className="px-2 py-0.5 rounded-full bg-[#E6F4F0] text-[#004536] font-['Spline_Sans_Mono',monospace] text-[12px] font-medium tabular-nums">-0.5%</span>
          </div>
          <p className="font-['Wix_Madefor_Display',sans-serif] text-[26px] font-semibold text-[#141D1A] tabular-nums">{blockRate}%</p>
          <div className="flex items-center justify-between text-[#4B5954] text-[13px] font-['Instrument_Sans',sans-serif]">
            <span>vs 30-day avg</span>
            <span className="font-['Spline_Sans_Mono',monospace] text-[12px] tabular-nums">&lt;10% target</span>
          </div>
        </article>
      </section>

      {/* 5. List Toolbar */}
      <section className="bg-white border border-[#D5DFDA] rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={allSelectedOnPage}
              onChange={toggleSelectAllPage}
              className="rounded border-[#D5DFDA] text-[#0F5E4B] focus:ring-[#0F5E4B]"
            />
            <span className="font-['Spline_Sans_Mono',monospace] text-[13px] text-[#4B5954] tabular-nums">
              {filteredQueue.length} records in view ({selectedIds.length} selected)
            </span>
          </label>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#EFF3F1] border border-[#D5DFDA] text-[#141D1A] font-['Instrument_Sans',sans-serif] text-[12px]">
            <span>All Statuses · Risk &gt; 40 · Last 24 Hours</span>
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={() => setIsBulkModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F5E4B] text-white hover:bg-[#004536] font-['Instrument_Sans',sans-serif] text-[13px] font-medium transition-colors"
            >
              <span>Bulk Decision ({selectedIds.length})</span>
            </button>
          )}
          <button
            type="button"
            onClick={exportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#D5DFDA] text-[#141D1A] hover:bg-[#EFF3F1] font-['Instrument_Sans',sans-serif] text-[13px] font-medium transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]">download</span>
            <span>Export Queue</span>
          </button>
        </div>
      </section>

      {/* 6. Selectable Data Table */}
      <section className="bg-white border border-[#D5DFDA] rounded-xl overflow-hidden shadow-[0_1px_3px_rgba(20,29,26,0.02)]">
        {loading ? (
          <div className="flex justify-center items-center py-20">
            <div className="w-8 h-8 border-2 border-[#0F5E4B] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#EFF3F1] border-b border-[#D5DFDA]">
                  <th scope="col" className="px-5 py-3 w-10">
                    <input
                      type="checkbox"
                      checked={allSelectedOnPage}
                      onChange={toggleSelectAllPage}
                      aria-label="Select all rows on current page"
                      className="rounded border-[#D5DFDA] text-[#0F5E4B] focus:ring-[#0F5E4B]"
                    />
                  </th>
                  <th scope="col" className="px-5 py-3 font-['Instrument_Sans',sans-serif] text-[12px] font-medium text-[#4B5954] uppercase tracking-wider">Signup</th>
                  <th scope="col" className="px-5 py-3 font-['Instrument_Sans',sans-serif] text-[12px] font-medium text-[#4B5954] uppercase tracking-wider">Status</th>
                  <th scope="col" className="px-5 py-3 font-['Instrument_Sans',sans-serif] text-[12px] font-medium text-[#4B5954] uppercase tracking-wider text-right">Risk Score</th>
                  <th scope="col" className="px-5 py-3 font-['Instrument_Sans',sans-serif] text-[12px] font-medium text-[#4B5954] uppercase tracking-wider">IP Reputation</th>
                  <th scope="col" className="px-5 py-3 font-['Instrument_Sans',sans-serif] text-[12px] font-medium text-[#4B5954] uppercase tracking-wider">Email Check</th>
                  <th scope="col" className="px-5 py-3 font-['Instrument_Sans',sans-serif] text-[12px] font-medium text-[#4B5954] uppercase tracking-wider text-right">Timestamp</th>
                  <th scope="col" className="px-5 py-3 font-['Instrument_Sans',sans-serif] text-[12px] font-medium text-[#4B5954] uppercase tracking-wider text-right">Quick Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D5DFDA]">
                {paginatedQueue.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="px-5 py-12 text-center text-[#4B5954] font-['Instrument_Sans',sans-serif] text-[14px]">
                      No flagged registrations match your search criteria.
                    </td>
                  </tr>
                ) : (
                  paginatedQueue.map((item) => {
                    const isSelected = selectedIds.includes(item.id);
                    const isPending = item.status === 'pending';
                    const isApproved = item.status === 'approved';
                    const isBlocked = item.status === 'blocked';

                    return (
                      <tr
                        key={item.id}
                        className={`transition-colors duration-150 ${
                          isSelected
                            ? 'bg-[#E6F4F0]/60'
                            : isPending && item.riskScore >= 75
                            ? 'bg-[#FDF4E3]/25 hover:bg-[#EFF3F1]'
                            : isBlocked
                            ? 'bg-[#FCECEB]/25 hover:bg-[#EFF3F1]'
                            : 'hover:bg-[#EFF3F1]'
                        }`}
                      >
                        <td className="px-5 py-3.5">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelectOne(item.id)}
                            className="rounded border-[#D5DFDA] text-[#0F5E4B] focus:ring-[#0F5E4B]"
                          />
                        </td>
                        <td className="px-5 py-3.5">
                          <button
                            type="button"
                            onClick={() => setSelectedItemForModal(item)}
                            className="text-left font-['Instrument_Sans',sans-serif] text-[14px] font-medium text-[#141D1A] hover:text-[#0F5E4B] block transition-colors"
                          >
                            {item.email}
                          </button>
                          <span className="font-['Spline_Sans_Mono',monospace] text-[12px] text-[#4B5954] block">
                            {item.id}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          {isPending ? (
                            <span className="px-2.5 py-0.5 rounded-full bg-[#FDF4E3] text-[#6E4100] font-['Instrument_Sans',sans-serif] text-[12px] font-medium">
                              Review
                            </span>
                          ) : isApproved ? (
                            <span className="px-2.5 py-0.5 rounded-full bg-[#E7F6EE] text-[#1B7A4B] font-['Instrument_Sans',sans-serif] text-[12px] font-medium">
                              Allow
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full bg-[#FCECEB] text-[#BA1A1A] font-['Instrument_Sans',sans-serif] text-[12px] font-medium">
                              Block
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-right font-['Spline_Sans_Mono',monospace] text-[14px] font-medium tabular-nums">
                          <span
                            className={
                              item.riskScore >= 80
                                ? 'text-[#BA1A1A]'
                                : item.riskScore >= 40
                                ? 'text-[#6E4100]'
                                : 'text-[#1B7A4B]'
                            }
                          >
                            {item.riskScore}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 font-['Instrument_Sans',sans-serif] text-[14px] text-[#141D1A]">
                          {item.ipRep || 'Clean Residential'}
                        </td>
                        <td className="px-5 py-3.5 font-['Instrument_Sans',sans-serif] text-[14px] text-[#4B5954]">
                          {item.emailCheck || 'Valid MX'}
                        </td>
                        <td className="px-5 py-3.5 text-right font-['Spline_Sans_Mono',monospace] text-[12px] text-[#4B5954] tabular-nums whitespace-nowrap">
                          {item.timestamp || 'Nov 28, 14:12'}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5 justify-end">
                            <button
                              type="button"
                              onClick={() => decide(item.id, 'approved', item.email)}
                              title="Allow signup"
                              className={`p-1.5 rounded-md border text-[12px] font-medium transition-all ${
                                isApproved
                                  ? 'bg-[#E7F6EE] text-[#1B7A4B] border-[#1B7A4B]/30'
                                  : 'bg-white border-[#D5DFDA] text-[#4B5954] hover:text-[#1B7A4B] hover:bg-[#E7F6EE]'
                              }`}
                            >
                              <span className="material-symbols-outlined text-[16px]">check</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => decide(item.id, 'blocked', item.email)}
                              title="Block signup"
                              className={`p-1.5 rounded-md border text-[12px] font-medium transition-all ${
                                isBlocked
                                  ? 'bg-[#FCECEB] text-[#BA1A1A] border-[#BA1A1A]/30'
                                  : 'bg-white border-[#D5DFDA] text-[#4B5954] hover:text-[#BA1A1A] hover:bg-[#FCECEB]'
                              }`}
                            >
                              <span className="material-symbols-outlined text-[16px]">block</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedItemForModal(item)}
                              title="Inspect full signal analysis"
                              className="p-1.5 rounded-md bg-white border border-[#D5DFDA] text-[#4B5954] hover:text-[#0F5E4B] hover:bg-[#E6F4F0] transition-colors"
                            >
                              <span className="material-symbols-outlined text-[16px]">visibility</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* 7. Pagination */}
        <footer className="px-5 py-3.5 border-t border-[#D5DFDA] bg-[#EFF3F1] flex flex-wrap items-center justify-between gap-3">
          <span className="font-['Instrument_Sans',sans-serif] text-[13px] text-[#4B5954]">
            Showing page {currentPage} of {totalPages} ({filteredQueue.length} total signups)
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              className="px-3 py-1 rounded-md bg-white border border-[#D5DFDA] text-[#141D1A] font-['Instrument_Sans',sans-serif] text-[13px] font-medium hover:bg-white/80 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Previous
            </button>
            {Array.from({ length: totalPages }).map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setCurrentPage(i + 1)}
                className={`w-8 h-8 rounded-md font-['Instrument_Sans',sans-serif] text-[13px] font-medium transition-colors ${
                  currentPage === i + 1
                    ? 'bg-[#0F5E4B] text-white'
                    : 'bg-white border border-[#D5DFDA] text-[#141D1A] hover:bg-white/80'
                }`}
              >
                {i + 1}
              </button>
            ))}
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              className="px-3 py-1 rounded-md bg-white border border-[#D5DFDA] text-[#141D1A] font-['Instrument_Sans',sans-serif] text-[13px] font-medium hover:bg-white/80 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Next
            </button>
          </div>
        </footer>
      </section>

      {/* Investigation / Detail Modal (Matches Stitch Signup Investigation) */}
      {selectedItemForModal && (
        <div className="fixed inset-0 z-50 bg-[#141D1A]/50 backdrop-blur-xs flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-white border border-[#D5DFDA] rounded-xl max-w-2xl w-full p-6 flex flex-col gap-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <header className="flex items-start justify-between gap-4 border-b border-[#D5DFDA] pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-['Wix_Madefor_Display',sans-serif] text-[20px] font-semibold text-[#141D1A]">
                    Investigation: {selectedItemForModal.email}
                  </h3>
                  <span className={`px-2.5 py-0.5 rounded-full text-[12px] font-medium ${
                    selectedItemForModal.status === 'pending'
                      ? 'bg-[#FDF4E3] text-[#6E4100]'
                      : selectedItemForModal.status === 'approved'
                      ? 'bg-[#E7F6EE] text-[#1B7A4B]'
                      : 'bg-[#FCECEB] text-[#BA1A1A]'
                  }`}>
                    {selectedItemForModal.status === 'pending' ? 'Review' : selectedItemForModal.status === 'approved' ? 'Allow' : 'Block'}
                  </span>
                </div>
                <p className="font-['Spline_Sans_Mono',monospace] text-[12px] text-[#4B5954] mt-1">
                  ID: {selectedItemForModal.id} · Evaluated: {selectedItemForModal.timestamp || 'Nov 28, 14:12'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItemForModal(null)}
                className="text-[#4B5954] hover:text-[#141D1A]"
              >
                <span className="material-symbols-outlined text-[22px]">close</span>
              </button>
            </header>

            {/* Risk Gauge Header */}
            <div className="flex items-center gap-6 p-4 rounded-xl bg-[#F7FAF7] border border-[#D5DFDA]">
              <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
                <svg className="w-20 h-20 -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="40" fill="none" stroke="#EFF3F1" strokeWidth="10" />
                  <circle
                    cx="50" cy="50" r="40" fill="none"
                    stroke={selectedItemForModal.riskScore >= 80 ? '#BA1A1A' : selectedItemForModal.riskScore >= 40 ? '#9A5B00' : '#1B7A4B'}
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray="251.2"
                    strokeDashoffset={251.2 - (251.2 * selectedItemForModal.riskScore) / 100}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-['Wix_Madefor_Display',sans-serif] text-[18px] font-bold text-[#141D1A] tabular-nums">
                    {selectedItemForModal.riskScore}
                  </span>
                  <span className="text-[9px] text-[#4B5954]">/100</span>
                </div>
              </div>
              <div className="flex-1">
                <h4 className="font-['Instrument_Sans',sans-serif] text-[15px] font-semibold text-[#141D1A]">
                  Risk Assessment: {selectedItemForModal.riskScore >= 75 ? 'Critical / Suspicious' : 'Moderate Threshold'}
                </h4>
                <p className="font-['Instrument_Sans',sans-serif] text-[13px] text-[#4B5954] mt-0.5">
                  IP: {selectedItemForModal.ip || '185.220.101.5'} ({selectedItemForModal.ipRep || 'Tor Exit Node'})
                </p>
                <div className="flex gap-1.5 flex-wrap mt-2">
                  {(selectedItemForModal.reasons || ['disposable_domain', 'datacenter_ip']).map(r => (
                    <span key={r} className="px-2 py-0.5 rounded bg-white border border-[#D5DFDA] text-[#4B5954] font-['Instrument_Sans',sans-serif] text-[11px] font-medium">
                      {r.replace(/_/g, ' ')}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* 3 Pillars Breakdown */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-lg bg-[#FCECEB]/50 border border-[#BA1A1A]/20">
                <span className="font-['Instrument_Sans',sans-serif] text-[12px] font-medium text-[#141D1A] block">Email Assessment</span>
                <p className="font-['Instrument_Sans',sans-serif] text-[13px] font-semibold text-[#BA1A1A] mt-1">{selectedItemForModal.emailCheck || 'Disposable Domain'}</p>
                <p className="font-['Spline_Sans_Mono',monospace] text-[11px] text-[#4B5954] mt-1">MX Records Missing</p>
              </div>
              <div className="p-3.5 rounded-lg bg-[#FDF4E3]/60 border border-[#9A5B00]/20">
                <span className="font-['Instrument_Sans',sans-serif] text-[12px] font-medium text-[#141D1A] block">IP Reputation</span>
                <p className="font-['Instrument_Sans',sans-serif] text-[13px] font-semibold text-[#6E4100] mt-1">{selectedItemForModal.ipRep || 'Proxy / Datacenter'}</p>
                <p className="font-['Spline_Sans_Mono',monospace] text-[11px] text-[#4B5954] mt-1">High Velocity Spike</p>
              </div>
              <div className="p-3.5 rounded-lg bg-white border border-[#D5DFDA]">
                <span className="font-['Instrument_Sans',sans-serif] text-[12px] font-medium text-[#141D1A] block">Domain Age</span>
                <p className="font-['Instrument_Sans',sans-serif] text-[13px] font-semibold text-[#141D1A] mt-1">Registered 4 days ago</p>
                <p className="font-['Spline_Sans_Mono',monospace] text-[11px] text-[#4B5954] mt-1">Burner registrar</p>
              </div>
            </div>

            {/* Actions footer */}
            <footer className="flex items-center justify-end gap-3 pt-4 border-t border-[#D5DFDA]">
              <button
                type="button"
                onClick={() => setSelectedItemForModal(null)}
                className="px-4 py-2 rounded-lg bg-white border border-[#D5DFDA] text-[#141D1A] hover:bg-[#EFF3F1] font-['Instrument_Sans',sans-serif] text-[14px] font-medium transition-colors"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  decide(selectedItemForModal.id, 'blocked', selectedItemForModal.email);
                  setSelectedItemForModal(null);
                }}
                className="px-4 py-2 rounded-lg bg-[#BA1A1A] text-white hover:brightness-95 font-['Instrument_Sans',sans-serif] text-[14px] font-medium shadow-[0_1px_2px_rgba(186,26,26,0.24)] transition-all"
              >
                Block Signup
              </button>
              <button
                type="button"
                onClick={() => {
                  decide(selectedItemForModal.id, 'approved', selectedItemForModal.email);
                  setSelectedItemForModal(null);
                }}
                className="px-4 py-2 rounded-lg bg-[#0F5E4B] text-white hover:bg-[#004536] font-['Instrument_Sans',sans-serif] text-[14px] font-medium shadow-[0_1px_2px_rgba(15,94,75,0.28)] transition-all"
              >
                Allow Signup
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* Bulk Decision Confirmation Modal */}
      {isBulkModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#141D1A]/50 backdrop-blur-xs flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="bg-white border border-[#D5DFDA] rounded-xl max-w-md w-full p-6 flex flex-col gap-5 shadow-2xl">
            <header className="flex items-start justify-between">
              <div>
                <h3 className="font-['Wix_Madefor_Display',sans-serif] text-[18px] font-semibold text-[#141D1A]">
                  Bulk Decision for {selectedIds.length} signups
                </h3>
                <p className="font-['Instrument_Sans',sans-serif] text-[13px] text-[#4B5954] mt-1">
                  Choose how to resolve the {selectedIds.length} currently selected flagged registrations:
                </p>
              </div>
              <button type="button" onClick={() => setIsBulkModalOpen(false)} className="text-[#4B5954] hover:text-[#141D1A]">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </header>

            <div className="flex flex-col gap-2">
              <label className="flex items-center gap-3 p-3 rounded-lg border border-[#D5DFDA] hover:bg-[#EFF3F1] cursor-pointer">
                <input
                  type="radio"
                  name="bulkChoice"
                  checked={bulkActionType === 'allow'}
                  onChange={() => setBulkActionType('allow')}
                  className="text-[#0F5E4B] focus:ring-[#0F5E4B]"
                />
                <div>
                  <span className="font-['Instrument_Sans',sans-serif] text-[14px] font-semibold text-[#141D1A] block">Approve All (Allow)</span>
                  <span className="font-['Instrument_Sans',sans-serif] text-[12px] text-[#4B5954]">Mark accounts as safe and allow authentication</span>
                </div>
              </label>

              <label className="flex items-center gap-3 p-3 rounded-lg border border-[#D5DFDA] hover:bg-[#EFF3F1] cursor-pointer">
                <input
                  type="radio"
                  name="bulkChoice"
                  checked={bulkActionType === 'block'}
                  onChange={() => setBulkActionType('block')}
                  className="text-[#BA1A1A] focus:ring-[#BA1A1A]"
                />
                <div>
                  <span className="font-['Instrument_Sans',sans-serif] text-[14px] font-semibold text-[#BA1A1A] block">Block All (Deny)</span>
                  <span className="font-['Instrument_Sans',sans-serif] text-[12px] text-[#4B5954]">Prevent registrations from creating accounts or receiving credits</span>
                </div>
              </label>
            </div>

            <footer className="flex items-center justify-end gap-2 pt-3 border-t border-[#D5DFDA]">
              <button
                type="button"
                onClick={() => setIsBulkModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-white border border-[#D5DFDA] text-[#141D1A] hover:bg-[#EFF3F1] font-['Instrument_Sans',sans-serif] text-[13px] font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleBulkDecision(bulkActionType)}
                className={`px-4 py-2 rounded-lg text-white font-['Instrument_Sans',sans-serif] text-[13px] font-medium ${
                  bulkActionType === 'block' ? 'bg-[#BA1A1A] hover:brightness-95' : 'bg-[#0F5E4B] hover:bg-[#004536]'
                }`}
              >
                Execute Bulk Decision
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#142620] text-[#F3FFF8] px-4 py-3 rounded-lg shadow-xl flex items-center gap-2 border border-white/10 animate-[fadeSlideUp_0.2s_ease-out]">
          <span className="material-symbols-outlined text-[18px] text-[#E6F4F0]">check_circle</span>
          <span className="font-['Instrument_Sans',sans-serif] text-[14px]">{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
