import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { publicApi } from '../../services/api';
import { PortalStats, Complaint } from '../../types';
import {
  Shield,
  ArrowRight,
  Search,
  CheckCircle2,
  Clock,
  RefreshCw,
  Lightbulb,
  Droplets,
  Trash2,
  Building2,
  Waves,
  Hammer,
  HelpCircle,
  FileText,
  UserCheck,
  CheckCircle,
  Eye,
  TrendingUp,
  MapPin,
  Calendar,
} from 'lucide-react';
import { Button } from '../../components/common/Button';
import { StatusBadge } from '../../components/common/StatusBadge';
import { PriorityBadge } from '../../components/common/PriorityBadge';
import { Timeline } from '../../components/common/Timeline';
import { useLanguage } from '../../i18n/LanguageContext';

export const LandingPage: React.FC = () => {
  const { t, tValue } = useLanguage();
  const navigate = useNavigate();

  // Dynamic portal stats from backend
  const [stats, setStats] = useState<PortalStats>({
    totalComplaints: 0,
    resolvedComplaints: 0,
    inProgressComplaints: 0,
    pendingComplaints: 0,
    assignedComplaints: 0,
    resolutionRate: 0,
  });

  // Track complaint section state
  const [trackId, setTrackId] = useState('');
  const [isTracking, setIsTracking] = useState(false);
  const [trackedComplaint, setTrackedComplaint] = useState<Complaint | null>(null);
  const [trackError, setTrackError] = useState<string | null>(null);

  useEffect(() => {
    publicApi
      .getStats()
      .then((res) => {
        if (res.success && res.data) {
          setStats(res.data);
        }
      })
      .catch((err) => {
        console.warn('Could not load public stats:', err);
      });
  }, []);

  const handleTrackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackId.trim()) return;

    setIsTracking(true);
    setTrackError(null);
    setTrackedComplaint(null);

    try {
      const res = await publicApi.trackComplaint(trackId.trim());
      if (res.success && res.data) {
        setTrackedComplaint(res.data);
      } else {
        setTrackError(res.message || t('pub.landing.trackNotFound'));
      }
    } catch (err: any) {
      setTrackError(err.message || t('pub.landing.trackUnable'));
    } finally {
      setIsTracking(false);
    }
  };

  const categories = [
    {
      name: 'Road Issues',
      icon: <Hammer className="w-6 h-6 text-amber-500" />,
      descKey: 'pub.landing.catDesc.road',
      color: 'hover:border-amber-400/60',
    },
    {
      name: 'Street Light Problems',
      icon: <Lightbulb className="w-6 h-6 text-yellow-500" />,
      descKey: 'pub.landing.catDesc.light',
      color: 'hover:border-yellow-400/60',
    },
    {
      name: 'Water Supply Issues',
      icon: <Droplets className="w-6 h-6 text-blue-500" />,
      descKey: 'pub.landing.catDesc.water',
      color: 'hover:border-blue-400/60',
    },
    {
      name: 'Drainage & Sanitation',
      icon: <Waves className="w-6 h-6 text-teal-500" />,
      descKey: 'pub.landing.catDesc.drain',
      color: 'hover:border-teal-400/60',
    },
    {
      name: 'Waste Management',
      icon: <Trash2 className="w-6 h-6 text-emerald-500" />,
      descKey: 'pub.landing.catDesc.waste',
      color: 'hover:border-emerald-400/60',
    },
    {
      name: 'Public Facilities',
      icon: <Building2 className="w-6 h-6 text-purple-500" />,
      descKey: 'pub.landing.catDesc.facility',
      color: 'hover:border-purple-400/60',
    },
    {
      name: 'Other',
      icon: <HelpCircle className="w-6 h-6 text-indigo-500" />,
      descKey: 'pub.landing.catDesc.other',
      color: 'hover:border-indigo-400/60',
    },
  ];

  const steps = [
    {
      step: '01',
      titleKey: 'pub.landing.step.report.title',
      descKey: 'pub.landing.step.report.desc',
      icon: <FileText className="w-6 h-6 text-cyber-cyan" />,
    },
    {
      step: '02',
      titleKey: 'pub.landing.step.review.title',
      descKey: 'pub.landing.step.review.desc',
      icon: <Eye className="w-6 h-6 text-cyber-blue" />,
    },
    {
      step: '03',
      titleKey: 'pub.landing.step.resolve.title',
      descKey: 'pub.landing.step.resolve.desc',
      icon: <CheckCircle className="w-6 h-6 text-emerald-400" />,
    },
    {
      step: '04',
      titleKey: 'pub.landing.step.track.title',
      descKey: 'pub.landing.step.track.desc',
      icon: <TrendingUp className="w-6 h-6 text-cyber-purple" />,
    },
  ];

  return (
    <div className="space-y-20">
      {/* 1. HERO SECTION */}
      <section className="relative min-h-[580px] bg-cyber-deep cyber-navy-gradient text-white flex items-center overflow-hidden py-16 px-4 sm:px-6 lg:px-8 border-b border-cyber-cyan/20">
        {/* Subtle Cyber Grid & Ambient Lighting Background */}
        <div className="absolute inset-0 opacity-15 pointer-events-none bg-[radial-gradient(#00C8FF_1px,transparent_1px)] [background-size:24px_24px]" />
        <div className="absolute top-1/4 -left-20 w-96 h-96 bg-cyber-cyan/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-10 -right-20 w-96 h-96 bg-cyber-purple/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Hero Left Content */}
          <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyber-dark/80 border border-cyber-cyan/40 text-xs font-semibold text-cyber-cyan shadow-cyber-sm">
              <Shield className="w-4 h-4 text-cyber-cyan" />
              <span>{t('pub.landing.heroBadge')}</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-tight">
              {t('pub.landing.heroTitleA')}{' '}
              <span className="bg-gradient-to-r from-cyber-cyan via-cyber-blue to-cyber-purple bg-clip-text text-transparent">
                {t('pub.landing.heroTitleB')}
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed mx-auto lg:mx-0">
              {t('pub.landing.heroSubtitle')}
            </p>

            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 pt-2">
              <Link to="/citizen/complaints/new">
                <Button size="lg" className="shadow-cyber-glow">
                  <span>{t('nav.submitComplaint')}</span>
                  <ArrowRight className="w-5 h-5 ml-1" />
                </Button>
              </Link>

              <a href="#track-section">
                <Button variant="secondary" size="lg">
                  <Search className="w-4 h-4 mr-1 text-cyber-cyan" />
                  <span>{t('nav.trackComplaint')}</span>
                </Button>
              </a>
            </div>

            {/* Micro Feature Highlights */}
            <div className="pt-4 flex flex-wrap items-center justify-center lg:justify-start gap-6 text-xs text-slate-400 font-medium">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-cyber-cyan" />
                <span>{t('pub.landing.feature1')}</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>{t('pub.landing.feature2')}</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-cyber-purple" />
                <span>{t('pub.landing.feature3')}</span>
              </div>
            </div>
          </div>

          {/* Hero Right Floating Glass Card */}
          <div className="lg:col-span-5">
            <div className="glass-cyber-card rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
              <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-6">
                <div>
                  <h3 className="text-lg font-extrabold text-white">{t('pub.landing.cardTitle')}</h3>
                  <p className="text-xs text-cyber-cyan">{t('pub.landing.cardSubtitle')}</p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-cyber-cyan/15 border border-cyber-cyan/30 flex items-center justify-center text-cyber-cyan">
                  <TrendingUp className="w-5 h-5" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white/5 rounded-2xl p-4 border border-white/10">
                  <span className="text-xs text-slate-400 font-medium block">{t('pub.landing.totalComplaints')}</span>
                  <span className="text-3xl font-extrabold text-white mt-1 block">
                    {stats.totalComplaints}
                  </span>
                  <span className="text-[10px] text-slate-400 mt-1 block">{t('pub.landing.recordedOnPortal')}</span>
                </div>

                <div className="bg-white/5 rounded-2xl p-4 border border-white/10">
                  <span className="text-xs text-emerald-400 font-medium block">{t('status.RESOLVED')}</span>
                  <span className="text-3xl font-extrabold text-emerald-400 mt-1 block">
                    {stats.resolvedComplaints}
                  </span>
                  <span className="text-[10px] text-emerald-300 mt-1 block">
                    {t('pub.landing.resolutionRate', { rate: stats.resolutionRate })}
                  </span>
                </div>

                <div className="bg-white/5 rounded-2xl p-4 border border-white/10">
                  <span className="text-xs text-cyber-cyan font-medium block">{t('status.IN_PROGRESS')}</span>
                  <span className="text-3xl font-extrabold text-cyber-cyan mt-1 block">
                    {stats.inProgressComplaints}
                  </span>
                  <span className="text-[10px] text-cyan-200 mt-1 block">{t('pub.landing.activeOnGround')}</span>
                </div>

                <div className="bg-white/5 rounded-2xl p-4 border border-white/10">
                  <span className="text-xs text-amber-400 font-medium block">{t('status.UNDER_REVIEW')}</span>
                  <span className="text-3xl font-extrabold text-amber-400 mt-1 block">
                    {stats.pendingComplaints}
                  </span>
                  <span className="text-[10px] text-amber-300 mt-1 block">{t('pub.landing.verificationPhase')}</span>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between text-xs text-slate-300">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  {t('pub.landing.realtimeSync')}
                </span>
                <Link to="/track" className="text-cyber-cyan font-semibold hover:underline">
                  {t('pub.landing.searchId')} &rarr;
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. SERVICES / COMPLAINT CATEGORIES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-bold uppercase tracking-wider text-cyber-blue">
            {t('pub.landing.catEyebrow')}
          </span>
          <h2 className="text-3xl font-extrabold text-slate-900 mt-1">
            {t('pub.landing.catTitle')}
          </h2>
          <p className="text-sm text-slate-600 mt-2">
            {t('pub.landing.catSubtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {categories.map((cat) => (
            <div
              key={cat.name}
              onClick={() => navigate(`/citizen/complaints/new?category=${encodeURIComponent(cat.name)}`)}
              className={`bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm hover:shadow-lg transition-all duration-200 cursor-pointer group flex flex-col justify-between ${cat.color}`}
            >
              <div>
                <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-200/60 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform shadow-inner">
                  {cat.icon}
                </div>
                <h3 className="text-base font-bold text-slate-900 group-hover:text-cyber-blue transition-colors">
                  {tValue('category', cat.name)}
                </h3>
                <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                  {t(cat.descKey)}
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-cyber-blue">
                <span>{t('pub.landing.reportIssue')}</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. PUBLIC TRACK COMPLAINT SECTION */}
      <section id="track-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-br from-cyber-deep via-cyber-dark to-slate-900 rounded-3xl p-6 sm:p-10 border border-cyber-cyan/20 text-white shadow-xl">
          <div className="max-w-2xl mx-auto text-center space-y-3 mb-8">
            <span className="text-xs font-bold uppercase tracking-wider text-cyber-cyan">
              {t('pub.landing.trackEyebrow')}
            </span>
            <h2 className="text-3xl font-extrabold text-white">
              {t('pub.landing.trackTitle')}
            </h2>
            <p className="text-sm text-slate-300">
              {t('pub.landing.trackDescA')}{' '}
              <code className="bg-white/10 px-2 py-0.5 rounded text-cyber-cyan font-mono">GP-2026-0001</code>
              {t('pub.landing.trackDescB')}
            </p>
          </div>

          <form onSubmit={handleTrackSubmit} className="max-w-xl mx-auto mb-8">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={trackId}
                  onChange={(e) => setTrackId(e.target.value)}
                  placeholder={t('pub.landing.trackPlaceholder')}
                  className="w-full pl-11 pr-4 py-3.5 rounded-xl bg-white/10 border border-white/20 text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-cyber-cyan focus:border-transparent font-mono uppercase"
                  required
                />
              </div>
              <Button type="submit" size="lg" isLoading={isTracking}>
                <span>{t('nav.trackComplaint')}</span>
              </Button>
            </div>
          </form>

          {/* Tracking Result View */}
          {trackError && (
            <div className="max-w-2xl mx-auto p-4 rounded-xl bg-rose-950/80 border border-rose-700/60 text-rose-200 text-sm text-center">
              {trackError}
            </div>
          )}

          {trackedComplaint && (
            <div className="max-w-3xl mx-auto bg-white rounded-2xl p-6 sm:p-8 text-slate-900 border border-slate-200 shadow-2xl animate-in fade-in duration-200">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5 mb-6">
                <div>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono text-base font-extrabold text-cyber-blue">
                      {trackedComplaint.complaintNumber}
                    </span>
                    <PriorityBadge priority={trackedComplaint.priority} size="md" showPriorityWord />
                    <StatusBadge status={trackedComplaint.status} size="md" />
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mt-2">
                    {trackedComplaint.title}
                  </h3>
                  <div className="flex flex-wrap items-center gap-4 mt-2 text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      {trackedComplaint.location}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {new Date(trackedComplaint.submittedAt).toLocaleDateString(undefined, {
                        dateStyle: 'medium',
                      })}
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-xs text-slate-400 block">{t('pub.landing.department')}</span>
                  <span className="text-xs font-bold text-slate-700 block">
                    {trackedComplaint.assignedDepartment || t('pub.landing.pendingAssignment')}
                  </span>
                </div>
              </div>

              <div className="mb-6">
                <h4 className="text-xs font-bold uppercase text-slate-400 mb-1">{t('pub.landing.description')}</h4>
                <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-100">
                  {trackedComplaint.description}
                </p>
              </div>

              {/* Progress Stepper & Timeline */}
              <Timeline
                currentStatus={trackedComplaint.status}
                history={trackedComplaint.statusHistory}
              />
            </div>
          )}
        </div>
      </section>

      {/* 4. HOW IT WORKS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-bold uppercase tracking-wider text-cyber-blue">
            {t('pub.landing.stepsEyebrow')}
          </span>
          <h2 className="text-3xl font-extrabold text-slate-900 mt-1">
            {t('pub.landing.stepsTitle')}
          </h2>
          <p className="text-sm text-slate-600 mt-2">
            {t('pub.landing.stepsSubtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map((st) => (
            <div
              key={st.step}
              className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-card hover:shadow-md transition-all duration-200 relative overflow-hidden"
            >
              <div className="text-4xl font-extrabold text-slate-100 absolute top-4 right-4 select-none">
                {st.step}
              </div>
              <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-200/60 flex items-center justify-center mb-4 shadow-sm">
                {st.icon}
              </div>
              <h3 className="text-lg font-bold text-slate-900">{t(st.titleKey)}</h3>
              <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                {t(st.descKey)}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. ABOUT SECTION */}
      <section className="bg-slate-100/70 border-y border-slate-200 py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-cyber-blue">
              {t('pub.landing.aboutEyebrow')}
            </span>
            <h2 className="text-3xl font-extrabold text-slate-900">
              {t('pub.landing.aboutTitle')}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {t('pub.landing.aboutP1')}
            </p>
            <p className="text-sm text-slate-600 leading-relaxed">
              {t('pub.landing.aboutP2')}
            </p>

            <div className="pt-2">
              <Link to="/about">
                <Button variant="outline">{t('pub.landing.learnMore')}</Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <Shield className="w-8 h-8 text-cyber-blue mb-3" />
              <h4 className="text-sm font-bold text-slate-900">{t('pub.landing.feat1Title')}</h4>
              <p className="text-xs text-slate-500 mt-1">
                {t('pub.landing.feat1Desc')}
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <Clock className="w-8 h-8 text-emerald-500 mb-3" />
              <h4 className="text-sm font-bold text-slate-900">{t('pub.landing.feat2Title')}</h4>
              <p className="text-xs text-slate-500 mt-1">
                {t('pub.landing.feat2Desc')}
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <TrendingUp className="w-8 h-8 text-cyber-purple mb-3" />
              <h4 className="text-sm font-bold text-slate-900">{t('pub.landing.feat3Title')}</h4>
              <p className="text-xs text-slate-500 mt-1">
                {t('pub.landing.feat3Desc')}
              </p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <CheckCircle2 className="w-8 h-8 text-amber-500 mb-3" />
              <h4 className="text-sm font-bold text-slate-900">{t('pub.landing.feat4Title')}</h4>
              <p className="text-xs text-slate-500 mt-1">
                {t('pub.landing.feat4Desc')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. CALL TO ACTION BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
        <div className="bg-gradient-to-r from-cyber-deep via-cyber-dark to-cyber-deep rounded-3xl p-8 sm:p-12 text-center text-white border border-cyber-cyan/30 shadow-cyber-glow">
          <h2 className="text-3xl sm:text-4xl font-extrabold mb-3">
            {t('pub.landing.ctaTitle')}
          </h2>
          <p className="text-sm sm:text-base text-slate-300 max-w-xl mx-auto mb-8">
            {t('pub.landing.ctaText')}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link to="/register">
              <Button size="lg">{t('pub.landing.ctaCreate')}</Button>
            </Link>
            <Link to="/login">
              <Button variant="outline" size="lg" className="text-slate-900">
                {t('pub.landing.ctaLogin')}
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
