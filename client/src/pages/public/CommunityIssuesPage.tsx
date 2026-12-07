import React, { useState, useEffect, useCallback } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { publicApi, complaintApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Complaint, Pagination as PaginationType } from '../../types';
import { resolveComplaintImageUrl } from '../../utils/media';
import {
  Search,
  ThumbsUp,
  MapPin,
  Calendar,
  Image as ImageIcon,
  Users,
  X,
  ArrowRight,
  RotateCcw,
  AlertTriangle,
  PlusCircle,
} from 'lucide-react';
import { Button } from '../../components/common/Button';
import { StatusBadge } from '../../components/common/StatusBadge';
import { PriorityBadge } from '../../components/common/PriorityBadge';
import { CategoryBadge } from '../../components/common/CategoryBadge';
import { CredibilityBadge } from '../../components/common/CredibilityBadge';
import { Pagination } from '../../components/common/Pagination';
import { CardSkeleton } from '../../components/common/SkeletonLoader';
import { EmptyState } from '../../components/common/EmptyState';

const CATEGORIES = [
  'Road Issues',
  'Street Light Problems',
  'Water Supply Issues',
  'Drainage & Sanitation',
  'Waste Management',
  'Public Facilities',
  'Other',
];

const STATUS_FILTERS = [
  { label: 'Open Issues', value: 'OPEN' },
  { label: 'Pending Review', value: 'PENDING' },
  { label: 'In Progress / Assigned', value: 'ACTIVE' },
  { label: 'Resolved', value: 'RESOLVED' },
  { label: 'All Non-Rejected', value: 'ALL' },
];

export const CommunityIssuesPage: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const { success, error: toastError } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  const isInsideCitizenPortal = location.pathname.startsWith('/citizen');

  const appliedSearch = searchParams.get('search') || '';
  const selectedCategory = searchParams.get('category') || 'ALL';
  const selectedStatus = (searchParams.get('status') || 'OPEN').toUpperCase();
  const sortBy = (searchParams.get('sortBy') === 'newest' ? 'newest' : 'votes') as 'votes' | 'newest';
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);

  const [searchDraft, setSearchDraft] = useState(appliedSearch);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [pagination, setPagination] = useState<PaginationType>({
    total: 0,
    page: 1,
    limit: 12,
    totalPages: 1,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [votingId, setVotingId] = useState<string | null>(null);

  useEffect(() => {
    setSearchDraft(appliedSearch);
  }, [appliedSearch]);

  const updateUrlParams = useCallback(
    (updates: Record<string, string | undefined>, resetPage = true) => {
      const next = new URLSearchParams(searchParams);
      Object.entries(updates).forEach(([key, val]) => {
        if (!val || (key !== 'status' && val === 'ALL')) {
          next.delete(key);
        } else {
          next.set(key, val);
        }
      });
      if (resetPage) next.delete('page');
      setSearchParams(next);
    },
    [searchParams, setSearchParams]
  );

  const fetchCommunity = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await publicApi.getCommunityComplaints({
        search: appliedSearch || undefined,
        category: selectedCategory,
        status: selectedStatus,
        sortBy,
        page,
        limit: 12,
      });
      if (res.success && res.data) {
        setComplaints(res.data);
        if (res.pagination) setPagination(res.pagination);
      } else {
        setError(res.message || 'Unable to load community issues.');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load community complaints.');
    } finally {
      setIsLoading(false);
    }
  }, [appliedSearch, selectedCategory, selectedStatus, sortBy, page]);

  useEffect(() => {
    fetchCommunity();
  }, [fetchCommunity]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateUrlParams({ search: searchDraft.trim() || undefined }, true);
  };

  const handleResetFilters = () => {
    setSearchDraft('');
    setSearchParams({});
  };

  const handleVote = async (c: Complaint) => {
    if (!isAuthenticated || !user) {
      navigate('/login', { state: { from: location } });
      return;
    }
    if (user.role !== 'CITIZEN') {
      toastError('Only registered citizens can vote. Admins manage priority in the Admin Console.');
      return;
    }

    setVotingId(c.id);
    try {
      const res = await complaintApi.toggleVote(c.id);
      if (res.success && res.data) {
        success(res.message || 'Confirmation vote updated.');
        setComplaints((prev) =>
          prev.map((item) =>
            item.id === c.id
              ? {
                  ...item,
                  voteCount: res.data!.voteCount,
                  userHasVoted: res.data!.voted,
                  credibility: res.data!.credibility,
                }
              : item
          )
        );
      }
    } catch (err: any) {
      toastError(err.message || 'Failed to submit vote.');
    } finally {
      setVotingId(null);
    }
  };

  const hasFilters =
    Boolean(appliedSearch) ||
    selectedCategory !== 'ALL' ||
    selectedStatus !== 'OPEN' ||
    sortBy !== 'votes';

  return (
    <div className={isInsideCitizenPortal ? 'space-y-6' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6'}>
      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-cyber-deep via-cyber-dark to-slate-900 text-white p-6 sm:p-8 border border-cyber-cyan/20 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyber-cyan/15 text-cyber-cyan text-xs font-bold border border-cyber-cyan/30">
            <Users className="w-3.5 h-3.5" />
            <span>Community Verification Board</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Verify &amp; Support Village Complaints
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Confirm real problems in your ward by voting <strong>"I Face This Too"</strong>. Higher community confirmations help the Panchayat Officer verify genuine issues and assign priority fairly—without duplicate reports.
          </p>
        </div>

        <Link
          to={isAuthenticated && user?.role === 'CITIZEN' ? '/citizen/complaints/new' : '/login'}
          className="flex-shrink-0"
        >
          <Button size="md" variant="primary" leftIcon={<PlusCircle className="w-4 h-4" />}>
            Report New Issue
          </Button>
        </Link>
      </div>

      {/* Filter Controls */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-card space-y-3">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              placeholder="Search issues by location, landmark, title, or GP-2026 ID..."
              className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
            />
            {searchDraft && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearchDraft('');
                  if (appliedSearch) updateUrlParams({ search: undefined });
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button type="submit" size="sm" variant="secondary">
              Search
            </Button>
            {hasFilters && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={handleResetFilters}
                leftIcon={<X className="w-3.5 h-3.5" />}
              >
                Reset
              </Button>
            )}
          </div>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <select
            aria-label="Filter by Category"
            value={selectedCategory}
            onChange={(e) => updateUrlParams({ category: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
          >
            <option value="ALL">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Status"
            value={selectedStatus}
            onChange={(e) => updateUrlParams({ status: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
          >
            {STATUS_FILTERS.map((st) => (
              <option key={st.value} value={st.value}>
                {st.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort community complaints"
            value={sortBy}
            onChange={(e) => updateUrlParams({ sortBy: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
          >
            <option value="votes">Sort: Most Confirmed (Votes)</option>
            <option value="newest">Sort: Newest Submitted</option>
          </select>
        </div>

        <div className="text-xs font-bold text-slate-500 pt-1">
          {isLoading
            ? 'Loading village complaints...'
            : `${pagination.total} community complaint${pagination.total === 1 ? '' : 's'} shown`}
        </div>
      </div>

      {/* Results Grid */}
      {isLoading ? (
        <CardSkeleton count={6} />
      ) : error ? (
        <div className="rounded-3xl bg-rose-50 border border-rose-200 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-rose-900">Unable to Load Community Board</h3>
              <p className="text-xs text-rose-700 mt-0.5">{error}</p>
            </div>
          </div>
          <Button size="sm" variant="outline" onClick={fetchCommunity} leftIcon={<RotateCcw className="w-3.5 h-3.5" />}>
            Retry
          </Button>
        </div>
      ) : complaints.length === 0 ? (
        <EmptyState
          title="No matching community issues"
          description="Try clearing filters or search keywords to browse all reported village grievances."
          actionText={hasFilters ? 'Reset Filters' : undefined}
          onAction={hasFilters ? handleResetFilters : undefined}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {complaints.map((c) => {
              const voteCount = c.voteCount ?? 0;
              const imgUrl = resolveComplaintImageUrl(c.imageUrl);
              const isClosed = c.status === 'RESOLVED' || c.status === 'REJECTED';

              return (
                <div
                  key={c.id}
                  className="bg-white rounded-3xl border border-slate-200/90 shadow-card hover:shadow-md transition-all flex flex-col justify-between overflow-hidden"
                >
                  <div>
                    {imgUrl && (
                      <div className="h-36 bg-slate-100 border-b border-slate-100 overflow-hidden relative">
                        <img
                          src={imgUrl}
                          alt={c.title}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 text-[10px] font-bold bg-slate-900/75 text-white px-2 py-0.5 rounded-full">
                          <ImageIcon className="w-3 h-3" />
                          Photo Proof
                        </span>
                      </div>
                    )}

                    <div className="p-5 space-y-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[11px] font-extrabold text-cyber-blue bg-cyan-50 px-2 py-0.5 rounded-lg border border-cyan-100">
                          {c.complaintNumber}
                        </span>
                        <StatusBadge status={c.status} size="sm" />
                        <PriorityBadge priority={c.priority} size="sm" />
                      </div>

                      <div>
                        <CategoryBadge category={c.category} size="sm" />
                        <h3 className="text-sm font-extrabold text-slate-900 mt-2 line-clamp-2">
                          {c.title}
                        </h3>
                        <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                          {c.description}
                        </p>
                      </div>

                      <div className="space-y-1 text-[11px] text-slate-500 pt-1">
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                          <span className="truncate">{c.location}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                          <span>
                            Reported {new Date(c.submittedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                          </span>
                        </div>
                      </div>

                      <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                        <CredibilityBadge
                          credibility={c.credibility}
                          voteCount={voteCount}
                          imageUrl={c.imageUrl}
                          latitude={c.latitude}
                          longitude={c.longitude}
                          status={c.status}
                        />
                        <Link
                          to={`${isInsideCitizenPortal ? '/citizen/track' : '/track'}?id=${c.complaintNumber}`}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-cyber-blue hover:underline"
                        >
                          <span>Track Timeline</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                  </div>

                  {/* Vote Footer */}
                  <div className="px-5 py-3.5 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-extrabold text-slate-900 block">
                        {voteCount} {voteCount === 1 ? 'Confirmation' : 'Confirmations'}
                      </span>
                      <span className="text-[10px] text-slate-500">
                        {voteCount >= 5
                          ? 'Community verified issue'
                          : 'Villagers verifying this issue'}
                      </span>
                    </div>

                    {user?.role === 'ADMIN' ? (
                      <Link to={`/admin/complaints/${c.id}`}>
                        <Button size="sm" variant="outline">
                          Manage in Console
                        </Button>
                      </Link>
                    ) : c.isOwnComplaint ? (
                      <span className="text-[11px] font-bold text-slate-500 bg-slate-200/70 px-3 py-1.5 rounded-xl">
                        Your Report
                      </span>
                    ) : isClosed ? (
                      <span className="text-[11px] font-semibold text-slate-400">
                        Voting Closed
                      </span>
                    ) : (
                      <Button
                        size="sm"
                        variant={c.userHasVoted ? 'primary' : 'outline'}
                        isLoading={votingId === c.id}
                        onClick={() => handleVote(c)}
                        leftIcon={<ThumbsUp className="w-3.5 h-3.5" />}
                      >
                        {c.userHasVoted ? 'Confirmed' : 'I Face This Too'}
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <Pagination
            pagination={pagination}
            onPageChange={(newPage) =>
              updateUrlParams({ page: newPage > 1 ? String(newPage) : undefined }, false)
            }
          />
        </>
      )}
    </div>
  );
};
