import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Eye, Home, Loader2, LogIn, Trash2, Users } from 'lucide-react';
import { Complaint, CorroborationResponseType } from '../../types';
import { CORROBORATION_OPTIONS } from '../../utils/credibility';
import { useAuth } from '../../context/AuthContext';

interface CorroborationControlProps {
  complaint: Complaint;
  isSubmitting?: boolean;
  onCorroborate: (responseType: CorroborationResponseType) => Promise<void> | void;
  onWithdraw: () => Promise<void> | void;
}

const OPTION_ICONS: Record<CorroborationResponseType, React.ReactNode> = {
  I_FACE_THIS_TOO: <Users className="w-4 h-4 flex-shrink-0" />,
  I_HAVE_SEEN_THIS_ISSUE: <Eye className="w-4 h-4 flex-shrink-0" />,
  I_LIVE_NEARBY: <Home className="w-4 h-4 flex-shrink-0" />,
};

export const CorroborationControl: React.FC<CorroborationControlProps> = ({
  complaint,
  isSubmitting = false,
  onCorroborate,
  onWithdraw,
}) => {
  const { isAuthenticated, user } = useAuth();
  const isClosed = complaint.status === 'RESOLVED' || complaint.status === 'REJECTED';
  const isOwn = Boolean(complaint.isOwnComplaint || (user && complaint.userId === user.id));
  const isCitizen = user?.role === 'CITIZEN';
  const activeType = complaint.userResponseType || null;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-extrabold text-slate-900">
            Share Community Corroboration
          </h4>
          <p className="text-xs text-slate-500">
            Select one response describing your connection to this civic issue. You can change or
            withdraw it anytime while open.
          </p>
        </div>
        {activeType && (
          <span className="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full bg-cyan-50 text-cyber-blue border border-cyan-200">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Response Recorded
          </span>
        )}
      </div>

      {!isAuthenticated && (
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-600">
            Log in with a verified citizen account to corroborate this complaint or upload photos.
          </p>
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyber-blue text-white text-xs font-bold hover:opacity-95"
          >
            <LogIn className="w-3.5 h-3.5" />
            Sign In to Corroborate
          </Link>
        </div>
      )}

      {isAuthenticated && !isCitizen && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 font-medium">
          Citizen corroboration is restricted to registered citizen accounts. As{' '}
          <span className="font-bold uppercase">{user?.role}</span>, use your official inspection or
          verification workflow instead.
        </div>
      )}

      {isAuthenticated && isCitizen && isOwn && (
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 font-medium">
          You submitted this complaint. Fellow neighbours and residents provide independent
          corroboration here.
        </div>
      )}

      {isClosed && (
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 font-medium">
          Community corroboration is closed because this complaint is already marked{' '}
          <span className="font-bold">{complaint.status}</span>.
        </div>
      )}

      {isAuthenticated && isCitizen && !isOwn && !isClosed && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5" role="group" aria-label="Corroboration choices">
            {CORROBORATION_OPTIONS.map((opt) => {
              const selected = activeType === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => onCorroborate(opt.value)}
                  aria-pressed={selected}
                  className={`text-left p-3 rounded-xl border transition-all flex flex-col gap-1 focus:outline-none focus:ring-2 focus:ring-cyber-cyan ${
                    selected
                      ? 'bg-gradient-to-br from-cyber-cyan/15 to-cyber-blue/10 border-cyber-blue text-slate-900 shadow-sm'
                      : 'bg-slate-50/70 border-slate-200 hover:border-cyber-cyan hover:bg-white text-slate-700'
                  } disabled:opacity-60`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`inline-flex items-center gap-1.5 text-xs font-extrabold ${selected ? 'text-cyber-blue' : 'text-slate-800'}`}>
                      {isSubmitting && selected ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        OPTION_ICONS[opt.value]
                      )}
                      {opt.label}
                    </span>
                    {selected && <CheckCircle2 className="w-4 h-4 text-cyber-blue flex-shrink-0" />}
                  </div>
                  <span className="text-[11px] text-slate-500 leading-snug">{opt.description}</span>
                </button>
              );
            })}
          </div>

          {activeType && (
            <div className="flex justify-end">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onWithdraw}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 border border-rose-200 transition-colors disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Withdraw My Response
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
