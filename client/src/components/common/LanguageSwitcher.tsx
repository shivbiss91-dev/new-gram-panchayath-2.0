import React from 'react';
import { Languages } from 'lucide-react';
import { LANGUAGES, isLangCode } from '../../i18n/languages';
import { useLanguage } from '../../i18n/LanguageContext';

interface LanguageSwitcherProps {
  /** Stretch to the parent's width (used in the sidebar). */
  fullWidth?: boolean;
  /** Show only the native language name (for tight spaces like the phone header). */
  compact?: boolean;
  className?: string;
}

/** Dropdown listing every supported language in its own script. */
export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({ fullWidth = false, compact = false, className = '' }) => {
  const { lang, setLang, t } = useLanguage();

  return (
    <label
      className={`relative inline-flex items-center gap-1.5 rounded-xl border border-cyber-cyan/30 bg-cyber-dark/80 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-cyber-cyan/60 transition-colors ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
      title={t('lang.label')}
    >
      <Languages className="w-4 h-4 text-cyber-cyan flex-shrink-0" aria-hidden="true" />
      <span className="sr-only">{t('lang.label')}</span>
      <select
        value={lang}
        onChange={(e) => {
          if (isLangCode(e.target.value)) setLang(e.target.value);
        }}
        className={`bg-transparent text-slate-100 outline-none cursor-pointer appearance-none pr-1 ${fullWidth ? 'flex-1' : ''}`}
        aria-label={t('lang.label')}
      >
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code} className="bg-slate-900 text-slate-100">
            {compact || l.code === 'en' ? l.nativeName : `${l.nativeName} (${l.englishName})`}
          </option>
        ))}
      </select>
    </label>
  );
};
