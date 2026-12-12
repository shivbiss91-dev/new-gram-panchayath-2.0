import React, { useState, useEffect, useCallback } from 'react';
import { adminApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import {
  FileSpreadsheet,
  Download,
  Calendar,
  Filter,
  Clock,
  Percent,
  Timer,
  AlertTriangle,
  RotateCcw,
  Flag,
} from 'lucide-react';
import { Button } from '../../components/common/Button';
import { StatCard } from '../../components/common/StatCard';
import { CardSkeleton } from '../../components/common/SkeletonLoader';
import { useLanguage } from '../../i18n/LanguageContext';

const CATEGORIES = [
  'Road Issues',
  'Street Light Problems',
  'Water Supply Issues',
  'Drainage & Sanitation',
  'Waste Management',
  'Public Facilities',
  'Other',
];

/** Report timeframe filter values (sent to the API) and their label keys. */
const DATE_RANGES = [
  { value: '7d', labelKey: 'astat.range.7d' },
  { value: '30d', labelKey: 'astat.range.30d' },
  { value: '90d', labelKey: 'astat.range.3m' },
  { value: '1y', labelKey: 'astat.range.1y' },
];

const PRIORITIES = ['HIGH', 'MEDIUM', 'LOW'];

export const AdminReportsPage: React.FC = () => {
  const { t, tValue } = useLanguage();
  const { success, error: toastError } = useToast();

  const [category, setCategory] = useState('ALL');
  const [priority, setPriority] = useState('ALL');
  const [dateRange, setDateRange] = useState('ALL');

  const [metrics, setMetrics] = useState<{
    total: number;
    resolved: number;
    assigned?: number;
    inProgress: number;
    pending: number;
    priorityCounts?: { HIGH: number; MEDIUM: number; LOW: number };
    resolutionRate: number;
    avgResolutionDays: number;
  } | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const fetchReports = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminApi.getReports({ category, priority, dateRange });
      if (res.success && res.data) {
        setMetrics(res.data);
      } else {
        setError(res.message || t('astat.rep.errGenerate'));
      }
    } catch (err: any) {
      setError(err.message || t('astat.rep.errGovernance'));
    } finally {
      setIsLoading(false);
    }
  }, [category, priority, dateRange, t]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const handleExportCsv = async () => {
    setIsExporting(true);
    try {
      await adminApi.exportCsv({ category, priority, dateRange });
      success(t('astat.rep.exportSuccess'));
    } catch (err: any) {
      toastError(err.message || t('astat.rep.exportFail'));
    } finally {
      setIsExporting(false);
    }
  };

  const activeWorkCount = metrics ? metrics.inProgress + (metrics.assigned ?? 0) : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {t('astat.rep.title')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {t('astat.rep.subtitle')}
          </p>
        </div>

        {/* Authenticated CSV Export Button */}
        <Button
          size="md"
          variant="primary"
          isLoading={isExporting}
          onClick={handleExportCsv}
          leftIcon={<Download className="w-4 h-4" />}
          className="shadow-cyber-sm"
        >
          {t('astat.rep.exportBtn')}
        </Button>
      </div>

      {/* Filter Options */}
      <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-card grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="flex items-center gap-3">
          <Filter className="w-4 h-4 text-cyber-blue flex-shrink-0" />
          <div className="flex-1">
            <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
              {t('astat.rep.category')}
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
            >
              <option value="ALL">{t('astat.rep.allCivicCategories')}</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {tValue('category', c)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Flag className="w-4 h-4 text-cyber-blue flex-shrink-0" />
          <div className="flex-1">
            <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
              {t('astat.rep.priority')}
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
            >
              <option value="ALL">{t('astat.rep.allPriorities')}</option>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {t(`priority.${p}_full`)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Calendar className="w-4 h-4 text-cyber-blue flex-shrink-0" />
          <div className="flex-1">
            <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
              {t('astat.rep.timeframe')}
            </label>
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
            >
              <option value="ALL">{t('astat.rep.allTime')}</option>
              {DATE_RANGES.map((r) => (
                <option key={r.value} value={r.value}>
                  {t(r.labelKey)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      {isLoading ? (
        <CardSkeleton count={4} />
      ) : error || !metrics ? (
        <div className="rounded-3xl bg-rose-50 border border-rose-200 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-rose-900">{t('astat.rep.errTitle')}</h3>
              <p className="text-xs text-rose-700 mt-0.5">{error || t('astat.rep.errCompute')}</p>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={fetchReports}
            leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
          >
            {t('astat.retry')}
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title={t('astat.rep.kpiTotal')}
            value={metrics.total}
            subtitle={
              metrics.priorityCounts
                ? t('astat.rep.kpiTotalSplit', {
                    high: metrics.priorityCounts.HIGH,
                    medium: metrics.priorityCounts.MEDIUM,
                    low: metrics.priorityCounts.LOW,
                  })
                : t('astat.rep.kpiTotalScope')
            }
            icon={<FileSpreadsheet className="w-5 h-5 text-cyber-blue" />}
            gradient="cyan"
          />
          <StatCard
            title={t('astat.rep.kpiRate')}
            value={`${metrics.resolutionRate}%`}
            subtitle={t('astat.rep.kpiRateSub', { resolved: metrics.resolved, total: metrics.total })}
            icon={<Percent className="w-5 h-5 text-emerald-500" />}
            gradient="emerald"
          />
          <StatCard
            title={t('astat.rep.kpiAvg')}
            value={t('astat.rep.days', { days: metrics.avgResolutionDays })}
            subtitle={t('astat.rep.kpiAvgSub')}
            icon={<Timer className="w-5 h-5 text-purple-600" />}
            gradient="purple"
          />
          <StatCard
            title={t('astat.rep.kpiPending')}
            value={metrics.pending + activeWorkCount}
            subtitle={t('astat.rep.kpiPendingSub', { pending: metrics.pending, active: activeWorkCount })}
            icon={<Clock className="w-5 h-5 text-amber-500" />}
            gradient="amber"
          />
        </div>
      )}

      {/* Report Summary Narrative */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-card space-y-4">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <FileSpreadsheet className="w-5 h-5 text-cyber-blue" />
          <span>{t('astat.rep.overviewTitle')}</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-slate-600">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
            <span className="font-bold text-slate-800 block text-sm">
              {t('astat.rep.lifecycleTitle')}
            </span>
            <p className="leading-relaxed">
              {t('astat.rep.lifecycleText')}{' '}
              <strong>{t('astat.rep.lifecycleDays', { days: metrics?.avgResolutionDays || 0 })}</strong>
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
            <span className="font-bold text-slate-800 block text-sm">
              {t('astat.rep.integrityTitle')}
            </span>
            <p className="leading-relaxed">
              {t('astat.rep.integrityText')}
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            {t('astat.rep.footCategory')}{' '}
            <strong>{category === 'ALL' ? t('astat.rep.allCategories') : tValue('category', category)}</strong>
          </span>
          <span>
            {t('astat.rep.footPriority')}{' '}
            <strong>{priority === 'ALL' ? t('astat.rep.allPriorities') : tValue('priority', priority)}</strong>
          </span>
          <span>
            {t('astat.rep.footScope')}{' '}
            <strong>
              {dateRange === 'ALL'
                ? t('astat.rep.completeRecords')
                : t(DATE_RANGES.find((r) => r.value === dateRange)?.labelKey ?? dateRange)}
            </strong>
          </span>
        </div>
      </div>
    </div>
  );
};
