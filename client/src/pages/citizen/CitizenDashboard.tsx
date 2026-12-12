import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { complaintApi } from '../../services/api';
import { Complaint } from '../../types';
import {
  PlusCircle,
  ClipboardList,
  Search,
  CheckCircle2,
  Clock,
  RefreshCw,
  ArrowRight,
  TrendingUp,
  MapPin,
  Calendar,
  AlertCircle,
  Eye,
} from 'lucide-react';
import { Button } from '../../components/common/Button';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { PriorityBadge } from '../../components/common/PriorityBadge';
import { CategoryBadge } from '../../components/common/CategoryBadge';
import { CardSkeleton, TableSkeleton } from '../../components/common/SkeletonLoader';
import { EmptyState } from '../../components/common/EmptyState';
import { useLanguage } from '../../i18n/LanguageContext';

export const CitizenDashboard: React.FC = () => {
  const { t, lang } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    complaintApi
      .getComplaints({ limit: 5 })
      .then((res) => {
        if (res.success && res.data) {
          setComplaints(res.data);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setIsLoading(false));
  }, []);

  // Compute citizen's own stats
  const total = user?.totalComplaintsCount || complaints.length;
  const resolved = complaints.filter((c) => c.status === 'RESOLVED').length;
  const inProgress = complaints.filter((c) => c.status === 'IN_PROGRESS' || c.status === 'ASSIGNED').length;
  const pending = complaints.filter((c) => c.status === 'SUBMITTED' || c.status === 'UNDER_REVIEW').length;

  return (
    <div className="space-y-8">
      {/* 1. Dashboard Greeting */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {t('sub.dash.hello', { name: user?.name || t('sub.dash.citizen') })}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {t('sub.dash.subtitle')}
          </p>
        </div>

        <Link to="/citizen/complaints/new">
          <Button
            size="md"
            leftIcon={<PlusCircle className="w-4 h-4" />}
            className="shadow-cyber-sm hover:shadow-cyber-glow"
          >
            {t('nav.submitComplaint')}
          </Button>
        </Link>
      </div>

      {/* 2. "Make a Difference" Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-cyber-deep via-cyber-dark to-slate-900 text-white p-6 sm:p-8 border border-cyber-cyan/20 shadow-xl">
        <div className="relative z-10 max-w-xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyber-cyan/15 text-cyber-cyan text-xs font-semibold border border-cyber-cyan/30">
            <span>{t('sub.dash.bannerTag')}</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-white leading-snug">
            {t('sub.dash.bannerTitle')}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {t('sub.dash.bannerDesc')}
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <Link to="/citizen/complaints/new">
              <Button size="sm" variant="primary">
                <span>{t('sub.dash.fileNow')}</span>
                <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </Link>
            <Link to="/citizen/community">
              <Button size="sm" variant="outline" className="border-cyber-cyan/40 text-cyber-cyan hover:bg-cyber-cyan/10">
                <span>{t('sub.dash.confirmCommunity')}</span>
              </Button>
            </Link>
          </div>
        </div>

        {/* Ambient glow decoration */}
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-gradient-to-l from-cyber-cyan/20 to-transparent pointer-events-none" />
      </div>

      {/* 3. Statistic Cards */}
      {isLoading ? (
        <CardSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title={t('sub.dash.statTotal')}
            value={total}
            subtitle={t('sub.dash.statTotalSub')}
            icon={<ClipboardList className="w-5 h-5" />}
            gradient="cyan"
          />
          <StatCard
            title={t('sub.dash.statPending')}
            value={pending}
            subtitle={t('sub.dash.statPendingSub')}
            icon={<Clock className="w-5 h-5 text-amber-500" />}
            gradient="amber"
          />
          <StatCard
            title={t('status.IN_PROGRESS')}
            value={inProgress}
            subtitle={t('sub.dash.statInProgressSub')}
            icon={<RefreshCw className="w-5 h-5 text-cyber-blue" />}
            gradient="blue"
          />
          <StatCard
            title={t('status.RESOLVED')}
            value={resolved}
            subtitle={t('sub.dash.statResolvedSub')}
            icon={<CheckCircle2 className="w-5 h-5 text-emerald-500" />}
            gradient="emerald"
          />
        </div>
      )}

      {/* 4. Quick Actions */}
      <div>
        <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-3">
          {t('sub.dash.quickActions')}
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Link
            to="/citizen/complaints/new"
            className="p-4 rounded-2xl bg-white border border-slate-200/80 hover:border-cyber-cyan shadow-sm hover:shadow-md transition-all text-center group"
          >
            <div className="w-10 h-10 rounded-xl bg-cyan-50 text-cyber-blue flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition-transform">
              <PlusCircle className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-slate-800 block">{t('nav.submitComplaint')}</span>
            <span className="text-[10px] text-slate-400 block mt-0.5">{t('sub.dash.qaSubmitSub')}</span>
          </Link>

          <Link
            to="/citizen/track"
            className="p-4 rounded-2xl bg-white border border-slate-200/80 hover:border-cyber-cyan shadow-sm hover:shadow-md transition-all text-center group"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition-transform">
              <Search className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-slate-800 block">{t('sub.dash.qaTrack')}</span>
            <span className="text-[10px] text-slate-400 block mt-0.5">{t('sub.dash.qaTrackSub')}</span>
          </Link>

          <Link
            to="/citizen/complaints"
            className="p-4 rounded-2xl bg-white border border-slate-200/80 hover:border-cyber-cyan shadow-sm hover:shadow-md transition-all text-center group"
          >
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition-transform">
              <ClipboardList className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-slate-800 block">{t('nav.myComplaints')}</span>
            <span className="text-[10px] text-slate-400 block mt-0.5">{t('sub.dash.qaHistorySub')}</span>
          </Link>

          <Link
            to="/citizen/profile"
            className="p-4 rounded-2xl bg-white border border-slate-200/80 hover:border-cyber-cyan shadow-sm hover:shadow-md transition-all text-center group"
          >
            <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition-transform">
              <TrendingUp className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-slate-800 block">{t('sub.dash.qaProfile')}</span>
            <span className="text-[10px] text-slate-400 block mt-0.5">{t('sub.dash.qaProfileSub')}</span>
          </Link>
        </div>
      </div>

      {/* 5. Recent Complaints Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-card space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">{t('sub.dash.recentTitle')}</h3>
            <p className="text-xs text-slate-500">{t('sub.dash.recentSub')}</p>
          </div>
          <Link
            to="/citizen/complaints"
            className="text-xs font-bold text-cyber-blue hover:underline flex items-center gap-1"
          >
            <span>{t('sub.dash.viewAll')}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {isLoading ? (
          <TableSkeleton rows={4} />
        ) : complaints.length === 0 ? (
          <EmptyState
            title={t('sub.dash.emptyTitle')}
            description={t('sub.dash.emptyDesc')}
            actionText={t('sub.dash.emptyAction')}
            onAction={() => navigate('/citizen/complaints/new')}
          />
        ) : (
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
                    <td className="py-3.5 px-3 max-w-[200px] truncate text-slate-800">
                      {c.title}
                    </td>
                    <td className="py-3.5 px-3 text-slate-500 max-w-[150px] truncate">
                      {c.location}
                    </td>
                    <td className="py-3.5 px-3 text-slate-500">
                      {new Date(c.submittedAt).toLocaleDateString(`${lang}-IN`, {
                        month: 'short',
                        day: 'numeric',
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
        )}
      </div>
    </div>
  );
};
