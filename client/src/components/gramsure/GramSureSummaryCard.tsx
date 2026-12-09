import React, { useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Eye,
  FileCheck2,
  HelpCircle,
  Home,
  Info,
  MapPin,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { Complaint, GramSureSummary, GramSureVerificationStatus } from '../../types';
import {
  GRAMSURE_THRESHOLDS,
  normalizeVerificationStatus,
  VERIFICATION_STATUS_META,
} from '../../utils/credibility';
import { VerificationStatusBadge } from '../common/CredibilityBadge';

interface GramSureSummaryCardProps {
  complaint: Complaint;
  compact?: boolean;
  showLegendToggle?: boolean;
}

export const GramSureSummaryCard: React.FC<GramSureSummaryCardProps> = ({
  complaint,
  compact = false,
  showLegendToggle = true,
}) => {
  const [legendOpen, setLegendOpen] = useState(false);

  const summary: GramSureSummary = complaint.gramSureSummary || {
    totalResponses: complaint.voteCount ?? 0,
    counts: {
      I_FACE_THIS_TOO: complaint.voteCount ?? 0,
      I_HAVE_SEEN_THIS_ISSUE: 0,
      I_LIVE_NEARBY: 0,
    },
    legacyCount: 0,
    supportingEvidenceCount: complaint.supportingEvidence?.length ?? 0,
    hasOriginalPhoto: Boolean(complaint.imageUrl),
    hasOriginalGps:
      complaint.latitude !== null &&
      complaint.latitude !== undefined &&
      complaint.longitude !== null &&
      complaint.longitude !== undefined,
    hasEvidenceWithGps: false,
    inspectionsCount: complaint.inspections?.length ?? 0,
    latestInspectionStatus: complaint.inspections?.[0]?.status || null,
    latestInspectionFinding: complaint.inspections?.[0]?.finding || null,
    verificationStatus: normalizeVerificationStatus(complaint.verificationStatus),
    verificationLabel: VERIFICATION_STATUS_META[normalizeVerificationStatus(complaint.verificationStatus)].label,
    verificationDescription:
      VERIFICATION_STATUS_META[normalizeVerificationStatus(complaint.verificationStatus)].description,
    officialVerificationOutcome: complaint.officialVerificationOutcome || null,
    thresholds: GRAMSURE_THRESHOLDS,
  };

  const statusKey = normalizeVerificationStatus(
    complaint.verificationStatus || summary.verificationStatus
  );
  const statusMeta = VERIFICATION_STATUS_META[statusKey];

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-card p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-cyber-blue" />
            <h3 className="text-sm font-extrabold text-slate-900">
              GramSure Verification & Corroboration Summary
            </h3>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">{statusMeta.description}</p>
        </div>
        <VerificationStatusBadge verificationStatus={statusKey} size="md" />
      </div>

      {/* Breakdown Grid */}
      <div className={`grid gap-2.5 ${compact ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'}`}>
        <div className="p-3 rounded-xl bg-cyan-50/70 border border-cyan-100">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-cyber-blue">
            <Users className="w-3.5 h-3.5" />
            <span>Face This Too</span>
          </div>
          <div className="text-lg font-extrabold text-slate-900 mt-1">
            {summary.counts.I_FACE_THIS_TOO}
          </div>
        </div>

        <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-100">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-indigo-700">
            <Eye className="w-3.5 h-3.5" />
            <span>Seen Issue</span>
          </div>
          <div className="text-lg font-extrabold text-slate-900 mt-1">
            {summary.counts.I_HAVE_SEEN_THIS_ISSUE}
          </div>
        </div>

        <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-100">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
            <Home className="w-3.5 h-3.5" />
            <span>Live Nearby</span>
          </div>
          <div className="text-lg font-extrabold text-slate-900 mt-1">
            {summary.counts.I_LIVE_NEARBY}
          </div>
        </div>

        <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-100">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-800">
            <FileCheck2 className="w-3.5 h-3.5" />
            <span>Supporting Evidence</span>
          </div>
          <div className="text-lg font-extrabold text-slate-900 mt-1">
            {summary.supportingEvidenceCount}
          </div>
        </div>
      </div>

      {/* Original Submission Indicators */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-medium ${
            summary.hasOriginalPhoto
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-slate-50 text-slate-500 border-slate-200'
          }`}
        >
          <Camera className="w-3.5 h-3.5" />
          {summary.hasOriginalPhoto ? 'Original Photo Attached' : 'No Initial Photo'}
        </span>

        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-medium ${
            summary.hasOriginalGps || summary.hasEvidenceWithGps
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-slate-50 text-slate-500 border-slate-200'
          }`}
        >
          <MapPin className="w-3.5 h-3.5" />
          {summary.hasOriginalGps || summary.hasEvidenceWithGps
            ? 'GPS Coordinates Recorded'
            : 'GPS Optional / Not Recorded'}
        </span>

        {summary.legacyCount > 0 && (
          <span
            title="Preserved community confirmation votes recorded before structured corroboration."
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border bg-slate-100 text-slate-700 border-slate-200 font-medium"
          >
            <Info className="w-3.5 h-3.5" />
            {summary.legacyCount} migrated prior vote{summary.legacyCount === 1 ? '' : 's'}
          </span>
        )}
      </div>

      {/* Principle Note */}
      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] text-slate-600 leading-relaxed flex items-start gap-2">
        <Info className="w-4 h-4 text-cyber-blue flex-shrink-0 mt-0.5" />
        <span>
          <strong className="text-slate-800">Transparency Policy:</strong> Community responses
          measure how many residents experience or observe this issue. Popularity does not
          automatically prove truth, and complaints with zero or few responses are never rejected or
          hidden without official review.
        </span>
      </div>

      {/* Threshold & Label Explanation Accordion */}
      {showLegendToggle && (
        <div className="border-t border-slate-100 pt-2">
          <button
            type="button"
            onClick={() => setLegendOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyber-blue hover:underline"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>How GramSure Verification Thresholds Work</span>
            {legendOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {legendOpen && (
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
              {(Object.keys(VERIFICATION_STATUS_META) as GramSureVerificationStatus[]).map((key) => {
                const m = VERIFICATION_STATUS_META[key];
                return (
                  <div key={key} className={`p-2.5 rounded-xl border ${m.bg} ${m.border}`}>
                    <p className={`font-bold ${m.text}`}>{m.label}</p>
                    <p className="text-slate-700 mt-0.5">{m.description}</p>
                  </div>
                );
              })}
              <div className="sm:col-span-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-600">
                Active thresholds: <strong>{summary.thresholds.corroboratedMinResponses}+</strong>{' '}
                corroborations (or{' '}
                <strong>{summary.thresholds.corroboratedWithEvidenceMinResponses}+</strong> with
                supporting evidence) mark an issue <em>Community Corroborated</em>;{' '}
                <strong>{summary.thresholds.fieldReviewEscalationResponses}+</strong> responses or
                an Admin assignment trigger <em>Field Verification Required</em>.
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
