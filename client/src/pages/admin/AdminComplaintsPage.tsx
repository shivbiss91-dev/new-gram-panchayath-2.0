import React, { useState, useEffect, useCallback } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { adminApi } from '../../services/api';
import { Complaint, ComplaintPriority, Pagination as PaginationType } from '../../types';
import { useToast } from '../../context/ToastContext';
import {
  Search,
  Eye,
  X,
  Download,
  Image as ImageIcon,
  AlertTriangle,
  RotateCcw,
  SlidersHorizontal,
  ThumbsUp,
} from 'lucide-react';
import { Button } from '../../components/common/Button';
import { StatusBadge } from '../../components/common/StatusBadge';
import { PriorityBadge } from '../../components/common/PriorityBadge';
import { CategoryBadge } from '../../components/common/CategoryBadge';
import { CredibilityBadge, VerificationStatusBadge } from '../../components/common/CredibilityBadge';
import { Pagination } from '../../components/common/Pagination';
import { TableSkeleton } from '../../components/common/SkeletonLoader';
import { EmptyState } from '../../components/common/EmptyState';
import { useLanguage } from '../../i18n/LanguageContext';

// Filter values stay in English (they go into URLs and API calls); labels are translation keys.
const VERIFICATION_STATUSES = [
  { labelKey: 'alist.c.allVerification', value: 'ALL' },
  { labelKey: 'det.vs.AWAITING_COMMUNITY_INPUT.label', value: 'AWAITING_COMMUNITY_INPUT' },
  { labelKey: 'det.vs.COMMUNITY_CORROBORATED.label', value: 'COMMUNITY_CORROBORATED' },
  { labelKey: 'det.vs.FIELD_VERIFICATION_REQUIRED.label', value: 'FIELD_VERIFICATION_REQUIRED' },
  { labelKey: 'det.vs.OFFICIALLY_VERIFIED.label', value: 'OFFICIALLY_VERIFIED' },
];

const CATEGORIES = [
  'Road Issues',
  'Street Light Problems',
  'Water Supply Issues',
  'Drainage & Sanitation',
  'Waste Management',
  'Public Facilities',
  'Other',
];

const PRIORITIES: { labelKey: string; value: string }[] = [
  { labelKey: 'alist.allPriorities', value: 'ALL' },
  { labelKey: 'priority.HIGH_full', value: 'HIGH' },
  { labelKey: 'priority.MEDIUM_full', value: 'MEDIUM' },
  { labelKey: 'priority.LOW_full', value: 'LOW' },
];

const STATUSES = [
  { labelKey: 'alist.c.allStatuses', value: 'ALL' },
  { labelKey: 'alist.c.st.PENDING', value: 'PENDING' },
  { labelKey: 'alist.c.st.ACTIVE', value: 'ACTIVE' },
  { labelKey: 'alist.c.st.SUBMITTED', value: 'SUBMITTED' },
  { labelKey: 'status.UNDER_REVIEW', value: 'UNDER_REVIEW' },
  { labelKey: 'status.ASSIGNED', value: 'ASSIGNED' },
  { labelKey: 'alist.c.st.IN_PROGRESS', value: 'IN_PROGRESS' },
  { labelKey: 'status.RESOLVED', value: 'RESOLVED' },
  { labelKey: 'status.REJECTED', value: 'REJECTED' },
];

const DEPARTMENT_VALUES = [
  'Road Maintenance',
  'Water Supply',
  'Sanitation',
  'Street Lighting',
  'Waste Management',
  'Public Facilities',
  'Administration',
];

const DATE_RANGES = [
  { labelKey: 'alist.c.allDates', value: 'ALL' },
  { labelKey: 'alist.c.date.7d', value: '7d' },
  { labelKey: 'alist.c.date.30d', value: '30d' },
  { labelKey: 'alist.c.date.90d', value: '90d' },
  { labelKey: 'alist.c.date.1y', value: '1y' },
];

export const AdminComplaintsPage: React.FC = () => {
  const { t, tValue, lang } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const { success, error: toastError } = useToast();

  // Derive active filter state directly from URL query parameters
  const appliedSearch = searchParams.get('search') || '';
  const selectedStatus = (searchParams.get('status') || 'ALL').toUpperCase();
  const selectedPriority = (searchParams.get('priority') || 'ALL').toUpperCase();
  const selectedVerificationStatus = (searchParams.get('verificationStatus') || 'ALL').toUpperCase();
  const selectedCategory = searchParams.get('category') || 'ALL';
  const selectedDepartment = searchParams.get('department') || 'ALL';
  const dateRange = searchParams.get('dateRange') || 'ALL';
  const sortBy = searchParams.get('sortBy') === 'votes' ? 'votes' : 'newest';
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);

  const [searchDraft, setSearchDraft] = useState(appliedSearch);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const [pagination, setPagination] = useState<PaginationType>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });

  // Sync draft search box when URL changes externally (e.g. Back button / reset)
  useEffect(() => {
    setSearchDraft(appliedSearch);
  }, [appliedSearch]);

  const updateUrlParams = useCallback(
    (updates: Record<string, string | undefined>, resetPage = true) => {
      const next = new URLSearchParams(searchParams);
      Object.entries(updates).forEach(([key, val]) => {
        if (!val || val === 'ALL') {
          next.delete(key);
        } else {
          next.set(key, val);
        }
      });
      if (resetPage) {
        next.delete('page');
      }
      setSearchParams(next);
    },
    [searchParams, setSearchParams]
  );

  const fetchComplaints = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminApi.getComplaints({
        search: appliedSearch || undefined,
        status: selectedStatus,
        priority: selectedPriority,
        verificationStatus: selectedVerificationStatus,
        category: selectedCategory,
        department: selectedDepartment,
        dateRange,
        sortBy,
        page,
        limit: 10,
      });

      if (res.success && res.data) {
        setComplaints(res.data);
        if (res.pagination) {
          setPagination(res.pagination);
        }
      } else {
        setError(res.message || t('alist.c.loadUnable'));
      }
    } catch (err: any) {
      setError(err.message || t('alist.c.loadFailed'));
    } finally {
      setIsLoading(false);
    }
  }, [
    appliedSearch,
    selectedStatus,
    selectedPriority,
    selectedVerificationStatus,
    selectedCategory,
    selectedDepartment,
    dateRange,
    sortBy,
    page,
    t,
  ]);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateUrlParams({ search: searchDraft.trim() || undefined }, true);
  };

  const handleClearFilters = () => {
    setSearchDraft('');
    setSearchParams({});
  };

  const handleExportCsv = async () => {
    setIsExporting(true);
    try {
      await adminApi.exportCsv({
        search: appliedSearch || undefined,
        status: selectedStatus,
        priority: selectedPriority,
        verificationStatus: selectedVerificationStatus,
        category: selectedCategory,
        department: selectedDepartment,
        dateRange,
        sortBy,
      });
      success(t('alist.c.exportSuccess'));
    } catch (err: any) {
      toastError(err.message || t('alist.c.exportFailed'));
    } finally {
      setIsExporting(false);
    }
  };

  const hasActiveFilters =
    Boolean(appliedSearch) ||
    selectedStatus !== 'ALL' ||
    selectedPriority !== 'ALL' ||
    selectedVerificationStatus !== 'ALL' ||
    selectedCategory !== 'ALL' ||
    selectedDepartment !== 'ALL' ||
    dateRange !== 'ALL' ||
    sortBy !== 'newest';

  const statusKey = STATUSES.find((s) => s.value === selectedStatus)?.labelKey;
  const statusLabel = statusKey ? t(statusKey) : selectedStatus.replace('_', ' ');
  const priorityKey = PRIORITIES.find((p) => p.value === selectedPriority)?.labelKey;
  const priorityLabel = priorityKey ? t(priorityKey) : selectedPriority;
  const verificationKey = VERIFICATION_STATUSES.find(
    (v) => v.value === selectedVerificationStatus
  )?.labelKey;
  const verificationLabel = verificationKey ? t(verificationKey) : selectedVerificationStatus;
  const deptLabel =
    selectedDepartment === 'UNASSIGNED'
      ? t('alist.c.unassignedOnly')
      : tValue('dept', selectedDepartment);
  const dateKey = DATE_RANGES.find((d) => d.value === dateRange)?.labelKey;
  const dateLabel = dateKey ? t(dateKey) : dateRange;

  const isHighPendingPreset = selectedPriority === 'HIGH' && selectedStatus === 'PENDING';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {t('alist.c.title')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {t('alist.c.subtitle')}
          </p>
        </div>

        <Button
          size="sm"
          variant="outline"
          isLoading={isExporting}
          onClick={handleExportCsv}
          leftIcon={<Download className="w-4 h-4 text-cyber-blue" />}
        >
          {t('alist.c.exportCsv')}
        </Button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-card space-y-4">
        {/* Quick Priority Filter Pills + High Priority & Pending Preset */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-slate-500 mr-1">
              <SlidersHorizontal className="w-3.5 h-3.5 text-cyber-blue" />
              {t('alist.c.quickPriority')}
            </span>
            {(
              [
                { labelKey: 'alist.c.all', value: 'ALL', cls: 'bg-slate-900 text-white' },
                { labelKey: 'priority.HIGH', value: 'HIGH', cls: 'bg-red-600 text-white' },
                { labelKey: 'priority.MEDIUM', value: 'MEDIUM', cls: 'bg-amber-500 text-white' },
                { labelKey: 'priority.LOW', value: 'LOW', cls: 'bg-emerald-600 text-white' },
              ] as const
            ).map((item) => {
              const active = selectedPriority === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => updateUrlParams({ priority: item.value })}
                  className={`px-3 py-1 rounded-full font-bold transition-all ${
                    active
                      ? item.cls
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {t(item.labelKey)}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() =>
              isHighPendingPreset
                ? updateUrlParams({ priority: 'ALL', status: 'ALL' })
                : updateUrlParams({ priority: 'HIGH', status: 'PENDING' })
            }
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border transition-all ${
              isHighPendingPreset
                ? 'bg-red-600 text-white border-red-600 shadow-sm'
                : 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>{t('alist.c.highPending')}</span>
          </button>
        </div>

        <form onSubmit={handleSearchSubmit} className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchDraft}
                onChange={(e) => setSearchDraft(e.target.value)}
                placeholder={t('alist.c.searchPlaceholder')}
                className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
              />
              {searchDraft && (
                <button
                  type="button"
                  aria-label={t('alist.c.clearSearch')}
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

              {hasActiveFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleClearFilters}
                  leftIcon={<X className="w-3.5 h-3.5" />}
                >
                  {t('alist.c.resetFilters')}
                </Button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
            {/* Priority Select */}
            <select
              aria-label={t('alist.c.ariaPriority')}
              value={selectedPriority}
              onChange={(e) => updateUrlParams({ priority: e.target.value as ComplaintPriority | 'ALL' })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
            >
              {PRIORITIES.map((p) => (
                <option key={p.value} value={p.value}>
                  {t(p.labelKey)}
                </option>
              ))}
            </select>

            {/* Status Select */}
            <select
              aria-label={t('alist.c.ariaStatus')}
              value={selectedStatus}
              onChange={(e) => updateUrlParams({ status: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
            >
              {STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {t(s.labelKey)}
                </option>
              ))}
            </select>

            {/* Category Select */}
            <select
              aria-label={t('alist.c.ariaCategory')}
              value={selectedCategory}
              onChange={(e) => updateUrlParams({ category: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
            >
              <option value="ALL">{t('alist.c.allCategories')}</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {tValue('category', c)}
                </option>
              ))}
            </select>

            {/* Department Select */}
            <select
              aria-label={t('alist.c.ariaDept')}
              value={selectedDepartment}
              onChange={(e) => updateUrlParams({ department: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
            >
              <option value="ALL">{t('alist.c.allDepartments')}</option>
              <option value="UNASSIGNED">{t('alist.c.unassignedOnly')}</option>
              {DEPARTMENT_VALUES.map((d) => (
                <option key={d} value={d}>
                  {tValue('dept', d)}
                </option>
              ))}
            </select>

            {/* Date Range Select */}
            <select
              aria-label={t('alist.c.ariaDate')}
              value={dateRange}
              onChange={(e) => updateUrlParams({ dateRange: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
            >
              {DATE_RANGES.map((d) => (
                <option key={d.value} value={d.value}>
                  {t(d.labelKey)}
                </option>
              ))}
            </select>

            {/* Sort By Select */}
            <select
              aria-label={t('alist.c.ariaSort')}
              value={sortBy}
              onChange={(e) =>
                updateUrlParams({ sortBy: e.target.value === 'votes' ? 'votes' : undefined })
              }
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
            >
              <option value="newest">{t('alist.c.sortNewest')}</option>
              <option value="votes">{t('alist.c.sortVotes')}</option>
            </select>

            {/* GramSure Verification Select */}
            <select
              aria-label={t('alist.c.ariaVerification')}
              value={selectedVerificationStatus}
              onChange={(e) => updateUrlParams({ verificationStatus: e.target.value })}
              className="sm:col-span-2 lg:col-span-2 px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
            >
              {VERIFICATION_STATUSES.map((v) => (
                <option key={v.value} value={v.value}>
                  {t(v.labelKey)}
                </option>
              ))}
            </select>
          </div>
        </form>

        {/* Active Filter Chips & Result Counter */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-bold text-slate-500">
              {isLoading
                ? t('alist.c.loading')
                : t(pagination.total === 1 ? 'alist.c.matchedOne' : 'alist.c.matchedMany', {
                    count: pagination.total,
                  })}
            </span>

            {hasActiveFilters && (
              <>
                <span className="text-slate-300 mx-1">|</span>
                {selectedPriority !== 'ALL' && (
                  <button
                    type="button"
                    onClick={() => updateUrlParams({ priority: undefined })}
                    className="inline-flex items-center gap-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-2.5 py-0.5 rounded-full"
                  >
                    <span>{t('alist.c.chipPriority', { value: priorityLabel })}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {selectedStatus !== 'ALL' && (
                  <button
                    type="button"
                    onClick={() => updateUrlParams({ status: undefined })}
                    className="inline-flex items-center gap-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-2.5 py-0.5 rounded-full"
                  >
                    <span>{t('alist.c.chipStatus', { value: statusLabel })}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {selectedVerificationStatus !== 'ALL' && (
                  <button
                    type="button"
                    onClick={() => updateUrlParams({ verificationStatus: undefined })}
                    className="inline-flex items-center gap-1 bg-cyan-50 hover:bg-cyan-100 text-cyber-blue border border-cyan-200 font-semibold px-2.5 py-0.5 rounded-full"
                  >
                    <span>{t('alist.c.chipGramSure', { value: verificationLabel })}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {selectedCategory !== 'ALL' && (
                  <button
                    type="button"
                    onClick={() => updateUrlParams({ category: undefined })}
                    className="inline-flex items-center gap-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-2.5 py-0.5 rounded-full"
                  >
                    <span>{t('alist.c.chipCategory', { value: tValue('category', selectedCategory) })}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {selectedDepartment !== 'ALL' && (
                  <button
                    type="button"
                    onClick={() => updateUrlParams({ department: undefined })}
                    className="inline-flex items-center gap-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-2.5 py-0.5 rounded-full"
                  >
                    <span>{t('alist.c.chipDept', { value: deptLabel })}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {dateRange !== 'ALL' && (
                  <button
                    type="button"
                    onClick={() => updateUrlParams({ dateRange: undefined })}
                    className="inline-flex items-center gap-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-2.5 py-0.5 rounded-full"
                  >
                    <span>{t('alist.c.chipDate', { value: dateLabel })}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {sortBy === 'votes' && (
                  <button
                    type="button"
                    onClick={() => updateUrlParams({ sortBy: undefined })}
                    className="inline-flex items-center gap-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-semibold px-2.5 py-0.5 rounded-full"
                  >
                    <span>{t('alist.c.chipSortVotes')}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {appliedSearch && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchDraft('');
                      updateUrlParams({ search: undefined });
                    }}
                    className="inline-flex items-center gap-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-2.5 py-0.5 rounded-full"
                  >
                    <span>{t('alist.c.chipSearch', { value: appliedSearch })}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Complaints Table Container */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-card space-y-4">
        {isLoading ? (
          <TableSkeleton rows={6} />
        ) : error ? (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-bold text-rose-900">{t('alist.c.errorTitle')}</h3>
                <p className="text-xs text-rose-700 mt-0.5">{error}</p>
              </div>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={fetchComplaints}
              leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
            >
              {t('alist.retry')}
            </Button>
          </div>
        ) : complaints.length === 0 ? (
          <EmptyState
            title={t('alist.c.emptyTitle')}
            description={t('alist.c.emptyDesc')}
            actionText={hasActiveFilters ? t('alist.c.resetFilters') : undefined}
            onAction={hasActiveFilters ? handleClearFilters : undefined}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-3">{t('alist.c.th.id')}</th>
                    <th className="py-3 px-3">{t('alist.c.th.priority')}</th>
                    <th className="py-3 px-3">{t('alist.c.th.votes')}</th>
                    <th className="py-3 px-3">{t('alist.c.th.category')}</th>
                    <th className="py-3 px-3">{t('alist.c.th.title')}</th>
                    <th className="py-3 px-3">{t('alist.c.th.location')}</th>
                    <th className="py-3 px-3">{t('alist.c.th.citizen')}</th>
                    <th className="py-3 px-3">{t('alist.c.th.dept')}</th>
                    <th className="py-3 px-3">{t('alist.c.th.date')}</th>
                    <th className="py-3 px-3">{t('alist.c.th.status')}</th>
                    <th className="py-3 px-3 text-right">{t('alist.c.th.action')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {complaints.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-3 font-mono font-bold text-cyber-blue whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <Link
                            to={`/admin/complaints/${c.id}`}
                            state={{ from: `${location.pathname}${location.search}` }}
                            className="hover:underline"
                          >
                            {c.complaintNumber}
                          </Link>
                          {c.imageUrl && (
                            <span
                              title={t('alist.c.photoAttached')}
                              className="text-cyber-blue bg-cyan-50 p-0.5 rounded border border-cyan-100"
                            >
                              <ImageIcon className="w-3 h-3" />
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <PriorityBadge priority={c.priority} size="sm" />
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="flex flex-col items-start gap-1">
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-800">
                            <ThumbsUp className="w-3 h-3 text-cyber-blue" />
                            <span>
                              {t((c.voteCount ?? 0) === 1 ? 'alist.c.responseOne' : 'alist.c.responseMany', {
                                count: c.voteCount ?? 0,
                              })}
                            </span>
                            {(c.gramSureSummary?.supportingEvidenceCount ?? 0) > 0 && (
                              <span className="text-[10px] text-amber-700 font-semibold">
                                &bull;{' '}
                                {t('alist.c.evidence', {
                                  count: c.gramSureSummary?.supportingEvidenceCount ?? 0,
                                })}
                              </span>
                            )}
                          </span>
                          {c.verificationStatus ? (
                            <VerificationStatusBadge verificationStatus={c.verificationStatus} />
                          ) : (
                            <CredibilityBadge
                              credibility={c.credibility}
                              voteCount={c.voteCount}
                              imageUrl={c.imageUrl}
                              latitude={c.latitude}
                              longitude={c.longitude}
                              status={c.status}
                            />
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <CategoryBadge category={c.category} size="sm" />
                      </td>
                      <td className="py-3.5 px-3 max-w-[190px] truncate text-slate-800" title={c.title}>
                        {c.title}
                      </td>
                      <td className="py-3.5 px-3 text-slate-500 max-w-[150px] truncate" title={c.location}>
                        {c.location}
                      </td>
                      <td className="py-3.5 px-3 text-slate-700 whitespace-nowrap">
                        <span className="font-bold block">{c.user?.name}</span>
                        <span className="text-[10px] text-slate-400">{c.user?.mobile}</span>
                      </td>
                      <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap">
                        {c.assignedDepartment ? (
                          tValue('dept', c.assignedDepartment)
                        ) : (
                          <span className="text-amber-500 font-medium italic">{t('alist.unassigned')}</span>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-slate-500 whitespace-nowrap">
                        {new Date(c.submittedAt).toLocaleDateString(`${lang}-IN`, {
                          month: 'short',
                          day: 'numeric',
                        })}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <StatusBadge status={c.status} size="sm" />
                      </td>
                      <td className="py-3.5 px-3 text-right whitespace-nowrap">
                        <Link
                          to={`/admin/complaints/${c.id}`}
                          state={{ from: `${location.pathname}${location.search}` }}
                        >
                          <Button variant="outline" size="sm" className="text-[11px] py-1 px-2.5">
                            <Eye className="w-3.5 h-3.5 mr-1" />
                            {t('alist.c.manage')}
                          </Button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            <Pagination
              pagination={pagination}
              onPageChange={(newPage) =>
                updateUrlParams({ page: newPage > 1 ? String(newPage) : undefined }, false)
              }
            />
          </>
        )}
      </div>
    </div>
  );
};
