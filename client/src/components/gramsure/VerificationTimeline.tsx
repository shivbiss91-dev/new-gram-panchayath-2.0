import React from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  ExternalLink,
  Gavel,
  Image as ImageIcon,
  MapPin,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  FieldInspectionItem,
  InspectionFinding,
  VerificationDecisionItem,
} from '../../types';
import { resolveComplaintImageUrl } from '../../utils/media';
import { useLanguage } from '../../i18n/LanguageContext';

interface VerificationTimelineProps {
  inspections?: FieldInspectionItem[];
  decisions?: VerificationDecisionItem[];
}

// Labels are translation keys, resolved with t() at render.
const FINDING_BADGE: Record<
  InspectionFinding,
  { labelKey: string; classes: string }
> = {
  CONFIRMED: {
    labelKey: 'det.finding.CONFIRMED',
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  PARTIALLY_CONFIRMED: {
    labelKey: 'det.finding.PARTIALLY_CONFIRMED',
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  NOT_FOUND: {
    labelKey: 'det.finding.NOT_FOUND',
    classes: 'bg-rose-50 text-rose-700 border-rose-200',
  },
};

export const VerificationTimeline: React.FC<VerificationTimelineProps> = ({
  inspections = [],
  decisions = [],
}) => {
  const { t } = useLanguage();
  const decisionLabel = (decision: string) =>
    ['OFFICIALLY_VERIFIED', 'REINSPECTION_REQUESTED', 'INCONCLUSIVE'].includes(decision)
      ? t(`det.decision.${decision}`)
      : decision.replace(/_/g, ' ');
  const inspectionStatusLabel = (status: string) =>
    ['ASSIGNED', 'SUBMITTED', 'REVIEWED'].includes(status) ? t(`det.insp.${status}`) : status;
  const hasAny = inspections.length > 0 || decisions.length > 0;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-4 sm:p-5 space-y-4">
      <div className="flex items-center gap-2">
        <ClipboardCheck className="w-4 h-4 text-cyber-blue" />
        <h4 className="text-sm font-extrabold text-slate-900">
          {t('det.vt.title')}
        </h4>
      </div>

      {!hasAny ? (
        <div className="p-5 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-xs text-slate-500 text-center">
          {t('det.vt.empty')}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Official Administrator Decisions */}
          {decisions.length > 0 && (
            <div className="space-y-2.5">
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Gavel className="w-3.5 h-3.5 text-cyber-blue" />
                {t('det.vt.decisions', { count: decisions.length })}
              </h5>
              {decisions.map((d) => {
                const isVerified = d.decision === 'OFFICIALLY_VERIFIED';
                const isReinspect = d.decision === 'REINSPECTION_REQUESTED';
                return (
                  <div
                    key={d.id}
                    className={`p-3.5 rounded-xl border ${
                      isVerified
                        ? 'bg-emerald-50/70 border-emerald-200'
                        : isReinspect
                        ? 'bg-amber-50/70 border-amber-200'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                        {isVerified ? (
                          <ShieldCheck className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <ShieldAlert className="w-4 h-4 text-amber-600" />
                        )}
                        {decisionLabel(d.decision)}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {new Date(d.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 mt-1.5 leading-relaxed">{d.remarks}</p>
                    {d.admin?.name && (
                      <p className="text-[11px] text-slate-500 mt-1.5 font-medium">
                        {t('det.vt.signedBy', { name: d.admin.name })}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Field Inspections */}
          {inspections.length > 0 && (
            <div className="space-y-2.5">
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-cyber-blue" />
                {t('det.vt.inspections', { count: inspections.length })}
              </h5>
              {inspections.map((ins) => {
                const photoSrc = resolveComplaintImageUrl(ins.photoUrl);
                const findingMeta = ins.finding ? FINDING_BADGE[ins.finding] : null;
                return (
                  <div
                    key={ins.id}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-extrabold text-slate-900">
                          {t('det.vt.inspector', { name: ins.staff?.name || t('det.vt.assignedStaff') })}
                        </p>
                        {ins.staff?.department && (
                          <p className="text-[11px] text-slate-500">{ins.staff.department}</p>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-slate-200/80 text-slate-700">
                          {inspectionStatusLabel(ins.status)}
                        </span>
                        {findingMeta && (
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${findingMeta.classes}`}
                          >
                            {t(findingMeta.labelKey)}
                          </span>
                        )}
                      </div>
                    </div>

                    {ins.assignmentNotes && (
                      <p className="text-[11px] text-slate-600 bg-white px-2.5 py-2 rounded-lg border border-slate-200/80">
                        <span className="font-bold text-slate-700">{t('det.vt.instruction')} </span>
                        {ins.assignmentNotes}
                      </p>
                    )}

                    {ins.inspectionNotes && (
                      <p className="text-xs text-slate-800 bg-white px-3 py-2.5 rounded-lg border border-slate-200">
                        <span className="font-bold block text-[11px] text-cyber-blue mb-0.5">
                          {t('det.vt.findingNotes')}
                        </span>
                        {ins.inspectionNotes}
                      </p>
                    )}

                    {photoSrc && (
                      <a
                        href={photoSrc}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 p-2 rounded-xl bg-white border border-slate-200 hover:border-cyber-cyan transition-colors"
                      >
                        <img
                          src={photoSrc}
                          alt={t('det.vt.photoAlt')}
                          className="w-16 h-16 rounded-lg object-cover bg-slate-100"
                        />
                        <div className="text-xs">
                          <span className="font-bold text-slate-800 flex items-center gap-1">
                            <ImageIcon className="w-3.5 h-3.5 text-cyber-blue" />
                            {t('det.vt.photo')}
                          </span>
                          <span className="text-[11px] text-slate-500">{t('det.vt.openFull')}</span>
                        </div>
                      </a>
                    )}

                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 pt-1">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {t('det.vt.assigned', { date: new Date(ins.assignedAt).toLocaleString() })}
                      </span>
                      {ins.inspectedAt && (
                        <span>• {t('det.vt.inspected', { date: new Date(ins.inspectedAt).toLocaleString() })}</span>
                      )}
                      {ins.latitude !== null &&
                        ins.latitude !== undefined &&
                        ins.longitude !== null &&
                        ins.longitude !== undefined && (
                          <a
                            href={`https://www.google.com/maps?q=${ins.latitude},${ins.longitude}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-cyber-blue font-semibold hover:underline"
                          >
                            <MapPin className="w-3 h-3" />
                            GPS <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
