import React from 'react';
import { Shield, Target, Users, CheckCircle, FileCheck, Award, HeartHandshake } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/common/Button';
import { useLanguage } from '../../i18n/LanguageContext';

export const AboutPage: React.FC = () => {
  const { t } = useLanguage();
  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-12">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <span className="text-xs font-bold uppercase tracking-wider text-cyber-blue">
          {t('pub.about.eyebrow')}
        </span>
        <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">
          {t('pub.about.title')}
        </h1>
        <p className="text-base text-slate-600 leading-relaxed">
          {t('pub.about.subtitle')}
        </p>
      </div>

      {/* Main Narrative Card */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-8 sm:p-12 shadow-card grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
        <div className="space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-cyan-50 border border-cyan-100 flex items-center justify-center text-cyber-blue">
            <Target className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900">
            {t('pub.about.purposeTitle')}
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            {t('pub.about.purposeP1')}
          </p>
          <p className="text-sm text-slate-600 leading-relaxed">
            {t('pub.about.purposeP2')}
          </p>
        </div>

        <div className="bg-gradient-to-br from-cyber-deep to-cyber-dark text-white rounded-2xl p-6 sm:p-8 border border-cyber-cyan/20 space-y-4 shadow-xl">
          <h3 className="text-lg font-bold text-cyber-cyan">{t('pub.about.principlesTitle')}</h3>
          <ul className="space-y-3 text-xs text-slate-300">
            <li className="flex items-start gap-2.5">
              <CheckCircle className="w-4 h-4 text-cyber-cyan flex-shrink-0 mt-0.5" />
              <span><strong>{t('pub.about.p1Title')}</strong> {t('pub.about.p1Body')}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle className="w-4 h-4 text-cyber-cyan flex-shrink-0 mt-0.5" />
              <span><strong>{t('pub.about.p2Title')}</strong> {t('pub.about.p2Body')}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle className="w-4 h-4 text-cyber-cyan flex-shrink-0 mt-0.5" />
              <span><strong>{t('pub.about.p3Title')}</strong> {t('pub.about.p3Body')}</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle className="w-4 h-4 text-cyber-cyan flex-shrink-0 mt-0.5" />
              <span><strong>{t('pub.about.p4Title')}</strong> {t('pub.about.p4Body')}</span>
            </li>
          </ul>
        </div>
      </div>

      {/* 3 Pillars Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-900">{t('pub.about.citizensTitle')}</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            {t('pub.about.citizensBody')}
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Shield className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-900">{t('pub.about.adminTitle')}</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            {t('pub.about.adminBody')}
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <FileCheck className="w-5 h-5" />
          </div>
          <h3 className="text-base font-bold text-slate-900">{t('pub.about.accountTitle')}</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            {t('pub.about.accountBody')}
          </p>
        </div>
      </div>

      {/* CTA Box */}
      <div className="bg-slate-100 rounded-2xl p-8 text-center space-y-4 border border-slate-200">
        <h3 className="text-xl font-bold text-slate-800">{t('pub.about.ctaTitle')}</h3>
        <p className="text-xs text-slate-600 max-w-md mx-auto">
          {t('pub.about.ctaText')}
        </p>
        <div className="pt-2">
          <Link to="/citizen/complaints/new">
            <Button size="md">{t('nav.submitComplaint')}</Button>
          </Link>
        </div>
      </div>
    </div>
  );
};
