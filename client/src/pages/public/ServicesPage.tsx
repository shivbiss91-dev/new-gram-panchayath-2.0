import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Hammer,
  Lightbulb,
  Droplets,
  Waves,
  Trash2,
  Building2,
  HelpCircle,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import { Button } from '../../components/common/Button';
import { useLanguage } from '../../i18n/LanguageContext';

export const ServicesPage: React.FC = () => {
  const { t, tValue } = useLanguage();
  const navigate = useNavigate();

  const services = [
    { category: 'Road Issues', id: 'road', icon: <Hammer className="w-7 h-7 text-amber-500" /> },
    { category: 'Street Light Problems', id: 'light', icon: <Lightbulb className="w-7 h-7 text-yellow-500" /> },
    { category: 'Water Supply Issues', id: 'water', icon: <Droplets className="w-7 h-7 text-blue-500" /> },
    { category: 'Drainage & Sanitation', id: 'drain', icon: <Waves className="w-7 h-7 text-teal-500" /> },
    { category: 'Waste Management', id: 'waste', icon: <Trash2 className="w-7 h-7 text-emerald-500" /> },
    { category: 'Public Facilities', id: 'facility', icon: <Building2 className="w-7 h-7 text-purple-500" /> },
    { category: 'Other', id: 'other', icon: <HelpCircle className="w-7 h-7 text-indigo-500" /> },
  ];

  /** Each category has four example issues, stored as pub.services.<id>.ex1..ex4. */
  const EXAMPLE_NUMBERS = [1, 2, 3, 4];

  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-12">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <span className="text-xs font-bold uppercase tracking-wider text-cyber-blue">
          {t('pub.services.eyebrow')}
        </span>
        <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">
          {t('pub.services.title')}
        </h1>
        <p className="text-base text-slate-600 leading-relaxed">
          {t('pub.services.subtitle')}
        </p>
      </div>

      {/* Services Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {services.map((svc) => (
          <div
            key={svc.category}
            className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-card hover:shadow-lg transition-all duration-200 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-center flex-shrink-0 shadow-inner">
                  {svc.icon}
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 leading-tight">
                    {tValue('category', svc.category)}
                  </h3>
                  <span className="text-[11px] font-semibold text-slate-400">
                    {t(`pub.services.${svc.id}.dept`)}
                  </span>
                </div>
              </div>

              <div className="space-y-2 mb-6">
                <span className="text-xs font-bold text-slate-700 block">{t('pub.services.commonIssues')}</span>
                <ul className="space-y-1.5">
                  {EXAMPLE_NUMBERS.map((n) => (
                    <li key={n} className="text-xs text-slate-500 flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-cyber-blue mt-1.5 flex-shrink-0" />
                      <span>{t(`pub.services.${svc.id}.ex${n}`)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div>
              <div className="text-[11px] font-medium text-slate-400 bg-slate-50 p-2.5 rounded-xl border border-slate-100 mb-4 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                <span>{t(`pub.services.${svc.id}.sla`)}</span>
              </div>

              <Button
                variant="outline"
                className="w-full text-xs hover:border-cyber-cyan hover:text-cyber-blue"
                rightIcon={<ArrowRight className="w-4 h-4" />}
                onClick={() =>
                  navigate(`/citizen/complaints/new?category=${encodeURIComponent(svc.category)}`)
                }
              >
                {t('pub.services.reportInCategory')}
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
