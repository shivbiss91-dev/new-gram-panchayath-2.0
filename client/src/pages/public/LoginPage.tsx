import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Shield, Lock, Mail, Phone, ArrowRight, UserCheck, KeyRound } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { useLanguage } from '../../i18n/LanguageContext';

export const LoginPage: React.FC = () => {
  const { t } = useLanguage();
  const { login } = useAuth();
  const { success, error } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);

  const fromState = (location.state as any)?.from;
  const from = fromState ? `${fromState.pathname || ''}${fromState.search || ''}` : undefined;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      error(t('acc.login.errMissing'));
      return;
    }

    setIsLoading(true);
    try {
      const user = await login(identifier.trim(), password);
      success(t('acc.login.welcome', { name: user.name }));

      const roleMatchesFrom =
        Boolean(from) &&
        !(from!.startsWith('/admin') && user.role !== 'ADMIN') &&
        !(from!.startsWith('/staff') && user.role !== 'STAFF') &&
        !(from!.startsWith('/citizen') && user.role !== 'CITIZEN');

      if (roleMatchesFrom && from) {
        navigate(from, { replace: true });
      } else if (user.role === 'ADMIN') {
        navigate('/admin/dashboard', { replace: true });
      } else if (user.role === 'STAFF') {
        navigate('/staff/inspections', { replace: true });
      } else {
        navigate('/citizen/dashboard', { replace: true });
      }
    } catch (err: any) {
      error(err.message || t('acc.login.errInvalid'));
    } finally {
      setIsLoading(false);
    }
  };

  // Quick 1-click test credential fill for development & grading
  const fillDemoAccount = (type: 'citizen' | 'staff' | 'admin') => {
    if (type === 'admin') {
      setIdentifier('admin@grampanchayat.gov.in');
      setPassword('Admin@123');
    } else if (type === 'staff') {
      setIdentifier('mahesh.staff@grampanchayat.gov.in');
      setPassword('Staff@123');
    } else {
      setIdentifier('ramesh.patil@example.com');
      setPassword('Citizen@123');
    }
  };

  return (
    <div className="min-h-[calc(100vh-160px)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 bg-white p-8 sm:p-10 rounded-3xl border border-slate-200 shadow-card">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-cyber-cyan via-cyber-blue to-cyber-purple flex items-center justify-center text-white shadow-cyber-glow mx-auto mb-3">
            <Shield className="w-6 h-6" />
          </div>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            {t('acc.login.title')}
          </h2>
          <p className="text-xs text-slate-500">
            {t('acc.login.subtitle')}
          </p>
        </div>

        {/* Demo Credentials Helper Box */}
        <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80 text-xs text-slate-600 space-y-2">
          <div className="flex items-center justify-between font-bold text-slate-700">
            <span className="flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-cyber-blue" />
              {t('acc.login.demoTitle')}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 pt-1">
            <button
              type="button"
              onClick={() => fillDemoAccount('citizen')}
              className="py-1.5 px-2 rounded-xl bg-white border border-slate-200 hover:border-cyber-cyan text-left text-[11px] transition-colors"
            >
              <span className="font-bold text-slate-800 block">{t('acc.login.demoCitizen')}</span>
              <span className="text-slate-400 block truncate">ramesh.patil@...</span>
            </button>
            <button
              type="button"
              onClick={() => fillDemoAccount('staff')}
              className="py-1.5 px-2 rounded-xl bg-amber-50 border border-amber-200 hover:border-amber-400 text-left text-[11px] transition-colors"
            >
              <span className="font-bold text-amber-800 block">{t('acc.login.demoStaff')}</span>
              <span className="text-amber-600 block truncate">mahesh.staff@...</span>
            </button>
            <button
              type="button"
              onClick={() => fillDemoAccount('admin')}
              className="py-1.5 px-2 rounded-xl bg-cyber-dark text-white border border-cyber-cyan/30 hover:border-cyber-cyan text-left text-[11px] transition-colors"
            >
              <span className="font-bold text-cyber-cyan block">{t('acc.login.demoAdmin')}</span>
              <span className="text-slate-300 block truncate">admin@grampan...</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {t('acc.login.identifierLabel')}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={t('acc.login.identifierPlaceholder')}
                required
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-cyber-cyan focus:border-transparent"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold text-slate-700">
                {t('acc.login.passwordLabel')}
              </label>
              <button
                type="button"
                onClick={() => alert(t('acc.login.forgotAlert'))}
                className="text-[11px] font-semibold text-cyber-blue hover:underline"
              >
                {t('acc.login.forgot')}
              </button>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('acc.login.passwordPlaceholder')}
                required
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-cyber-cyan focus:border-transparent"
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-xs pt-1">
            <label className="flex items-center gap-2 cursor-pointer text-slate-600">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded border-slate-300 text-cyber-blue focus:ring-cyber-cyan"
              />
              <span>{t('acc.login.remember')}</span>
            </label>
          </div>

          <Button
            type="submit"
            className="w-full mt-2"
            size="lg"
            isLoading={isLoading}
            rightIcon={<ArrowRight className="w-4 h-4" />}
          >
            {t('acc.login.submit')}
          </Button>
        </form>

        <div className="pt-4 border-t border-slate-100 text-center text-xs text-slate-500">
          <span>{t('acc.login.noAccount')} </span>
          <Link to="/register" className="font-bold text-cyber-blue hover:underline">
            {t('acc.login.registerLink')}
          </Link>
        </div>
      </div>
    </div>
  );
};
