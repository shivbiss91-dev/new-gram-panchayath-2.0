import React, { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Image as ImageIcon,
  Info,
  Loader2,
  MapPin,
  Navigation,
  RotateCcw,
  Send,
} from 'lucide-react';
import { staffApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { FieldInspectionItem, InspectionFinding } from '../../types';
import { resolveComplaintImageUrl } from '../../utils/media';
import { Button } from '../../components/common/Button';
import { StatusBadge } from '../../components/common/StatusBadge';
import { CategoryBadge } from '../../components/common/CategoryBadge';
import { VerificationStatusBadge } from '../../components/common/CredibilityBadge';
import { FileUpload } from '../../components/common/FileUpload';
import { EmptyState } from '../../components/common/EmptyState';
import { TableSkeleton } from '../../components/common/SkeletonLoader';
import { SupportingEvidenceSection } from '../../components/gramsure/SupportingEvidenceSection';
import { useLanguage } from '../../i18n/LanguageContext';

// Values are sent to the API as-is; labels and hints are translated at render.
const FINDING_OPTIONS: InspectionFinding[] = ['CONFIRMED', 'PARTIALLY_CONFIRMED', 'NOT_FOUND'];

const getDefaultDateTime = () => {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 16);
};

export const StaffInspectionsPage: React.FC = () => {
  const { lang, t } = useLanguage();

  const findingLabel = (value: string) =>
    (FINDING_OPTIONS as string[]).includes(value)
      ? t(`amisc.insp.finding.${value}.label`)
      : value.replace(/_/g, ' ');
  const inspectionStatusLabel = (value: string) =>
    ['ASSIGNED', 'SUBMITTED', 'REVIEWED'].includes(value) ? t(`det.insp.${value}`) : value;
  const { success, error: toastError } = useToast();

  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ASSIGNED' | 'SUBMITTED' | 'REVIEWED'>('ALL');
  const [inspections, setInspections] = useState<FieldInspectionItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);

  // Finding form state for active inspection
  const [finding, setFinding] = useState<InspectionFinding>('CONFIRMED');
  const [notes, setNotes] = useState('');
  const [inspectedAt, setInspectedAt] = useState(getDefaultDateTime());
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [locating, setLocating] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadInspections = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await staffApi.getInspections({
        status: statusFilter === 'ALL' ? undefined : statusFilter,
      });
      if (res.success && res.data) {
        setInspections(res.data);
      } else {
        setError(res.message || t('amisc.insp.err.load'));
      }
    } catch (err: any) {
      setError(err.message || t('amisc.insp.err.fetch'));
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, t]);

  useEffect(() => {
    loadInspections();
  }, [loadInspections]);

  const openInspectionForm = (ins: FieldInspectionItem) => {
    setActiveId(ins.id);
    setFinding(ins.finding || 'CONFIRMED');
    setNotes(ins.inspectionNotes || '');
    setInspectedAt(
      ins.inspectedAt
        ? new Date(new Date(ins.inspectedAt).getTime() - new Date().getTimezoneOffset() * 60000)
            .toISOString()
            .slice(0, 16)
        : getDefaultDateTime()
    );
    setLatitude(ins.latitude !== null && ins.latitude !== undefined ? String(ins.latitude) : '');
    setLongitude(ins.longitude !== null && ins.longitude !== undefined ? String(ins.longitude) : '');
    setPhotoFile(null);
  };

  const handleCaptureGps = () => {
    if (!navigator.geolocation) {
      toastError(t('amisc.insp.gpsUnavailable'));
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude.toFixed(6));
        setLongitude(pos.coords.longitude.toFixed(6));
        setLocating(false);
      },
      () => {
        toastError(t('amisc.insp.gpsFailed'));
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSubmitFinding = async (e: React.FormEvent, inspectionId: string) => {
    e.preventDefault();
    if (notes.trim().length < 5) {
      toastError(t('amisc.insp.notesTooShort'));
      return;
    }

    const formData = new FormData();
    formData.append('finding', finding);
    formData.append('inspectionNotes', notes.trim());
    if (inspectedAt) formData.append('inspectedAt', new Date(inspectedAt).toISOString());
    if (latitude.trim() && longitude.trim()) {
      formData.append('latitude', latitude.trim());
      formData.append('longitude', longitude.trim());
    }
    if (photoFile) {
      formData.append('image', photoFile);
    }

    setSubmitting(true);
    try {
      const res = await staffApi.submitFinding(inspectionId, formData);
      if (res.success) {
        success(res.message || t('amisc.insp.submitted'));
        setActiveId(null);
        await loadInspections();
      }
    } catch (err: any) {
      toastError(err.message || t('amisc.insp.submitFailed'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-3xl bg-gradient-to-r from-cyber-deep via-cyber-dark to-slate-900 text-white p-6 sm:p-7 border border-cyber-cyan/20 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyber-cyan/15 text-cyber-cyan text-xs font-bold border border-cyber-cyan/30">
            <ClipboardCheck className="w-3.5 h-3.5" />
            <span>{t('amisc.insp.badge')}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-white">
            {t('amisc.insp.title')}
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl">
            {t('amisc.insp.subtitle')}
          </p>
        </div>

        <Button
          size="sm"
          variant="secondary"
          onClick={loadInspections}
          leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
        >
          {t('amisc.insp.refresh')}
        </Button>
      </div>

      {/* Role Governance Notice */}
      <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
        <p>
          <strong>{t('amisc.insp.noticeTitle')}</strong> {t('amisc.insp.noticeBody')}
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {(['ALL', 'ASSIGNED', 'SUBMITTED', 'REVIEWED'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setStatusFilter(tab)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all ${
              statusFilter === tab
                ? 'bg-cyber-blue text-white border-cyber-blue shadow-sm'
                : 'bg-white text-slate-600 border-slate-200 hover:border-cyber-cyan'
            }`}
          >
            {t(`amisc.insp.tab.${tab}`)}
          </button>
        ))}
      </div>

      {/* Content */}
      {isLoading ? (
        <TableSkeleton rows={4} />
      ) : error ? (
        <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 space-y-2">
          <p className="text-sm font-bold">{t('amisc.insp.loadFailedTitle')}</p>
          <p className="text-xs">{error}</p>
        </div>
      ) : inspections.length === 0 ? (
        <EmptyState
          title={t('amisc.insp.emptyTitle')}
          description={t('amisc.insp.emptyDesc')}
        />
      ) : (
        <div className="space-y-5">
          {inspections.map((ins) => {
            const c = ins.complaint;
            const complaintPhoto = resolveComplaintImageUrl(c?.imageUrl);
            const inspectionPhoto = resolveComplaintImageUrl(ins.photoUrl);
            const isExpanded = activeId === ins.id;
            const mapsHref =
              c?.latitude !== null && c?.latitude !== undefined && c?.longitude !== null && c?.longitude !== undefined
                ? `https://www.google.com/maps?q=${c.latitude},${c.longitude}`
                : c?.location
                ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.location)}`
                : null;

            return (
              <div
                key={ins.id}
                className="bg-white rounded-3xl border border-slate-200 shadow-card p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {c?.complaintNumber && (
                        <span className="font-mono text-xs font-extrabold text-cyber-blue bg-cyan-50 px-2.5 py-0.5 rounded-lg border border-cyan-100">
                          {c.complaintNumber}
                        </span>
                      )}
                      {c?.status && <StatusBadge status={c.status} size="sm" />}
                      {c?.verificationStatus && (
                        <VerificationStatusBadge verificationStatus={c.verificationStatus} size="sm" />
                      )}
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                          ins.status === 'ASSIGNED'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : ins.status === 'SUBMITTED'
                            ? 'bg-cyan-50 text-cyber-blue border-cyan-200'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}
                      >
                        {t('amisc.insp.statusLabel', { status: inspectionStatusLabel(ins.status) })}
                      </span>
                    </div>

                    <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                      {c?.title || t('amisc.insp.defaultTitle')}
                    </h2>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                      {c?.category && <CategoryBadge category={c.category} size="sm" />}
                      {c?.location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          {c.location}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {t('amisc.insp.assignedOn', { date: new Date(ins.assignedAt).toLocaleString(`${lang}-IN`) })}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {mapsHref && (
                      <a
                        href={mapsHref}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-50 text-cyber-blue border border-cyan-200 text-xs font-bold hover:bg-cyan-100"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        {t('amisc.insp.navigate')}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}

                    {ins.status !== 'REVIEWED' && (
                      <Button
                        size="sm"
                        variant={isExpanded ? 'ghost' : 'primary'}
                        onClick={() => (isExpanded ? setActiveId(null) : openInspectionForm(ins))}
                      >
                        {isExpanded
                          ? t('amisc.insp.closeForm')
                          : ins.status === 'SUBMITTED'
                          ? t('amisc.insp.updateFinding')
                          : t('amisc.insp.submitFindings')}
                      </Button>
                    )}
                  </div>
                </div>

                {/* Complaint Details & Admin Assignment Instructions */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  <div className="lg:col-span-2 space-y-3 text-xs text-slate-700">
                    {c?.description && (
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                        <span className="font-bold text-slate-900 block mb-1">
                          {t('amisc.insp.summary')}
                        </span>
                        <p className="leading-relaxed">{c.description}</p>
                      </div>
                    )}

                    {ins.assignmentNotes && (
                      <div className="p-3.5 rounded-xl bg-cyan-50/70 border border-cyan-200">
                        <span className="font-bold text-cyber-blue block mb-1">
                          {t('amisc.insp.brief')}
                        </span>
                        <p>{ins.assignmentNotes}</p>
                      </div>
                    )}

                    {ins.finding && (
                      <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-extrabold text-emerald-800 flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4" />
                            {t('amisc.insp.recordedFinding', { finding: findingLabel(ins.finding) })}
                          </span>
                          {ins.inspectedAt && (
                            <span className="text-[11px] text-emerald-700">
                              {new Date(ins.inspectedAt).toLocaleString(`${lang}-IN`)}
                            </span>
                          )}
                        </div>
                        {ins.inspectionNotes && <p className="text-slate-800">{ins.inspectionNotes}</p>}
                      </div>
                    )}
                  </div>

                  {/* Visual Proof Previews */}
                  <div className="space-y-2.5">
                    {complaintPhoto && (
                      <a
                        href={complaintPhoto}
                        target="_blank"
                        rel="noreferrer"
                        className="block rounded-xl overflow-hidden border border-slate-200 bg-slate-50"
                      >
                        <img
                          src={complaintPhoto}
                          alt={t('amisc.insp.originalPhotoAlt')}
                          className="w-full h-32 object-cover"
                        />
                        <div className="px-3 py-1.5 text-[11px] font-bold text-slate-700 flex items-center gap-1">
                          <ImageIcon className="w-3.5 h-3.5 text-cyber-blue" />
                          {t('amisc.insp.originalPhoto')}
                        </div>
                      </a>
                    )}

                    {inspectionPhoto && (
                      <a
                        href={inspectionPhoto}
                        target="_blank"
                        rel="noreferrer"
                        className="block rounded-xl overflow-hidden border border-emerald-200 bg-emerald-50/40"
                      >
                        <img
                          src={inspectionPhoto}
                          alt={t('amisc.insp.fieldPhotoAlt')}
                          className="w-full h-32 object-cover"
                        />
                        <div className="px-3 py-1.5 text-[11px] font-bold text-emerald-800 flex items-center gap-1">
                          <ImageIcon className="w-3.5 h-3.5" />
                          {t('amisc.insp.fieldPhoto')}
                        </div>
                      </a>
                    )}
                  </div>
                </div>

                {/* Citizen Supporting Evidence Preview */}
                {c?.supportingEvidence && c.supportingEvidence.length > 0 && (
                  <SupportingEvidenceSection
                    complaintStatus={c.status}
                    evidence={c.supportingEvidence}
                    canAddEvidence={false}
                  />
                )}

                {/* Inline Field Findings Submission Form */}
                {isExpanded && (
                  <form
                    onSubmit={(e) => handleSubmitFinding(e, ins.id)}
                    className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-cyber-cyan/30 space-y-4"
                  >
                    <h3 className="text-sm font-extrabold text-slate-900">
                      {t('amisc.insp.formTitle')}
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {FINDING_OPTIONS.map((opt) => {
                        const selected = finding === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setFinding(opt)}
                            className={`text-left p-3 rounded-xl border transition-all ${
                              selected
                                ? 'bg-white border-cyber-blue ring-2 ring-cyber-cyan/40 shadow-sm'
                                : 'bg-white/70 border-slate-200 hover:border-cyber-cyan'
                            }`}
                          >
                            <span className="text-xs font-extrabold text-slate-900 block">
                              {t(`amisc.insp.finding.${opt}.label`)}
                            </span>
                            <span className="text-[11px] text-slate-500 mt-0.5 block">
                              {t(`amisc.insp.finding.${opt}.hint`)}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        {t('amisc.insp.notesLabel')}
                      </label>
                      <textarea
                        required
                        rows={3}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder={t('amisc.insp.notesPlaceholder')}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                          {t('amisc.insp.dateLabel')}
                        </label>
                        <input
                          type="datetime-local"
                          required
                          value={inspectedAt}
                          onChange={(e) => setInspectedAt(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-bold text-slate-700">
                            {t('amisc.insp.gpsLabel')}
                          </label>
                          <button
                            type="button"
                            onClick={handleCaptureGps}
                            disabled={locating}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-cyber-blue hover:underline"
                          >
                            {locating ? <Loader2 className="w-3 h-3 animate-spin" /> : <MapPin className="w-3 h-3" />}
                            {t('amisc.insp.captureGps')}
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="number"
                            step="any"
                            value={latitude}
                            onChange={(e) => setLatitude(e.target.value)}
                            placeholder={t('amisc.insp.lat')}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                          />
                          <input
                            type="number"
                            step="any"
                            value={longitude}
                            onChange={(e) => setLongitude(e.target.value)}
                            placeholder={t('amisc.insp.lng')}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        {t('amisc.insp.photoLabel')}
                      </label>
                      <FileUpload selectedFile={photoFile} onFileSelect={setPhotoFile} />
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                      <Button type="button" variant="ghost" size="sm" onClick={() => setActiveId(null)}>
                        {t('action.cancel')}
                      </Button>
                      <Button
                        type="submit"
                        size="sm"
                        isLoading={submitting}
                        leftIcon={<Send className="w-3.5 h-3.5" />}
                      >
                        {t('amisc.insp.submitBtn')}
                      </Button>
                    </div>
                  </form>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
