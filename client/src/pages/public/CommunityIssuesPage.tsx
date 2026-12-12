import React, { useState, useEffect, useCallback } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { publicApi, complaintApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Complaint, CorroborationResponseType, Pagination as PaginationType } from '../../types';
import { resolveComplaintImageUrl } from '../../utils/media';
import { CORROBORATION_OPTIONS, VERIFICATION_STATUS_META } from '../../utils/credibility';
import { useLanguage } from '../../i18n/LanguageContext';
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
  Eye,
  Home,
  FileCheck2,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '../../components/common/Button';
import { StatusBadge } from '../../components/common/StatusBadge';
import { PriorityBadge } from '../../components/common/PriorityBadge';
import { CategoryBadge } from '../../components/common/CategoryBadge';
import { CredibilityBadge, VerificationStatusBadge } from '../../components/common/CredibilityBadge';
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

// Labels are translation keys, resolved with t() at render.
const STATUS_FILTERS = [
  { labelKey: 'det.ci.status.OPEN', value: 'OPEN' },
  { labelKey: 'det.ci.status.PENDING', value: 'PENDING' },
  { labelKey: 'det.ci.status.ACTIVE', value: 'ACTIVE' },
  { labelKey: 'status.RESOLVED', value: 'RESOLVED' },
  { labelKey: 'det.ci.status.ALL', value: 'ALL' },
];

export const CommunityIssuesPage: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const { success, error: toastError } = useToast();
  const { t, tValue } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  const isInsideCitizenPortal = location.pathname.startsWith('/citizen');

  const appliedSearch = searchParams.get('search') || '';
  const selectedCategory = searchParams.get('category') || 'ALL';
  const selectedStatus = (searchParams.get('status') || 'OPEN').toUpperCase();
  const selectedVerificationStatus = (searchParams.get('verificationStatus') || 'ALL').toUpperCase();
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
  const [pickerOpenId, setPickerOpenId] = useState<string | null>(null);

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
        verificationStatus: selectedVerificationStatus,
        sortBy,
        page,
        limit: 12,
      });
      if (res.success && res.data) {
        setComplaints(res.data);
        if (res.pagination) setPagination(res.pagination);
      } else {
        setError(res.message || t('det.ci.loadFailed'));
      }
    } catch (err: any) {
      setError(err.message || t('det.ci.loadFailed'));
    } finally {
      setIsLoading(false);
    }
  }, [appliedSearch, selectedCategory, selectedStatus, selectedVerificationStatus, sortBy, page]);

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

  const handleCorroborate = async (c: Complaint, responseType: CorroborationResponseType) => {
    if (!isAuthenticated || !user) {
      navigate('/login', { state: { from: location } });
      return;
    }
    if (user.role !== 'CITIZEN') {
      toastError(t('det.ci.citizensOnly'));
      return;
    }

    setVotingId(c.id);
    try {
      const res = await complaintApi.corroborate(c.id, responseType);
      if (res.success && res.data) {
        success(res.message || t('det.cd.corrUpdated'));
        setPickerOpenId(null);
        setComplaints((prev) =>
          prev.map((item) =>
            item.id === c.id
              ? {
                  ...item,
                  voteCount: res.data!.voteCount,
                  userHasVoted: res.data!.voted,
                  userResponseType: res.data!.userResponseType,
                  verificationStatus: res.data!.verificationStatus,
                  gramSureSummary: res.data!.gramSureSummary,
                  credibility: res.data!.credibility,
                }
              : item
          )
        );
      }
    } catch (err: any) {
      toastError(err.message || t('det.cd.corrFailed'));
    } finally {
      setVotingId(null);
    }
  };

  const handleWithdraw = async (c: Complaint) => {
    setVotingId(c.id);
    try {
      const res = await complaintApi.withdrawCorroboration(c.id);
      if (res.success && res.data) {
        success(res.message || t('det.cd.withdrawn'));
        setPickerOpenId(null);
        setComplaints((prev) =>
          prev.map((item) =>
            item.id === c.id
              ? {
                  ...item,
                  voteCount: res.data!.voteCount,
                  userHasVoted: false,
                  userResponseType: null,
                  verificationStatus: res.data!.verificationStatus,
                  gramSureSummary: res.data!.gramSureSummary,
                  credibility: res.data!.credibility,
                }
              : item
          )
        );
      }
    } catch (err: any) {
      toastError(err.message || t('det.cd.withdrawFailed'));
    } finally {
      setVotingId(null);
    }
  };

  const hasFilters =
    Boolean(appliedSearch) ||
    selectedCategory !== 'ALL' ||
    selectedStatus !== 'OPEN' ||
    selectedVerificationStatus !== 'ALL' ||
    sortBy !== 'votes';

  return (
    <div className={isInsideCitizenPortal ? 'space-y-6' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6'}>
      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-cyber-deep via-cyber-dark to-slate-900 text-white p-6 sm:p-8 border border-cyber-cyan/20 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyber-cyan/15 text-cyber-cyan text-xs font-bold border border-cyber-cyan/30">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{t('det.ci.badge')}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            {t('det.ci.title')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {t('det.ci.intro.before')} <strong>{t('det.corr.I_FACE_THIS_TOO.label')}</strong>,{' '}
            <strong>{t('det.corr.I_HAVE_SEEN_THIS_ISSUE.label')}</strong>, {t('det.ci.intro.or')}{' '}
            <strong>{t('det.corr.I_LIVE_NEARBY.label')}</strong>
            {t('det.ci.intro.after')}
          </p>
        </div>

        <Link
          to={isAuthenticated && user?.role === 'CITIZEN' ? '/citizen/complaints/new' : '/login'}
          className="flex-shrink-0"
        >
          <Button size="md" variant="primary" leftIcon={<PlusCircle className="w-4 h-4" />}>
            {t('det.ci.reportNew')}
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
              placeholder={t('det.ci.searchPh')}
              className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
            />
            {searchDraft && (
              <button
                type="button"
                aria-label={t('det.ci.clearSearch')}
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
              {t('action.search')}
            </Button>
            {hasFilters && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={handleResetFilters}
                leftIcon={<X className="w-3.5 h-3.5" />}
              >
                {t('det.ci.reset')}
              </Button>
            )}
          </div>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <select
            aria-label={t('det.ci.filterCategory')}
            value={selectedCategory}
            onChange={(e) => updateUrlParams({ category: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
          >
            <option value="ALL">{t('det.ci.allCategories')}</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {tValue('category', cat)}
              </option>
            ))}
          </select>

          <select
            aria-label={t('det.ci.filterStatus')}
            value={selectedStatus}
            onChange={(e) => updateUrlParams({ status: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
          >
            {STATUS_FILTERS.map((st) => (
              <option key={st.value} value={st.value}>
                {t(st.labelKey)}
              </option>
            ))}
          </select>

          <select
            aria-label={t('det.ci.filterVerification')}
            value={selectedVerificationStatus}
            onChange={(e) => updateUrlParams({ verificationStatus: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
          >
            <option value="ALL">{t('det.ci.allStages')}</option>
            <option value="AWAITING_COMMUNITY_INPUT">{t('det.vs.AWAITING_COMMUNITY_INPUT.label')}</option>
            <option value="COMMUNITY_CORROBORATED">{t('det.vs.COMMUNITY_CORROBORATED.label')}</option>
            <option value="FIELD_VERIFICATION_REQUIRED">{t('det.vs.FIELD_VERIFICATION_REQUIRED.label')}</option>
            <option value="OFFICIALLY_VERIFIED">{t('det.vs.OFFICIALLY_VERIFIED.label')}</option>
          </select>

          <select
            aria-label={t('det.ci.sortAria')}
            value={sortBy}
            onChange={(e) => updateUrlParams({ sortBy: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
          >
            <option value="votes">{t('det.ci.sortVotes')}</option>
            <option value="newest">{t('det.ci.sortNewest')}</option>
          </select>
        </div>

        {/* GramSure Verification Labels Legend */}
        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
          <span className="font-bold text-slate-700">{t('det.ci.stages')}</span>
          {Object.entries(VERIFICATION_STATUS_META).map(([key, meta]) => (
            <span
              key={key}
              title={t(`det.vs.${key}.desc`)}
              className={`px-2 py-0.5 rounded-full border font-semibold ${meta.bg} ${meta.text} ${meta.border}`}
            >
              {t(`det.vs.${key}.label`)}
            </span>
          ))}
        </div>

        <div className="text-xs font-bold text-slate-500 pt-1">
          {isLoading
            ? t('det.ci.loading')
            : t(pagination.total === 1 ? 'det.ci.count.one' : 'det.ci.count.many', {
                count: pagination.total,
              })}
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
              <h3 className="text-sm font-bold text-rose-900">{t('det.ci.errTitle')}</h3>
              <p className="text-xs text-rose-700 mt-0.5">{error}</p>
            </div>
          </div>
          <Button size="sm" variant="outline" onClick={fetchCommunity} leftIcon={<RotateCcw className="w-3.5 h-3.5" />}>
            {t('det.retry')}
          </Button>
        </div>
      ) : complaints.length === 0 ? (
        <EmptyState
          title={t('det.ci.emptyTitle')}
          description={t('det.ci.emptyDesc')}
          actionText={hasFilters ? t('det.ci.resetFilters') : undefined}
          onAction={hasFilters ? handleResetFilters : undefined}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {complaints.map((c) => {
              const voteCount = c.voteCount ?? 0;
              const imgUrl = resolveComplaintImageUrl(c.imageUrl);
              const isClosed = c.status === 'RESOLVED' || c.status === 'REJECTED';
              const detailPath = `${isInsideCitizenPortal ? '/citizen/community' : '/community'}/${c.id}`;
              const summary = c.gramSureSummary;
              const pickerOpen = pickerOpenId === c.id;

              return (
                <div
                  key={c.id}
                  className="bg-white rounded-3xl border border-slate-200/90 shadow-card hover:shadow-md transition-all flex flex-col justify-between overflow-hidden"
                >
                  <div>
                    {imgUrl && (
                      <Link to={detailPath} className="block h-36 bg-slate-100 border-b border-slate-100 overflow-hidden relative">
                        <img
                          src={imgUrl}
                          alt={c.title}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 text-[10px] font-bold bg-slate-900/75 text-white px-2 py-0.5 rounded-full">
                          <ImageIcon className="w-3 h-3" />
                          {t('det.ci.photoProof')}
                        </span>
                      </Link>
                    )}

                    <div className="p-5 space-y-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Link
                          to={detailPath}
                          className="font-mono text-[11px] font-extrabold text-cyber-blue bg-cyan-50 px-2 py-0.5 rounded-lg border border-cyan-100 hover:bg-cyan-100"
                        >
                          {c.complaintNumber}
                        </Link>
                        <StatusBadge status={c.status} size="sm" />
                        <PriorityBadge priority={c.priority} size="sm" />
                      </div>

                      <div>
                        <CategoryBadge category={c.category} size="sm" />
                        <Link to={detailPath} className="block group">
                          <h3 className="text-sm font-extrabold text-slate-900 group-hover:text-cyber-blue mt-2 line-clamp-2 transition-colors">
                            {c.title}
                          </h3>
                        </Link>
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
                            {t('det.ci.reported', {
                              date: new Date(c.submittedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }),
                            })}
                          </span>
                        </div>
                      </div>

                      {/* Structured GramSure Mini Breakdown */}
                      <div className="grid grid-cols-4 gap-1.5 pt-1 text-center">
                        <div className="px-1.5 py-1 rounded-lg bg-cyan-50/70 border border-cyan-100" title={t('det.corr.I_FACE_THIS_TOO.label')}>
                          <Users className="w-3 h-3 text-cyber-blue mx-auto" />
                          <span className="text-[11px] font-extrabold text-slate-800 block">
                            {summary?.counts.I_FACE_THIS_TOO ?? voteCount}
                          </span>
                        </div>
                        <div className="px-1.5 py-1 rounded-lg bg-indigo-50/70 border border-indigo-100" title={t('det.corr.I_HAVE_SEEN_THIS_ISSUE.label')}>
                          <Eye className="w-3 h-3 text-indigo-600 mx-auto" />
                          <span className="text-[11px] font-extrabold text-slate-800 block">
                            {summary?.counts.I_HAVE_SEEN_THIS_ISSUE ?? 0}
                          </span>
                        </div>
                        <div className="px-1.5 py-1 rounded-lg bg-emerald-50/70 border border-emerald-100" title={t('det.corr.I_LIVE_NEARBY.label')}>
                          <Home className="w-3 h-3 text-emerald-600 mx-auto" />
                          <span className="text-[11px] font-extrabold text-slate-800 block">
                            {summary?.counts.I_LIVE_NEARBY ?? 0}
                          </span>
                        </div>
                        <div className="px-1.5 py-1 rounded-lg bg-amber-50/70 border border-amber-100" title={t('det.gs.evidence')}>
                          <FileCheck2 className="w-3 h-3 text-amber-700 mx-auto" />
                          <span className="text-[11px] font-extrabold text-slate-800 block">
                            {summary?.supportingEvidenceCount ?? 0}
                          </span>
                        </div>
                      </div>

                      <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                        {c.verificationStatus ? (
                          <VerificationStatusBadge verificationStatus={c.verificationStatus} size="sm" />
                        ) : (
                          <CredibilityBadge
                            credibility={c.credibility}
                            voteCount={voteCount}
                            imageUrl={c.imageUrl}
                            latitude={c.latitude}
                            longitude={c.longitude}
                            status={c.status}
                          />
                        )}
                        <div className="flex items-center gap-2.5">
                          <Link
                            to={detailPath}
                            className="inline-flex items-center gap-1 text-[11px] font-extrabold text-cyber-blue hover:underline"
                          >
                            <span>{t('det.ci.details')}</span>
                            <ArrowRight className="w-3 h-3" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Corroboration Footer */}
                  <div className="px-5 py-3.5 bg-slate-50/80 border-t border-slate-100 space-y-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <span className="text-xs font-extrabold text-slate-900 block">
                          {t(voteCount === 1 ? 'det.ci.corrCount.one' : 'det.ci.corrCount.many', { count: voteCount })}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          {c.userResponseType
                            ? t('det.ci.youSelected', {
                                label: CORROBORATION_OPTIONS.some((o) => o.value === c.userResponseType)
                                  ? t(`det.corr.${c.userResponseType}.label`)
                                  : t('det.ci.confirmed'),
                              })
                            : t('det.ci.selectPrompt')}
                        </span>
                      </div>

                      {user?.role === 'ADMIN' ? (
                        <Link to={`/admin/complaints/${c.id}`}>
                          <Button size="sm" variant="outline">
                            {t('det.ci.adminReview')}
                          </Button>
                        </Link>
                      ) : c.isOwnComplaint ? (
                        <span className="text-[11px] font-bold text-slate-500 bg-slate-200/70 px-3 py-1.5 rounded-xl">
                          {t('det.ci.yourReport')}
                        </span>
                      ) : isClosed ? (
                        <Link
                          to={`${isInsideCitizenPortal ? '/citizen/track' : '/track'}?id=${c.complaintNumber}`}
                          className="text-[11px] font-bold text-slate-500 hover:text-cyber-blue"
                        >
                          {t('det.ci.closedTrack')}
                        </Link>
                      ) : (
                        <Button
                          size="sm"
                          variant={c.userResponseType ? 'primary' : 'outline'}
                          isLoading={votingId === c.id}
                          onClick={() => {
                            if (!isAuthenticated || !user) {
                              navigate('/login', { state: { from: location } });
                              return;
                            }
                            if (user.role !== 'CITIZEN') {
                              toastError(t('det.ci.citizensOnly'));
                              return;
                            }
                            setPickerOpenId(pickerOpen ? null : c.id);
                          }}
                          leftIcon={<ThumbsUp className="w-3.5 h-3.5" />}
                        >
                          {c.userResponseType ? t('det.ci.changeResponse') : t('det.ci.corroborate')}
                        </Button>
                      )}
                    </div>

                    {pickerOpen && (
                      <div className="pt-2 border-t border-slate-200/80 space-y-1.5">
                        <div className="grid grid-cols-1 gap-1.5">
                          {CORROBORATION_OPTIONS.map((opt) => {
                            const isCurrent = c.userResponseType === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                disabled={votingId === c.id}
                                onClick={() => handleCorroborate(c, opt.value)}
                                className={`text-left px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-colors ${
                                  isCurrent
                                    ? 'bg-cyber-blue text-white border-cyber-blue'
                                    : 'bg-white text-slate-700 border-slate-200 hover:border-cyber-cyan'
                                }`}
                              >
                                {t(`det.corr.${opt.value}.label`)}
                              </button>
                            );
                          })}
                        </div>
                        {c.userResponseType && (
                          <button
                            type="button"
                            disabled={votingId === c.id}
                            onClick={() => handleWithdraw(c)}
                            className="w-full text-center text-[11px] font-semibold text-rose-600 hover:underline py-1"
                          >
                            {t('det.cc.withdraw')}
                          </button>
                        )}
                      </div>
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
