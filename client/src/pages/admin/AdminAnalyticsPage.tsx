import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { adminApi } from '../../services/api';
import { ComplaintPriority } from '../../types';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  CartesianGrid,
} from 'recharts';
import { BarChart3, TrendingUp, PieChart as PieIcon, AlertTriangle, RotateCcw, Flag } from 'lucide-react';
import { CardSkeleton } from '../../components/common/SkeletonLoader';
import { Button } from '../../components/common/Button';
import { useLanguage } from '../../i18n/LanguageContext';

const TIME_RANGES = [
  { labelKey: 'astat.range.7d', value: '7d' },
  { labelKey: 'astat.range.30d', value: '30d' },
  { labelKey: 'astat.range.3m', value: '3m' },
  { labelKey: 'astat.range.6m', value: '6m' },
  { labelKey: 'astat.range.1y', value: '1y' },
];

const STATUS_COLORS: Record<string, string> = {
  SUBMITTED: '#3B82F6', // Blue
  UNDER_REVIEW: '#F59E0B', // Amber
  ASSIGNED: '#6366F1', // Indigo
  IN_PROGRESS: '#00C8FF', // Cyan
  RESOLVED: '#10B981', // Emerald
  REJECTED: '#EF4444', // Red
};

const PRIORITY_COLORS: Record<string, string> = {
  HIGH: '#EF4444',
  MEDIUM: '#F59E0B',
  LOW: '#10B981',
};

export const AdminAnalyticsPage: React.FC = () => {
  const { t, tValue } = useLanguage();
  const [timeRange, setTimeRange] = useState('30d');
  const [analyticsData, setAnalyticsData] = useState<{
    categoryData: { category: string; count: number }[];
    statusData: { name: string; statusKey: string; value: number }[];
    priorityData?: { priority: ComplaintPriority; name: string; count: number }[];
    trendData: { date: string; submitted: number; resolved: number }[];
    totalInRange: number;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminApi.getAnalytics(timeRange);
      if (res.success && res.data) {
        setAnalyticsData(res.data);
      } else {
        setError(res.message || t('astat.an.errGenerate'));
      }
    } catch (err: any) {
      setError(err.message || t('astat.an.errLoad'));
    } finally {
      setIsLoading(false);
    }
  }, [timeRange, t]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  // Display-only copies of the chart data with translated labels; colour lookups still use the English keys.
  const categoryChartData = useMemo(
    () => (analyticsData?.categoryData ?? []).map((c) => ({ ...c, label: tValue('category', c.category) })),
    [analyticsData, tValue],
  );
  const statusChartData = useMemo(
    () =>
      (analyticsData?.statusData ?? [])
        .filter((s) => s.value > 0)
        .map((s) => ({ ...s, name: tValue('status', s.statusKey) })),
    [analyticsData, tValue],
  );
  const priorityChartData = useMemo(
    () => analyticsData?.priorityData?.map((p) => ({ ...p, name: tValue('priority', p.priority) })),
    [analyticsData, tValue],
  );

  return (
    <div className="space-y-6">
      {/* Header and Time Range Picker */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {t('astat.an.title')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {t('astat.an.subtitle')}
          </p>
        </div>

        {/* Time Filter Buttons */}
        <div className="flex flex-wrap items-center gap-1 bg-white p-1.5 rounded-2xl border border-slate-200/80 shadow-sm self-start xl:self-auto">
          {TIME_RANGES.map((r) => (
            <button
              key={r.value}
              onClick={() => setTimeRange(r.value)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                timeRange === r.value
                  ? 'bg-cyber-cyan text-cyber-deep shadow-sm font-extrabold'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
              }`}
            >
              {t(r.labelKey)}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-6">
          <CardSkeleton count={2} />
          <div className="h-80 bg-white rounded-3xl animate-pulse" />
        </div>
      ) : error || !analyticsData ? (
        <div className="rounded-3xl bg-rose-50 border border-rose-200 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-rose-900">{t('astat.an.errTitle')}</h3>
              <p className="text-xs text-rose-700 mt-0.5">{error || t('astat.an.noData')}</p>
            </div>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={fetchAnalytics}
            leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
          >
            {t('astat.retry')}
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Top Two Charts Grid: Category Bar + Status Donut */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* 1. Bar Chart: Complaints by Category */}
            <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/80 p-6 shadow-card space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-cyber-blue" />
                  <h3 className="text-sm font-bold text-slate-900">{t('astat.an.catTitle')}</h3>
                </div>
                <span className="text-[11px] text-slate-400">
                  {t('astat.an.totalRecords', { count: analyticsData.totalInRange })}
                </span>
              </div>

              <div className="h-72 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryChartData} margin={{ top: 10, right: 10, left: -20, bottom: 25 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 10, fill: '#64748B' }}
                      angle={-20}
                      textAnchor="end"
                      interval={0}
                    />
                    <YAxis tick={{ fontSize: 11, fill: '#64748B' }} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #E2E8F0',
                        fontSize: '12px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                      }}
                    />
                    <Bar dataKey="count" fill="#1687FF" radius={[8, 8, 0, 0]} name={t('astat.an.complaints')} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 2. Donut / Pie Chart: Overall Status */}
            <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/80 p-6 shadow-card space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <PieIcon className="w-5 h-5 text-purple-600" />
                  <h3 className="text-sm font-bold text-slate-900">{t('astat.an.statusTitle')}</h3>
                </div>
              </div>

              <div className="h-72 w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusChartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={85}
                      paddingAngle={4}
                      dataKey="value"
                      nameKey="name"
                    >
                      {statusChartData
                        .map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={STATUS_COLORS[entry.statusKey] || '#94A3B8'}
                          />
                        ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #E2E8F0',
                        fontSize: '12px',
                      }}
                    />
                    <Legend
                      wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }}
                      layout="horizontal"
                      verticalAlign="bottom"
                      align="center"
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Priority Distribution & Trend Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Priority Breakdown Bar Chart */}
            {priorityChartData && (
              <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/80 p-6 shadow-card space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <Flag className="w-5 h-5 text-red-500" />
                    <h3 className="text-sm font-bold text-slate-900">{t('astat.an.priorityTitle')}</h3>
                  </div>
                  <span className="text-[11px] text-slate-400">{t('astat.an.urgencyLevels')}</span>
                </div>

                <div className="h-72 w-full pt-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={priorityChartData} margin={{ top: 10, right: 16, left: -20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                      <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#334155', fontWeight: 600 }} />
                      <YAxis tick={{ fontSize: 11, fill: '#64748B' }} allowDecimals={false} />
                      <Tooltip
                        contentStyle={{
                          borderRadius: '12px',
                          border: '1px solid #E2E8F0',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="count" radius={[8, 8, 0, 0]} name={t('astat.an.complaints')}>
                        {priorityChartData.map((entry, idx) => (
                          <Cell
                            key={`p-cell-${idx}`}
                            fill={PRIORITY_COLORS[entry.priority] || '#F59E0B'}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* Line Chart: Complaint Trend Over Time */}
            <div
              className={`${
                priorityChartData ? 'lg:col-span-7' : 'lg:col-span-12'
              } bg-white rounded-3xl border border-slate-200/80 p-6 shadow-card space-y-4`}
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-emerald-500" />
                  <h3 className="text-sm font-bold text-slate-900">
                    {t('astat.an.trendTitle')}
                  </h3>
                </div>
                <span className="text-[11px] text-slate-400">{t('astat.an.dailyTimeline')}</span>
              </div>

              <div className="h-72 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analyticsData.trendData} margin={{ top: 10, right: 20, left: -20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748B' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748B' }} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #E2E8F0',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Line
                      type="monotone"
                      dataKey="submitted"
                      stroke="#1687FF"
                      strokeWidth={2.5}
                      name={t('astat.an.submitted')}
                      dot={{ r: 3 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="resolved"
                      stroke="#10B981"
                      strokeWidth={2.5}
                      name={t('astat.an.resolved')}
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
