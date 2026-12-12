import React, { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  ExternalLink,
  Image as ImageIcon,
  MapPin,
  RotateCcw,
  ShieldCheck,
  User,
} from 'lucide-react';
import { publicApi, complaintApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Complaint, CorroborationResponseType } from '../../types';
import { resolveComplaintImageUrl } from '../../utils/media';
import { Button } from '../../components/common/Button';
import { StatusBadge } from '../../components/common/StatusBadge';
import { PriorityBadge } from '../../components/common/PriorityBadge';
import { CategoryBadge } from '../../components/common/CategoryBadge';
import { VerificationStatusBadge } from '../../components/common/CredibilityBadge';
import { DetailSkeleton } from '../../components/common/SkeletonLoader';
import { GramSureSummaryCard } from '../../components/gramsure/GramSureSummaryCard';
import { CorroborationControl } from '../../components/gramsure/CorroborationControl';
import { SupportingEvidenceSection } from '../../components/gramsure/SupportingEvidenceSection';
import { VerificationTimeline } from '../../components/gramsure/VerificationTimeline';
import { useLanguage } from '../../i18n/LanguageContext';

export const CommunityComplaintDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { success, error: toastError } = useToast();
  const { t } = useLanguage();

  const isInsideCitizenPortal = location.pathname.startsWith('/citizen');
  const backUrl = isInsideCitizenPortal ? '/citizen/community' : '/community';

  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSubmittingCorr, setIsSubmittingCorr] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await publicApi.getCommunityComplaintById(id);
      if (res.success && res.data) {
        setComplaint(res.data);
      } else {
        setError(res.message || t('det.cd.loadFailed'));
      }
    } catch (err: any) {
      setError(err.message || t('det.cd.loadFailed'));
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleCorroborate = async (responseType: CorroborationResponseType) => {
    if (!complaint) return;
    if (!isAuthenticated || !user) {
      navigate('/login', { state: { from: location } });
      return;
    }
    setIsSubmittingCorr(true);
    try {
      const res = await complaintApi.corroborate(complaint.id, responseType);
      if (res.success && res.data) {
        success(res.message || t('det.cd.corrUpdated'));
        setComplaint((prev) =>
          prev
            ? {
                ...prev,
                voteCount: res.data!.voteCount,
                userHasVoted: res.data!.voted,
                userResponseType: res.data!.userResponseType,
                verificationStatus: res.data!.verificationStatus,
                gramSureSummary: res.data!.gramSureSummary,
                credibility: res.data!.credibility,
              }
            : prev
        );
      }
    } catch (err: any) {
      toastError(err.message || t('det.cd.corrFailed'));
    } finally {
      setIsSubmittingCorr(false);
    }
  };

  const handleWithdraw = async () => {
    if (!complaint) return;
    setIsSubmittingCorr(true);
    try {
      const res = await complaintApi.withdrawCorroboration(complaint.id);
      if (res.success && res.data) {
        success(res.message || t('det.cd.withdrawn'));
        setComplaint((prev) =>
          prev
            ? {
                ...prev,
                voteCount: res.data!.voteCount,
                userHasVoted: false,
                userResponseType: null,
                verificationStatus: res.data!.verificationStatus,
                gramSureSummary: res.data!.gramSureSummary,
                credibility: res.data!.credibility,
              }
            : prev
        );
      }
    } catch (err: any) {
      toastError(err.message || t('det.cd.withdrawFailed'));
    } finally {
      setIsSubmittingCorr(false);
    }
  };

  const handleAddEvidence = async (formData: FormData) => {
    if (!complaint) return;
    const res = await complaintApi.submitEvidence(complaint.id, formData);
    if (res.success && res.data) {
      success(t('det.cd.evUploaded'));
      await loadDetail();
    }
  };

  const handleDeleteEvidence = async (evidenceId: string) => {
    if (!complaint) return;
    try {
      await complaintApi.deleteEvidence(complaint.id, evidenceId);
      success(t('det.cd.evRemoved'));
      await loadDetail();
    } catch (err: any) {
      toastError(err.message || t('det.cd.evDeleteFailed'));
    }
  };

  if (isLoading) {
    return (
      <div className={isInsideCitizenPortal ? '' : 'max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8'}>
        <DetailSkeleton />
      </div>
    );
  }

  if (error || !complaint) {
    return (
      <div className={isInsideCitizenPortal ? 'space-y-4' : 'max-w-4xl mx-auto px-4 py-12 space-y-4'}>
        <Link to={backUrl} className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-cyber-blue">
          <ArrowLeft className="w-4 h-4" /> {t('det.cd.backBoard')}
        </Link>
        <div className="p-6 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 space-y-3">
          <h2 className="text-base font-extrabold">{t('det.cd.errTitle')}</h2>
          <p className="text-xs">{error || t('det.err.notFound')}</p>
          <Button size="sm" variant="outline" onClick={loadDetail} leftIcon={<RotateCcw className="w-3.5 h-3.5" />}>
            {t('det.retry')}
          </Button>
        </div>
      </div>
    );
  }

  const originalPhotoUrl = resolveComplaintImageUrl(complaint.imageUrl);
  const hasGps =
    complaint.latitude !== null &&
    complaint.latitude !== undefined &&
    complaint.longitude !== null &&
    complaint.longitude !== undefined;

  return (
    <div className={isInsideCitizenPortal ? 'space-y-6' : 'max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6'}>
      {/* Breadcrumb & Top Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={backUrl}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-cyber-blue"
        >
          <ArrowLeft className="w-4 h-4" />
          {t('det.cd.backBoardFull')}
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`${isInsideCitizenPortal ? '/citizen/track' : '/track'}?id=${complaint.complaintNumber}`}
            className="text-xs font-bold text-cyber-blue hover:underline px-3 py-1.5 rounded-xl bg-cyan-50 border border-cyan-100"
          >
            {t('det.cd.track', { id: complaint.complaintNumber })}
          </Link>
          {user?.role === 'ADMIN' && (
            <Link to={`/admin/complaints/${complaint.id}`}>
              <Button size="sm" variant="primary" leftIcon={<ShieldCheck className="w-3.5 h-3.5" />}>
                {t('det.cd.openAdmin')}
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Main Header Card */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-card p-5 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs font-extrabold text-cyber-blue bg-cyan-50 px-2.5 py-1 rounded-xl border border-cyan-100">
            {complaint.complaintNumber}
          </span>
          <StatusBadge status={complaint.status} size="md" />
          <PriorityBadge priority={complaint.priority} size="md" />
          <VerificationStatusBadge verificationStatus={complaint.verificationStatus} size="md" />
        </div>

        <div>
          <CategoryBadge category={complaint.category} size="sm" />
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-2">
            {complaint.title}
          </h1>
          <p className="text-sm text-slate-700 mt-2 leading-relaxed whitespace-pre-line">
            {complaint.description}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100 text-xs text-slate-600">
          <div className="flex items-start gap-2">
            <MapPin className="w-4 h-4 text-cyber-blue flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-slate-800 block">{t('det.cd.wardLocation')}</span>
              <span>{complaint.location}</span>
              {hasGps && (
                <a
                  href={`https://www.google.com/maps?q=${complaint.latitude},${complaint.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-cyber-blue font-semibold hover:underline mt-0.5"
                >
                  {t('det.cd.openMaps')} <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>

          <div className="flex items-start gap-2">
            <Calendar className="w-4 h-4 text-cyber-blue flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-slate-800 block">{t('det.submittedOn')}</span>
              <span>{new Date(complaint.submittedAt).toLocaleString()}</span>
            </div>
          </div>

          <div className="flex items-start gap-2">
            <User className="w-4 h-4 text-cyber-blue flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-slate-800 block">{t('det.cd.reportedBy')}</span>
              <span>{complaint.user?.name || t('det.cd.registeredCitizen')}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Original Photo Evidence (if provided) */}
      {originalPhotoUrl && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-cyber-blue" />
              {t('det.cd.origPhoto')}
            </h3>
            <a
              href={originalPhotoUrl}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-bold text-cyber-blue hover:underline inline-flex items-center gap-1"
            >
              {t('det.cd.viewFull')} <ExternalLink className="w-3 h-3" />
            </a>
          </div>
          <div className="rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 max-h-96 flex items-center justify-center">
            <img
              src={originalPhotoUrl}
              alt={complaint.title}
              className="w-full max-h-96 object-contain"
            />
          </div>
        </div>
      )}

      {/* Structured Corroboration Summary + Action */}
      <GramSureSummaryCard complaint={complaint} />

      <CorroborationControl
        complaint={complaint}
        isSubmitting={isSubmittingCorr}
        onCorroborate={handleCorroborate}
        onWithdraw={handleWithdraw}
      />

      {/* Community Supporting Evidence Gallery & Form */}
      <SupportingEvidenceSection
        complaintStatus={complaint.status}
        evidence={complaint.supportingEvidence || []}
        canAddEvidence={user?.role === 'CITIZEN'}
        onAddEvidence={handleAddEvidence}
        onDeleteEvidence={handleDeleteEvidence}
      />

      {/* Inspection & Official Verification Timeline */}
      <VerificationTimeline
        inspections={complaint.inspections || []}
        decisions={complaint.verificationDecisions || []}
      />
    </div>
  );
};
