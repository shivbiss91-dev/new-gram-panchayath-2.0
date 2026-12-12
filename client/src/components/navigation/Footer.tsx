import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, Phone, Mail, MapPin, Heart } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

const SECTOR_KEYS = [
  'pub.footer.sector1',
  'pub.footer.sector2',
  'pub.footer.sector3',
  'pub.footer.sector4',
  'pub.footer.sector5',
  'pub.footer.sector6',
];

export const Footer: React.FC = () => {
  const { t } = useLanguage();
  return (
    <footer className="bg-cyber-deep border-t border-cyber-cyan/15 text-slate-300 pt-12 pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Col 1: Portal Brand */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyber-cyan via-cyber-blue to-cyber-purple flex items-center justify-center text-white shadow-cyber-glow flex-shrink-0">
                <Shield className="w-5 h-5" />
              </div>
              <span className="font-extrabold text-white text-base tracking-wide">
                {t('app.gramPanchayat')}
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              {t('pub.footer.about')}
            </p>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyber-dark border border-cyber-cyan/20 text-[11px] text-cyber-cyan">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
              <span>{t('pub.footer.statusOnline')}</span>
            </div>
          </div>

          {/* Col 2: Quick Links */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-3">
              {t('pub.footer.citizenServices')}
            </h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li>
                <Link to="/track" className="hover:text-cyber-cyan transition-colors">
                  {t('pub.footer.trackById')}
                </Link>
              </li>
              <li>
                <Link to="/services" className="hover:text-cyber-cyan transition-colors">
                  {t('pub.footer.complaintCategories')}
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-cyber-cyan transition-colors">
                  {t('pub.footer.citizenRegistration')}
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-cyber-cyan transition-colors">
                  {t('pub.footer.citizenSignIn')}
                </Link>
              </li>
              <li>
                <Link to="/admin/login" className="hover:text-cyber-cyan transition-colors">
                  {t('pub.footer.officerLogin')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Categories */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-3">
              {t('pub.footer.civicSectors')}
            </h4>
            <ul className="space-y-2 text-xs text-slate-400">
              {SECTOR_KEYS.map((key) => (
                <li key={key}>{t(key)}</li>
              ))}
            </ul>
          </div>

          {/* Col 4: Contact & Office */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-3">
              {t('pub.footer.officeTitle')}
            </h4>
            <ul className="space-y-2.5 text-xs text-slate-400">
              <li className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-cyber-cyan flex-shrink-0 mt-0.5" />
                <span>{t('pub.footer.officeAddress')}</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-cyber-cyan flex-shrink-0" />
                <span>{t('pub.footer.helpline', { phone: '1800-233-0001' })}</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-cyber-cyan flex-shrink-0" />
                <span>contact@grampanchayat.gov.in</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>{t('pub.footer.copyright', { year: new Date().getFullYear() })}</p>
          <p className="flex items-center gap-1.5 text-slate-400">
            <span>{t('pub.footer.builtFor')}</span>
          </p>
        </div>
      </div>
    </footer>
  );
};
