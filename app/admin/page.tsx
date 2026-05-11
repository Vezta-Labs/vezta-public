'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

type KeySource = 'WAITLIST' | 'INVESTOR' | 'VOLUME_EARNED' | 'KOL_WEEKLY';
type KeyStatus = 'ACTIVE' | 'USED' | 'REVOKED';

interface AccessKey {
  id: string;
  key: string;
  status: KeyStatus;
  source: KeySource;
  createdAt: string;
  usedAt: string | null;
  revokedAt: string | null;
  revokedReason: string | null;
  usedByEmail: string | null;
  usedByWallet: string | null;
}

interface AccessKeyStats {
  investor: { ACTIVE: number; USED: number; REVOKED: number };
  waitlist: { ACTIVE: number; USED: number; REVOKED: number };
  volumeEarned: { ACTIVE: number; USED: number; REVOKED: number };
  kolWeekly: { ACTIVE: number; USED: number; REVOKED: number };
}

type WaitlistStatus = 'PENDING_TWEET' | 'TWEET_VERIFIED' | 'KEY_ACTIVATED' | 'UNSUBSCRIBED';

interface WaitlistEntry {
  id: string;
  email: string;
  position: number;
  status: WaitlistStatus;
  tweetUrl: string | null;
  tweetVerifiedAt: string | null;
  xHandle: string | null;
  source: string | null;
  createdAt: string;
  accessKey: string | null;
  email2SentAt: string | null;
}

interface AvailableAccessKey {
  id: string;
  key: string;
  createdAt: string;
}

type ReleaseStatusFilter = WaitlistStatus | '';

interface ReleaseResult {
  sent: { entryId: string; email: string; key: string }[];
  failed: { entryId: string; email: string | null; reason: string }[];
}

interface WaitlistStats {
  total: number;
  byStatus: {
    pendingTweet: number;
    tweetVerified: number;
    keyActivated: number;
    unsubscribed: number;
  };
  timeBuckets: { h24: number; d3: number; d7: number; d30: number };
  timeSeries: { time: number; count: number }[];
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1';

async function fetchWithAuth(url: string, options: RequestInit = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${(await getAdminToken())}`,
      ...options.headers,
    },
  });
  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: 'Request failed' }));
    throw new Error(error.message || 'Request failed');
  }
  return res.json();
}

function getAdminToken(): string {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem('admin_token') || '';
}

function setAdminToken(token: string) {
  if (typeof window !== 'undefined') {
    localStorage.setItem('admin_token', token);
  }
}

export default function AdminPage() {
  const router = useRouter();
  const [stats, setStats] = useState<AccessKeyStats | null>(null);
  const [keys, setKeys] = useState<AccessKey[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sourceFilter, setSourceFilter] = useState<KeySource | ''>('');
  const [statusFilter, setStatusFilter] = useState<KeyStatus | ''>('');
  const [searchKey, setSearchKey] = useState('');
  const [exporting, setExporting] = useState(false);
  const [revoking, setRevoking] = useState<string | null>(null);

  const [waitlistStats, setWaitlistStats] = useState<WaitlistStats | null>(null);
  const [waitlistEntries, setWaitlistEntries] = useState<WaitlistEntry[]>([]);
  const [waitlistCursor, setWaitlistCursor] = useState<string | null>(null);
  const [waitlistLoading, setWaitlistLoading] = useState(false);
  const [waitlistStatusFilter, setWaitlistStatusFilter] = useState<WaitlistStatus | ''>('');
  const [waitlistSearch, setWaitlistSearch] = useState('');
  const [chartTimeframe, setChartTimeframe] = useState<'24h' | '3d' | '7d' | '30d'>('7d');
  const [updatingEntry, setUpdatingEntry] = useState<string | null>(null);

  const [releaseEntries, setReleaseEntries] = useState<WaitlistEntry[]>([]);
  const [releaseCursor, setReleaseCursor] = useState<string | null>(null);
  const [releaseLoading, setReleaseLoading] = useState(false);
  const [releaseStatusFilter, setReleaseStatusFilter] = useState<ReleaseStatusFilter>('');
  const [releaseSearch, setReleaseSearch] = useState('');
  const [showAlreadySent, setShowAlreadySent] = useState(false);
  const [selectedEntryIds, setSelectedEntryIds] = useState<Set<string>>(new Set());
  const [availableKeys, setAvailableKeys] = useState<AvailableAccessKey[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalAssignments, setModalAssignments] = useState<
    { entryId: string; email: string; specificKey: string }[]
  >([]);
  const [releaseSubmitting, setReleaseSubmitting] = useState(false);
  const [lastReleaseResult, setLastReleaseResult] = useState<ReleaseResult | null>(null);

  const checkAuth = useCallback(() => {
    const token = getAdminToken();
    if (!token) {
      router.push('/admin/login');
    }
  }, [router]);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const fetchStats = async () => {
    try {
      const data = await fetchWithAuth(`${API_URL}/admin/access-keys/stats`);
      setStats(data);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
  };

  const fetchKeys = async (loadMore = false, searchOverride?: string) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (sourceFilter) params.set('source', sourceFilter);
      if (statusFilter) params.set('status', statusFilter);
      const searchValue = searchOverride !== undefined ? searchOverride : searchKey.trim();
      if (searchValue) params.set('search', searchValue);
      if (loadMore && cursor) params.set('cursor', cursor);
      params.set('limit', '50');

      const data = await fetchWithAuth(`${API_URL}/admin/access-keys?${params}`);
      if (loadMore) {
        setKeys((prev) => [...prev, ...data.keys]);
      } else {
        setKeys(data.keys);
      }
      setCursor(data.cursor);
    } catch (error) {
      console.error('Failed to fetch keys:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    fetchKeys();
  }, []);

  useEffect(() => {
    fetchKeys();
  }, [sourceFilter, statusFilter]);

  const fetchWaitlistStats = async () => {
    try {
      const data = await fetchWithAuth(`${API_URL}/admin/waitlist/stats`);
      setWaitlistStats(data);
    } catch (error) {
      console.error('Failed to fetch waitlist stats:', error);
    }
  };

  const fetchWaitlistEntries = async (loadMore = false) => {
    setWaitlistLoading(true);
    try {
      const params = new URLSearchParams();
      if (waitlistStatusFilter) params.set('status', waitlistStatusFilter);
      if (waitlistSearch) params.set('search', waitlistSearch);
      if (loadMore && waitlistCursor) params.set('cursor', waitlistCursor);
      params.set('limit', '50');

      const data = await fetchWithAuth(`${API_URL}/admin/waitlist/entries?${params}`);
      if (loadMore) {
        setWaitlistEntries((prev) => [...prev, ...data.entries]);
      } else {
        setWaitlistEntries(data.entries);
      }
      setWaitlistCursor(data.cursor);
    } catch (error) {
      console.error('Failed to fetch waitlist entries:', error);
    } finally {
      setWaitlistLoading(false);
    }
  };

  useEffect(() => {
    fetchWaitlistStats();
    fetchWaitlistEntries();
  }, []);

  useEffect(() => {
    fetchWaitlistEntries();
  }, [waitlistStatusFilter, waitlistSearch]);

  const fetchReleaseEntries = useCallback(
    async (loadMore = false) => {
      setReleaseLoading(true);
      try {
        const params = new URLSearchParams();
        if (releaseStatusFilter) {
          params.set('status', releaseStatusFilter);
        }
        if (releaseSearch) params.set('search', releaseSearch);
        if (loadMore && releaseCursor) params.set('cursor', releaseCursor);
        params.set('limit', '100');

        const data = await fetchWithAuth(`${API_URL}/admin/waitlist/entries?${params}`);
        if (loadMore) {
          setReleaseEntries((prev) => [...prev, ...data.entries]);
        } else {
          setReleaseEntries(data.entries);
        }
        setReleaseCursor(data.cursor);
      } catch (error) {
        console.error('Failed to fetch release candidates:', error);
      } finally {
        setReleaseLoading(false);
      }
    },
    [releaseStatusFilter, releaseSearch, releaseCursor],
  );

  const fetchAvailableKeys = useCallback(async () => {
    try {
      const data = await fetchWithAuth(`${API_URL}/admin/waitlist/access-keys/available`);
      setAvailableKeys(data);
    } catch (error) {
      console.error('Failed to fetch available keys:', error);
    }
  }, []);

  useEffect(() => {
    fetchReleaseEntries();
    fetchAvailableKeys();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [releaseStatusFilter]);

  const visibleReleaseRows = releaseEntries.filter((e) =>
    showAlreadySent ? true : !e.email2SentAt,
  );
  const selectableRowIds = visibleReleaseRows
    .filter((e) => !e.email2SentAt)
    .map((e) => e.id);
  const allSelected =
    selectableRowIds.length > 0 &&
    selectableRowIds.every((id) => selectedEntryIds.has(id));

  const toggleRowSelected = (id: string) => {
    setSelectedEntryIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedEntryIds(new Set());
    } else {
      setSelectedEntryIds(new Set(selectableRowIds));
    }
  };

  const openReleaseModal = (entryIds: string[]) => {
    const rows = releaseEntries.filter((e) => entryIds.includes(e.id));
    setModalAssignments(
      rows.map((e) => ({ entryId: e.id, email: e.email, specificKey: '' })),
    );
    setLastReleaseResult(null);
    setModalOpen(true);
  };

  const updateAssignmentKey = (entryId: string, specificKey: string) => {
    setModalAssignments((prev) =>
      prev.map((a) => (a.entryId === entryId ? { ...a, specificKey } : a)),
    );
  };

  const modalDuplicateKey = (() => {
    const used = new Map<string, number>();
    for (const a of modalAssignments) {
      if (!a.specificKey) continue;
      used.set(a.specificKey, (used.get(a.specificKey) ?? 0) + 1);
    }
    for (const [k, count] of used.entries()) {
      if (count > 1) return k;
    }
    return null;
  })();

  const submitRelease = async () => {
    if (modalDuplicateKey) return;
    setReleaseSubmitting(true);
    try {
      const result = (await fetchWithAuth(
        `${API_URL}/admin/waitlist/release-access-code`,
        {
          method: 'POST',
          body: JSON.stringify({
            assignments: modalAssignments.map((a) => ({
              entryId: a.entryId,
              ...(a.specificKey ? { specificKey: a.specificKey } : {}),
            })),
          }),
        },
      )) as ReleaseResult;
      setLastReleaseResult(result);
      setSelectedEntryIds(new Set());
      await Promise.all([fetchReleaseEntries(), fetchAvailableKeys()]);
    } catch (error) {
      console.error('Release failed:', error);
      alert(`Release failed: ${(error as Error).message}`);
    } finally {
      setReleaseSubmitting(false);
    }
  };

  const handleUpdateEntryStatus = async (id: string, status: WaitlistStatus) => {
    setUpdatingEntry(id);
    try {
      await fetchWithAuth(`${API_URL}/admin/waitlist/entries/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      fetchWaitlistEntries();
      fetchWaitlistStats();
    } catch (error) {
      console.error('Failed to update entry:', error);
      alert('Failed to update entry');
    } finally {
      setUpdatingEntry(null);
    }
  };

  const handleWaitlistExport = async () => {
    setExporting(true);
    try {
      const lines = await fetchWithAuth(`${API_URL}/admin/waitlist/export`);
      const csv = lines.join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `waitlist-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to export waitlist:', error);
      alert('Failed to export waitlist');
    } finally {
      setExporting(false);
    }
  };

  const handleExport = async (source: KeySource) => {
    setExporting(true);
    try {
      const keys = await fetchWithAuth(`${API_URL}/admin/access-keys/export/${source}`);
      const blob = new Blob([keys.join('\n')], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${source.toLowerCase()}-keys.txt`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to export:', error);
      alert('Failed to export keys');
    } finally {
      setExporting(false);
    }
  };

  const handleRevoke = async (key: string) => {
    const reason = prompt('Enter reason for revoking this key:');
    if (!reason) return;

    setRevoking(key);
    try {
      await fetchWithAuth(`${API_URL}/admin/access-keys/revoke`, {
        method: 'POST',
        body: JSON.stringify({ key, reason }),
      });
      fetchKeys();
      fetchStats();
    } catch (error) {
      console.error('Failed to revoke:', error);
      alert('Failed to revoke key');
    } finally {
      setRevoking(null);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('admin_token');
    router.push('/admin/login');
  };

  const handleSearch = () => {
    fetchKeys(false, searchKey.trim());
  };

  const getStatusColor = (status: KeyStatus) => {
    switch (status) {
      case 'ACTIVE': return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'USED': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'REVOKED': return 'bg-red-500/20 text-red-400 border-red-500/30';
    }
  };

  const getSourceColor = (source: KeySource) => {
    switch (source) {
      case 'INVESTOR': return 'bg-purple-500/20 text-purple-400 border-purple-500/30';
      case 'WAITLIST': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'VOLUME_EARNED': return 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30';
      case 'KOL_WEEKLY': return 'bg-pink-500/20 text-pink-400 border-pink-500/30';
    }
  };

  const getWaitlistStatusColor = (status: WaitlistStatus) => {
    switch (status) {
      case 'PENDING_TWEET': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'TWEET_VERIFIED': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'KEY_ACTIVATED': return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'UNSUBSCRIBED': return 'bg-red-500/20 text-red-400 border-red-500/30';
    }
  };

  const totalActive = stats 
    ? stats.investor.ACTIVE + stats.waitlist.ACTIVE + stats.volumeEarned.ACTIVE + stats.kolWeekly.ACTIVE 
    : 0;
  const totalUsed = stats 
    ? stats.investor.USED + stats.waitlist.USED + stats.volumeEarned.USED + stats.kolWeekly.USED 
    : 0;

  return (
    <div className="min-h-screen bg-black text-white p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">Admin Dashboard</h1>
          <button
            onClick={handleLogout}
            className="text-zinc-400 hover:text-white"
          >
            Logout
          </button>
        </div>

        <Tabs defaultValue="keys" className="space-y-6">
          <TabsList className="bg-zinc-900 border-zinc-800">
            <TabsTrigger value="keys" className="data-[state=active]:bg-zinc-800">Keys</TabsTrigger>
            <TabsTrigger value="stats" className="data-[state=active]:bg-zinc-800">Stats</TabsTrigger>
            <TabsTrigger value="export" className="data-[state=active]:bg-zinc-800">Export</TabsTrigger>
            <TabsTrigger value="waitlist" className="data-[state=active]:bg-zinc-800">Waitlist</TabsTrigger>
            <TabsTrigger value="release" className="data-[state=active]:bg-zinc-800">Access code release</TabsTrigger>
          </TabsList>

          <TabsContent value="keys" className="space-y-4">
            <div className="flex gap-4 flex-wrap">
              <div className="flex gap-2">
                <select
                  value={sourceFilter}
                  onChange={(e) => setSourceFilter(e.target.value as KeySource | '')}
                  className="bg-zinc-900 border border-zinc-800 rounded px-3 py-2 text-sm"
                >
                  <option value="">All Sources</option>
                  <option value="INVESTOR">Investor</option>
                  <option value="WAITLIST">Waitlist</option>
                  <option value="VOLUME_EARNED">Volume Earned</option>
                  <option value="KOL_WEEKLY">KOL Weekly</option>
                </select>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as KeyStatus | '')}
                  className="bg-zinc-900 border border-zinc-800 rounded px-3 py-2 text-sm"
                >
                  <option value="">All Status</option>
                  <option value="ACTIVE">Active</option>
                  <option value="USED">Used</option>
                  <option value="REVOKED">Revoked</option>
                </select>
              </div>
              <div className="flex gap-2">
                <Input
                  placeholder="Search key..."
                  value={searchKey}
                  onChange={(e) => setSearchKey(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                  className="bg-zinc-900 border-zinc-800 w-40"
                />
                <Button onClick={handleSearch} variant="outline" size="sm">
                  Search
                </Button>
              </div>
            </div>

            <div className="border border-zinc-800 rounded-lg overflow-hidden">
              <table className="w-full">
                <thead className="bg-zinc-900/50 text-zinc-400 text-sm">
                  <tr>
                    <th className="text-left p-3">Key</th>
                    <th className="text-left p-3">Source</th>
                    <th className="text-left p-3">Status</th>
                    <th className="text-left p-3">Used By</th>
                    <th className="text-left p-3">Created</th>
                    <th className="text-left p-3">Used</th>
                    <th className="text-left p-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {keys.map((key) => (
                    <tr key={key.id} className="hover:bg-zinc-900/30">
                      <td className="p-3 font-mono">{key.key}</td>
                      <td className="p-3">
                        <Badge className={getSourceColor(key.source)}>
                          {key.source}
                        </Badge>
                      </td>
                      <td className="p-3">
                        <Badge className={getStatusColor(key.status)}>
                          {key.status}
                        </Badge>
                      </td>
                      <td className="p-3 text-zinc-400 text-sm truncate max-w-[150px]">
                        {key.usedByEmail || (key.usedByWallet ? `${key.usedByWallet.slice(0, 6)}...${key.usedByWallet.slice(-4)}` : '-')}
                      </td>
                      <td className="p-3 text-zinc-400 text-sm">
                        {new Date(key.createdAt).toLocaleDateString()}
                      </td>
                      <td className="p-3 text-zinc-400 text-sm">
                        {key.usedAt ? new Date(key.usedAt).toLocaleDateString() : '-'}
                      </td>
                      <td className="p-3">
                        {key.status === 'ACTIVE' && (
                          <button
                            onClick={() => handleRevoke(key.key)}
                            disabled={revoking === key.key}
                            className="text-red-400 hover:text-red-300 text-sm disabled:opacity-50"
                          >
                            {revoking === key.key ? 'Revoking...' : 'Revoke'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {cursor && (
              <div className="flex justify-center">
                <Button
                  onClick={() => fetchKeys(true)}
                  disabled={loading}
                  variant="outline"
                >
                  Load More
                </Button>
              </div>
            )}
          </TabsContent>

          <TabsContent value="stats">
            {stats && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {Object.entries(stats).map(([source, data]) => (
                  <div key={source} className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-4">
                    <h3 className="text-lg font-medium mb-3 capitalize">{source.replace('_', ' ')}</h3>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-zinc-400">Active</span>
                        <span className="text-green-400">{data.ACTIVE}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-400">Used</span>
                        <span className="text-blue-400">{data.USED}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-zinc-400">Revoked</span>
                        <span className="text-red-400">{data.REVOKED}</span>
                      </div>
                    </div>
                  </div>
                ))}
                <div className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-4">
                  <h3 className="text-lg font-medium mb-3">Total</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Active</span>
                      <span className="text-green-400">{totalActive}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-400">Used</span>
                      <span className="text-blue-400">{totalUsed}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="export">
            <div className="space-y-4">
              <p className="text-zinc-400">Export active access keys for different sources:</p>
              <div className="flex gap-4">
                <Button
                  onClick={() => handleExport('INVESTOR')}
                  disabled={exporting}
                  className="bg-purple-600 hover:bg-purple-700"
                >
                  Export Investor Keys
                </Button>
                <Button
                  onClick={() => handleExport('WAITLIST')}
                  disabled={exporting}
                  className="bg-yellow-600 hover:bg-yellow-700"
                >
                  Export Waitlist Keys
                </Button>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="waitlist" className="space-y-6">
            {waitlistStats && (
              <>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  <div className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-4">
                    <p className="text-sm text-zinc-400 mb-1">Total</p>
                    <p className="text-2xl font-bold">{waitlistStats.total.toLocaleString()}</p>
                  </div>
                  <div className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-4">
                    <p className="text-sm text-zinc-400 mb-1">24h</p>
                    <p className="text-2xl font-bold text-green-400">{waitlistStats.timeBuckets.h24.toLocaleString()}</p>
                  </div>
                  <div className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-4">
                    <p className="text-sm text-zinc-400 mb-1">3 Days</p>
                    <p className="text-2xl font-bold text-green-400">{waitlistStats.timeBuckets.d3.toLocaleString()}</p>
                  </div>
                  <div className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-4">
                    <p className="text-sm text-zinc-400 mb-1">7 Days</p>
                    <p className="text-2xl font-bold text-green-400">{waitlistStats.timeBuckets.d7.toLocaleString()}</p>
                  </div>
                  <div className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-4">
                    <p className="text-sm text-zinc-400 mb-1">30 Days</p>
                    <p className="text-2xl font-bold text-green-400">{waitlistStats.timeBuckets.d30.toLocaleString()}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-4">
                    <p className="text-sm text-zinc-400 mb-1">Pending Tweet</p>
                    <p className="text-xl font-bold text-yellow-400">{waitlistStats.byStatus.pendingTweet.toLocaleString()}</p>
                  </div>
                  <div className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-4">
                    <p className="text-sm text-zinc-400 mb-1">Tweet Verified</p>
                    <p className="text-xl font-bold text-blue-400">{waitlistStats.byStatus.tweetVerified.toLocaleString()}</p>
                  </div>
                  <div className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-4">
                    <p className="text-sm text-zinc-400 mb-1">Key Activated</p>
                    <p className="text-xl font-bold text-green-400">{waitlistStats.byStatus.keyActivated.toLocaleString()}</p>
                  </div>
                  <div className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-4">
                    <p className="text-sm text-zinc-400 mb-1">Unsubscribed</p>
                    <p className="text-xl font-bold text-red-400">{waitlistStats.byStatus.unsubscribed.toLocaleString()}</p>
                  </div>
                </div>

                <div className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-4">
                    <p className="text-sm font-medium">Signups Over Time</p>
                    <div className="flex gap-1">
                      {(['24h', '3d', '7d', '30d'] as const).map((tf) => (
                        <button
                          key={tf}
                          onClick={() => setChartTimeframe(tf)}
                          className={`px-2.5 py-1 text-xs rounded transition-colors ${
                            chartTimeframe === tf
                              ? 'bg-primary text-primary-foreground font-semibold'
                              : 'text-zinc-400 hover:text-white'
                          }`}
                        >
                          {tf.toUpperCase()}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="h-[200px] w-full">
                    {waitlistStats.timeSeries.length === 0 ? (
                      <div className="h-full flex items-center justify-center text-sm text-zinc-500">
                        No time series data
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart
                          data={waitlistStats.timeSeries.map((p) => ({
                            time: new Date(p.time * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
                            count: p.count,
                          }))}
                          margin={{ top: 4, right: 4, left: 4, bottom: 0 }}
                        >
                          <defs>
                            <linearGradient id="waitlistGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#D4FF2B" stopOpacity={0.15} />
                              <stop offset="100%" stopColor="#D4FF2B" stopOpacity={0.0} />
                            </linearGradient>
                          </defs>
                          <XAxis
                            dataKey="time"
                            tick={{ fontSize: 10, fill: '#8C8C8C' }}
                            tickLine={false}
                            axisLine={false}
                            interval="equidistantPreserveStart"
                            minTickGap={40}
                          />
                          <YAxis
                            tick={{ fontSize: 10, fill: '#8C8C8C' }}
                            tickLine={false}
                            axisLine={false}
                            domain={['auto', 'auto']}
                            width={44}
                          />
                          <Tooltip
                            contentStyle={{
                              background: '#111111',
                              border: '1px solid #262626',
                              borderRadius: '4px',
                              fontSize: 12,
                            }}
                            formatter={(value) => [Number(value).toLocaleString(), 'Signups']}
                          />
                          <Area
                            type="monotone"
                            dataKey="count"
                            stroke="#D4FF2B"
                            strokeWidth={1.5}
                            fill="url(#waitlistGrad)"
                            dot={false}
                            activeDot={{ r: 3, fill: '#D4FF2B' }}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>
              </>
            )}

            <div className="space-y-4">
              <div className="flex gap-4 flex-wrap items-center justify-between">
                <div className="flex gap-2">
                  <select
                    value={waitlistStatusFilter}
                    onChange={(e) => setWaitlistStatusFilter(e.target.value as WaitlistStatus | '')}
                    className="bg-zinc-900 border border-zinc-800 rounded px-3 py-2 text-sm"
                  >
                    <option value="">All Status</option>
                    <option value="PENDING_TWEET">Pending Tweet</option>
                    <option value="TWEET_VERIFIED">Tweet Verified</option>
                    <option value="KEY_ACTIVATED">Key Activated</option>
                    <option value="UNSUBSCRIBED">Unsubscribed</option>
                  </select>
                  <Input
                    placeholder="Search email..."
                    value={waitlistSearch}
                    onChange={(e) => setWaitlistSearch(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && fetchWaitlistEntries()}
                    className="bg-zinc-900 border-zinc-800 w-48"
                  />
                  <Button onClick={() => fetchWaitlistEntries()} variant="outline" size="sm">
                    Search
                  </Button>
                </div>
                <Button
                  onClick={handleWaitlistExport}
                  disabled={exporting}
                  variant="outline"
                  size="sm"
                >
                  Export CSV
                </Button>
              </div>

              <div className="border border-zinc-800 rounded-lg overflow-hidden">
                <table className="w-full">
                  <thead className="bg-zinc-900/50 text-zinc-400 text-sm">
                    <tr>
                      <th className="text-left p-3">Email</th>
                      <th className="text-left p-3">Position</th>
                      <th className="text-left p-3">Status</th>
                      <th className="text-left p-3">X Handle</th>
                      <th className="text-left p-3">Joined</th>
                      <th className="text-left p-3">Access Key</th>
                      <th className="text-left p-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800">
                    {waitlistEntries.map((entry) => (
                      <tr key={entry.id} className="hover:bg-zinc-900/30">
                        <td className="p-3 text-sm">{entry.email}</td>
                        <td className="p-3 text-sm text-zinc-400">#{entry.position}</td>
                        <td className="p-3">
                          <Badge className={getWaitlistStatusColor(entry.status)}>
                            {entry.status.replace('_', ' ')}
                          </Badge>
                        </td>
                        <td className="p-3 text-sm text-zinc-400">{entry.xHandle ?? '-'}</td>
                        <td className="p-3 text-sm text-zinc-400">
                          {new Date(entry.createdAt).toLocaleDateString()}
                        </td>
                        <td className="p-3 text-sm font-mono text-green-400">
                          {entry.accessKey ?? '-'}
                        </td>
                        <td className="p-3">
                          <select
                            value={entry.status}
                            onChange={(e) => handleUpdateEntryStatus(entry.id, e.target.value as WaitlistStatus)}
                            disabled={updatingEntry === entry.id}
                            className="bg-zinc-900 border border-zinc-700 rounded px-2 py-1 text-xs disabled:opacity-50"
                          >
                            <option value="PENDING_TWEET">Pending Tweet</option>
                            <option value="TWEET_VERIFIED">Tweet Verified</option>
                            <option value="KEY_ACTIVATED">Key Activated</option>
                            <option value="UNSUBSCRIBED">Unsubscribed</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {waitlistCursor && (
                <div className="flex justify-center">
                  <Button
                    onClick={() => fetchWaitlistEntries(true)}
                    disabled={waitlistLoading}
                    variant="outline"
                  >
                    Load More
                  </Button>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="release" className="space-y-4">
            <div className="bg-zinc-900/30 border border-zinc-800 rounded-lg p-4 text-sm text-zinc-300 space-y-2">
              <p>
                Release access codes to selected waitlist entries via email
                (sender: <span className="font-mono text-zinc-100">no-reply@vezta.io</span>).
                Any waitlist user is eligible regardless of status.
              </p>
              <p className="text-xs text-zinc-500">
                {availableKeys.length} unassigned ACTIVE waitlist code
                {availableKeys.length === 1 ? '' : 's'} remaining in the pool.
                Already-sent rows are skipped silently if re-selected.
              </p>
            </div>

            <div className="flex gap-3 flex-wrap items-center">
              <select
                value={releaseStatusFilter}
                onChange={(e) =>
                  setReleaseStatusFilter(e.target.value as ReleaseStatusFilter)
                }
                className="bg-zinc-900 border border-zinc-800 rounded px-3 py-2 text-sm"
              >
                <option value="">All Status</option>
                <option value="PENDING_TWEET">Pending Tweet</option>
                <option value="TWEET_VERIFIED">Tweet Verified</option>
                <option value="KEY_ACTIVATED">Key Activated</option>
                <option value="UNSUBSCRIBED">Unsubscribed</option>
              </select>
              <Input
                placeholder="Search email..."
                value={releaseSearch}
                onChange={(e) => setReleaseSearch(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && fetchReleaseEntries()}
                className="bg-zinc-900 border-zinc-800 w-56"
              />
              <Button onClick={() => fetchReleaseEntries()} variant="outline" size="sm">
                Search
              </Button>
              <label className="flex items-center gap-2 text-sm text-zinc-400 ml-auto">
                <input
                  type="checkbox"
                  checked={showAlreadySent}
                  onChange={(e) => setShowAlreadySent(e.target.checked)}
                  className="accent-primary"
                />
                Show already-sent
              </label>
            </div>

            {selectedEntryIds.size > 0 && (
              <div className="sticky top-2 z-10 flex items-center justify-between bg-primary/10 border border-primary/30 rounded-lg px-4 py-3">
                <p className="text-sm text-primary font-medium">
                  {selectedEntryIds.size} selected
                </p>
                <div className="flex gap-2">
                  <Button
                    onClick={() => setSelectedEntryIds(new Set())}
                    variant="outline"
                    size="sm"
                  >
                    Clear
                  </Button>
                  <Button
                    onClick={() => openReleaseModal(Array.from(selectedEntryIds))}
                    size="sm"
                    className="bg-primary text-primary-foreground hover:bg-primary/90"
                  >
                    Release {selectedEntryIds.size} code
                    {selectedEntryIds.size === 1 ? '' : 's'}
                  </Button>
                </div>
              </div>
            )}

            <div className="border border-zinc-800 rounded-lg overflow-hidden">
              <table className="w-full">
                <thead className="bg-zinc-900/50 text-zinc-400 text-sm">
                  <tr>
                    <th className="text-left p-3 w-10">
                      <input
                        type="checkbox"
                        checked={allSelected}
                        onChange={toggleSelectAll}
                        disabled={selectableRowIds.length === 0}
                        className="accent-primary"
                      />
                    </th>
                    <th className="text-left p-3">Email</th>
                    <th className="text-left p-3">Status</th>
                    <th className="text-left p-3">Position</th>
                    <th className="text-left p-3">Sent?</th>
                    <th className="text-left p-3">Code</th>
                    <th className="text-left p-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {visibleReleaseRows.map((entry) => {
                    const sent = !!entry.email2SentAt;
                    return (
                      <tr key={entry.id} className="hover:bg-zinc-900/30">
                        <td className="p-3">
                          <input
                            type="checkbox"
                            checked={selectedEntryIds.has(entry.id)}
                            onChange={() => toggleRowSelected(entry.id)}
                            disabled={sent}
                            className="accent-primary disabled:opacity-30"
                          />
                        </td>
                        <td className="p-3 text-sm">{entry.email}</td>
                        <td className="p-3">
                          <Badge className={getWaitlistStatusColor(entry.status)}>
                            {entry.status.replace('_', ' ')}
                          </Badge>
                        </td>
                        <td className="p-3 text-sm text-zinc-400">#{entry.position}</td>
                        <td className="p-3 text-sm">
                          {sent ? (
                            <span className="text-green-400">
                              ✓ {new Date(entry.email2SentAt!).toLocaleString()}
                            </span>
                          ) : (
                            <span className="text-zinc-600">—</span>
                          )}
                        </td>
                        <td className="p-3 text-sm font-mono text-green-400">
                          {sent ? (entry.accessKey ?? '—') : <span className="text-zinc-600">—</span>}
                        </td>
                        <td className="p-3">
                          {!sent && (
                            <button
                              onClick={() => openReleaseModal([entry.id])}
                              className="text-primary hover:underline text-sm"
                            >
                              Release
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {visibleReleaseRows.length === 0 && !releaseLoading && (
                    <tr>
                      <td colSpan={7} className="p-6 text-center text-sm text-zinc-500">
                        No release candidates match the current filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {releaseCursor && (
              <div className="flex justify-center">
                <Button
                  onClick={() => fetchReleaseEntries(true)}
                  disabled={releaseLoading}
                  variant="outline"
                >
                  Load More
                </Button>
              </div>
            )}

            {lastReleaseResult && !modalOpen && (
              <div className="bg-zinc-900/50 border border-zinc-800 rounded-lg p-4 text-sm space-y-1">
                <p className="text-green-400">
                  ✓ {lastReleaseResult.sent.length} sent
                </p>
                {lastReleaseResult.failed.length > 0 && (
                  <>
                    <p className="text-red-400">
                      ✗ {lastReleaseResult.failed.length} failed
                    </p>
                    <ul className="text-xs text-zinc-400 list-disc list-inside">
                      {lastReleaseResult.failed.map((f) => (
                        <li key={f.entryId}>
                          {f.email ?? f.entryId} — {f.reason}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            )}
          </TabsContent>
        </Tabs>

        <Dialog open={modalOpen} onOpenChange={setModalOpen}>
          <DialogContent className="bg-zinc-950 border-zinc-800 max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                Release {modalAssignments.length} access code
                {modalAssignments.length === 1 ? '' : 's'}
              </DialogTitle>
              <DialogDescription className="text-zinc-400">
                Pick a specific code per row, or leave on &quot;Auto-assign&quot; to use the
                next available code from the pool.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-2 my-4">
              {modalAssignments.map((a) => (
                <div
                  key={a.entryId}
                  className="grid grid-cols-[1fr,200px] gap-3 items-center bg-zinc-900/40 border border-zinc-800 rounded p-2"
                >
                  <span className="text-sm truncate" title={a.email}>{a.email}</span>
                  <select
                    value={a.specificKey}
                    onChange={(e) => updateAssignmentKey(a.entryId, e.target.value)}
                    className="bg-zinc-900 border border-zinc-800 rounded px-2 py-1 text-xs font-mono"
                  >
                    <option value="">Auto-assign next available</option>
                    {availableKeys.map((k) => (
                      <option key={k.id} value={k.key}>
                        {k.key}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            {modalDuplicateKey && (
              <p className="text-sm text-red-400">
                The code <span className="font-mono">{modalDuplicateKey}</span> is
                selected for more than one row. Each code can only be used once.
              </p>
            )}

            {lastReleaseResult && (
              <div className="space-y-1 text-xs border-t border-zinc-800 pt-3">
                {lastReleaseResult.sent.length > 0 && (
                  <p className="text-green-400">
                    ✓ Sent {lastReleaseResult.sent.length}: {lastReleaseResult.sent.map((s) => s.email).join(', ')}
                  </p>
                )}
                {lastReleaseResult.failed.length > 0 && (
                  <ul className="text-red-400 list-disc list-inside">
                    {lastReleaseResult.failed.map((f) => (
                      <li key={f.entryId}>
                        {f.email ?? f.entryId} — {f.reason}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <DialogFooter>
              <Button variant="outline" onClick={() => setModalOpen(false)}>
                Close
              </Button>
              <Button
                onClick={submitRelease}
                disabled={releaseSubmitting || !!modalDuplicateKey || modalAssignments.length === 0}
                className="bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {releaseSubmitting
                  ? 'Sending...'
                  : `Release ${modalAssignments.length} code${modalAssignments.length === 1 ? '' : 's'}`}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}