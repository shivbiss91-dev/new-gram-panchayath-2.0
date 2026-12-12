import React from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../i18n/LanguageContext';
import { LanguageSwitcher } from '../common/LanguageSwitcher';
import {
  LayoutDashboard,
  PlusCircle,
  ClipboardList,
  Search,
  User,
  LogOut,
  Shield,
  FileSpreadsheet,
  Users,
  Briefcase,
  Bell,
  BarChart3,
  ChevronRight,
  ThumbsUp,
  ClipboardCheck,
} from 'lucide-react';

interface SidebarProps {
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ onCloseMobile }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useLanguage();

  const isAdmin = user?.role === 'ADMIN';
  const isStaff = user?.role === 'STAFF';

  const citizenNavItems = [
    { label: t('nav.dashboard'), path: '/citizen/dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
    { label: t('nav.submitComplaint'), path: '/citizen/complaints/new', icon: <PlusCircle className="w-5 h-5" /> },
    { label: t('nav.myComplaints'), path: '/citizen/complaints', icon: <ClipboardList className="w-5 h-5" /> },
    { label: t('nav.gramSureIssues'), path: '/citizen/community', icon: <ThumbsUp className="w-5 h-5" /> },
    { label: t('nav.trackComplaint'), path: '/citizen/track', icon: <Search className="w-5 h-5" /> },
    { label: t('nav.notifications'), path: '/citizen/notifications', icon: <Bell className="w-5 h-5" /> },
    { label: t('nav.profileSettings'), path: '/citizen/profile', icon: <User className="w-5 h-5" /> },
  ];

  const staffNavItems = [
    { label: t('nav.fieldInspections'), path: '/staff/inspections', icon: <ClipboardCheck className="w-5 h-5" /> },
    { label: t('nav.communityPortal'), path: '/citizen/community', icon: <ThumbsUp className="w-5 h-5" /> },
    { label: t('nav.profileSettings'), path: '/staff/profile', icon: <User className="w-5 h-5" /> },
  ];

  const adminNavItems = [
    { label: t('nav.dashboard'), path: '/admin/dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
    { label: t('nav.allComplaints'), path: '/admin/complaints', icon: <ClipboardList className="w-5 h-5" /> },
    { label: t('nav.assignWork'), path: '/admin/assignments', icon: <Briefcase className="w-5 h-5" /> },
    { label: t('nav.reportsExport'), path: '/admin/reports', icon: <FileSpreadsheet className="w-5 h-5" /> },
    { label: t('nav.analytics'), path: '/admin/analytics', icon: <BarChart3 className="w-5 h-5" /> },
    { label: t('nav.citizensDirectory'), path: '/admin/users', icon: <Users className="w-5 h-5" /> },
    { label: t('nav.adminProfile'), path: '/admin/profile', icon: <User className="w-5 h-5" /> },
  ];

  const navItems = isAdmin ? adminNavItems : isStaff ? staffNavItems : citizenNavItems;

  // Highlight only the most specific matching item, so '/citizen/complaints/new'
  // activates "Submit Complaint" but not "My Complaints" as well.
  const activePath = navItems
    .map((item) => item.path)
    .filter((path) => location.pathname === path || location.pathname.startsWith(`${path}/`))
    .sort((a, b) => b.length - a.length)[0];

  const handleLogout = () => {
    logout();
    navigate('/login');
    if (onCloseMobile) onCloseMobile();
  };

  return (
    <aside className="w-64 bg-cyber-deep border-r border-cyber-cyan/15 flex flex-col h-full text-slate-300">
      {/* Sidebar Header */}
      <div className="p-5 border-b border-slate-800 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyber-cyan via-cyber-blue to-cyber-purple flex items-center justify-center text-white shadow-cyber-glow flex-shrink-0">
          <Shield className="w-5 h-5" />
        </div>
        <div className="flex flex-col">
          <span className="font-bold text-sm text-white tracking-wide leading-tight">
            {t('app.gramPanchayat')}
          </span>
          <span className="text-[11px] font-semibold text-cyber-cyan">
            {isAdmin ? t('app.adminConsole') : isStaff ? t('app.fieldInspector') : t('app.citizenPortal')}
          </span>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        <div className="px-3 mb-2">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
            {isAdmin ? t('nav.section.admin') : isStaff ? t('nav.section.fieldOps') : t('nav.section.services')}
          </span>
        </div>

        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={onCloseMobile}
            className={() =>
              `flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 group ${
                item.path === activePath
                  ? 'bg-gradient-to-r from-cyber-cyan via-cyber-blue to-cyber-purple text-white shadow-cyber-sm font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-cyber-dark/80'
              }`
            }
          >
            {() => {
              const isActive = item.path === activePath;
              return (
              <>
                <div className="flex items-center gap-3">
                  <span
                    className={`transition-colors ${
                      isActive ? 'text-white' : 'text-slate-400 group-hover:text-cyber-cyan'
                    }`}
                  >
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </div>
                {isActive && <ChevronRight className="w-3.5 h-3.5 opacity-80" />}
              </>
              );
            }}
          </NavLink>
        ))}
      </nav>

      {/* User Info & Logout Footer */}
      <div className="p-3 border-t border-slate-800 bg-cyber-midnight/60">
        <LanguageSwitcher fullWidth className="mb-2" />
        <div className="flex items-center gap-3 p-2 rounded-xl bg-cyber-dark/80 border border-slate-700/60 mb-2">
          <div className="w-9 h-9 rounded-lg bg-cyber-cyan/20 border border-cyber-cyan/40 flex items-center justify-center text-cyber-cyan font-bold text-xs flex-shrink-0">
            {user?.name?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div className="flex flex-col min-w-0 flex-1">
            <span className="text-xs font-bold text-white truncate">{user?.name}</span>
            <span className="text-[10px] text-slate-400 truncate">{user?.email}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-400 hover:text-rose-300 hover:bg-rose-950/40 border border-rose-900/30 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>{t('nav.signOut')}</span>
        </button>
      </div>
    </aside>
  );
};
