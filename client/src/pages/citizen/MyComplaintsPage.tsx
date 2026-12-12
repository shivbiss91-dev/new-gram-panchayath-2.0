import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { complaintApi } from '../../services/api';
import { Complaint, Pagination as PaginationType } from '../../types';
import {
  Search,
  Eye,
  PlusCircle,
  X,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react';
import { Button } from '../../components/common/Button';
import { StatusBadge } from '../../components/common/StatusBadge';
import { PriorityBadge } from '../../components/common/PriorityBadge';
import { CategoryBadge } from '../../components/common/CategoryBadge';
import { Pagination } from '../../components/common/Pagination';
import { TableSkeleton } from '../../components/common/SkeletonLoader';
import { EmptyState } from '../../components/common/EmptyState';
import { useLanguage } from '../../i18n/LanguageContext';

// Labels are translation keys; values stay as the English API values.
const STATUS_FILTERS = [
  { labelKey: 'sub.my.filterAll', value: 'ALL' },
  { labelKey: 'sub.my.filterPending', value: 'SUBMITTED' },
  { labelKey: 'status.UNDER_REVIEW', value: 'UNDER_REVIEW' },
  { labelKey: 'status.ASSIGNED', value: 'ASSIGNED' },
  { labelKey: 'status.IN_PROGRESS', value: 'IN_PROGRESS' },
  { labelKey: 'status.RESOLVED', value: 'RESOLVED' },
  { labelKey: 'status.REJECTED', value: 'REJECTED' },
];

// Sentinel stored in error state when there is no server message, translated at render.
const LOAD_ERROR_KEY = 'sub.my.loadError';

const CATEGORY_FILTERS = [
  'ALL',
  'Road Issues',
  'Street Light Problems',
  'Water Supply Issues',
  'Drainage & Sanitation',
  'Waste Management',
  'Public Facilities',
  'Other',
];

export const MyComplaintsPage: React.FC = () => {
  const { t, tValue, lang } = useLanguage();
  const navigate = useNavigate();

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [selectedPriority, setSelectedPriority] = useState('ALL');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [pagination, setPagination] = useState<PaginationType>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });

  const fetchComplaints = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await complaintApi.getComplaints({
        search: appliedSearch || undefined,
        status: selectedStatus,
        priority: selectedPriority,
        category: selectedCategory,
        page,
        limit: 10,
      });

      if (res.success && res.data) {
        setComplaints(res.data);
        if (res.pagination) {
          setPagination(res.pagination);
        }
      } else {
        setError(res.message || LOAD_ERROR_KEY);
      }
    } catch (err: any) {
      setError(err.message || LOAD_ERROR_KEY);
    } finally {
      setIsLoading(false);
    }
  }, [appliedSearch, selectedStatus, selectedPriority, selectedCategory, page]);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setAppliedSearch(search.trim());
  };

  const handleClearFilters = () => {
    setSearch('');
    setAppliedSearch('');
    setSelectedStatus('ALL');
    setSelectedPriority('ALL');
    setSelectedCategory('ALL');
    setPage(1);
  };

  const hasActiveFilters =
    Boolean(appliedSearch) ||
    selectedStatus !== 'ALL' ||
    selectedPriority !== 'ALL' ||
    selectedCategory !== 'ALL';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {t('sub.my.title')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {t('sub.my.subtitle')}
          </p>
        </div>

        <Link to="/citizen/complaints/new">
          <Button
            size="md"
            leftIcon={<PlusCircle className="w-4 h-4" />}
            className="shadow-cyber-sm"
          >
            {t('sub.my.submitNew')}
          </Button>
        </Link>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-card space-y-4">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('sub.my.searchPlaceholder')}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              aria-label={t('sub.my.filterPriority')}
              value={selectedPriority}
              onChange={(e) => {
                setSelectedPriority(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
            >
              <option value="ALL">{t('sub.my.allPriorities')}</option>
              <option value="HIGH">{t('priority.HIGH_full')}</option>
              <option value="MEDIUM">{t('priority.MEDIUM_full')}</option>
              <option value="LOW">{t('priority.LOW_full')}</option>
            </select>

            <select
              aria-label={t('sub.my.filterCategory')}
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
            >
              <option value="ALL">{t('sub.my.allCategories')}</option>
              {CATEGORY_FILTERS.filter((c) => c !== 'ALL').map((c) => (
                <option key={c} value={c}>
                  {tValue('category', c)}
                </option>
              ))}
            </select>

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
                {t('sub.my.clear')}
              </Button>
            )}
          </div>
        </form>

        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs border-t border-slate-100 pt-3">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-2 flex-shrink-0">
            {t('sub.my.statusLabel')}
          </span>
          {STATUS_FILTERS.map((tab) => {
            const isActive = selectedStatus === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => {
                  setSelectedStatus(tab.value);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-xl font-semibold transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-cyber-cyan text-cyber-deep shadow-sm font-bold'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                }`}
              >
                {t(tab.labelKey)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Complaints List / Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-card space-y-4">
        {isLoading ? (
          <TableSkeleton rows={5} />
        ) : error ? (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-bold text-rose-900">{t('sub.my.loadErrorTitle')}</h3>
                <p className="text-xs text-rose-700 mt-0.5">
                  {error === LOAD_ERROR_KEY ? t(LOAD_ERROR_KEY) : error}
                </p>
              </div>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={fetchComplaints}
              leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
            >
              {t('sub.my.retry')}
            </Button>
          </div>
        ) : complaints.length === 0 ? (
          <EmptyState
            title={t(hasActiveFilters ? 'sub.my.noMatchTitle' : 'sub.my.noneTitle')}
            description={t(hasActiveFilters ? 'sub.my.noMatchDesc' : 'sub.my.noneDesc')}
            actionText={t(hasActiveFilters ? 'sub.my.resetFilters' : 'sub.my.submitOne')}
            onAction={hasActiveFilters ? handleClearFilters : () => navigate('/citizen/complaints/new')}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-3">{t('sub.field.complaintId')}</th>
                    <th className="py-3 px-3">{t('sub.field.priority')}</th>
                    <th className="py-3 px-3">{t('sub.field.category')}</th>
                    <th className="py-3 px-3">{t('sub.field.issueTitle')}</th>
                    <th className="py-3 px-3">{t('sub.field.location')}</th>
                    <th className="py-3 px-3">{t('sub.field.date')}</th>
                    <th className="py-3 px-3">{t('sub.field.status')}</th>
                    <th className="py-3 px-3 text-right">{t('sub.field.action')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {complaints.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-3 font-mono font-bold text-cyber-blue">
                        {c.complaintNumber}
                      </td>
                      <td className="py-3.5 px-3">
                        <PriorityBadge priority={c.priority} size="sm" />
                      </td>
                      <td className="py-3.5 px-3">
                        <CategoryBadge category={c.category} size="sm" />
                      </td>
                      <td className="py-3.5 px-3 max-w-[220px] truncate text-slate-800">
                        {c.title}
                      </td>
                      <td className="py-3.5 px-3 text-slate-500 max-w-[150px] truncate">
                        {c.location}
                      </td>
                      <td className="py-3.5 px-3 text-slate-500 whitespace-nowrap">
                        {new Date(c.submittedAt).toLocaleDateString(`${lang}-IN`, {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="py-3.5 px-3">
                        <StatusBadge status={c.status} size="sm" />
                      </td>
                      <td className="py-3.5 px-3 text-right">
                        <Link to={`/citizen/complaints/${c.id}`}>
                          <Button variant="outline" size="sm" className="text-[11px] py-1 px-2.5">
                            <Eye className="w-3.5 h-3.5 mr-1" />
                            {t('sub.field.view')}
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
              onPageChange={(newPage) => setPage(newPage)}
            />
          </>
        )}
      </div>
    </div>
  );
};
