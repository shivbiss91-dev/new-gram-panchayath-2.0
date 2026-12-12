import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import { adminApi, complaintApi } from '../../services/api';
import {
  Complaint,
  ComplaintPriority,
  ComplaintStatus,
  OfficialVerificationDecisionType,
  StaffMemberSummary,
} from '../../types';
import { useToast } from '../../context/ToastContext';
import { useLanguage } from '../../i18n/LanguageContext';
import { resolveComplaintImageUrl } from '../../utils/media';
import {
  ArrowLeft,
  MapPin,
  Calendar,
  User,
  Clock,
  AlertTriangle,
  Briefcase,
  Star,
  Edit3,
  Image as ImageIcon,
  ExternalLink,
  RefreshCw,
  CheckCircle2,
  RotateCcw,
  Flag,
  ClipboardCheck,
  Gavel,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '../../components/common/Button';
import { StatusBadge } from '../../components/common/StatusBadge';
import { PriorityBadge, normalizePriority } from '../../components/common/PriorityBadge';
import { CategoryBadge } from '../../components/common/CategoryBadge';
import { VerificationStatusBadge } from '../../components/common/CredibilityBadge';
import { Timeline } from '../../components/common/Timeline';
import { DetailSkeleton } from '../../components/common/SkeletonLoader';
import { ConfirmationDialog } from '../../components/common/ConfirmationDialog';
import { GramSureSummaryCard } from '../../components/gramsure/GramSureSummaryCard';
import { SupportingEvidenceSection } from '../../components/gramsure/SupportingEvidenceSection';
import { VerificationTimeline } from '../../components/gramsure/VerificationTimeline';

const DEPARTMENTS = [
  'Road Maintenance',
  'Water Supply',
  'Sanitation',
  'Street Lighting',
  'Waste Management',
  'Public Facilities',
  'Administration',
];

const DEFAULT_STAFF: Record<string, string> = {
  'Road Maintenance': 'Mahesh Jadhav (Junior Engineer)',
  'Water Supply': 'Kishore Bhende (Water Works Supervisor)',
  Sanitation: 'Deepak Kale (Sanitation Inspector)',
  'Street Lighting': 'Suresh Patil (Electrical Line Worker)',
  'Waste Management': 'Santosh Gaikwad (Sanitation Supervisor)',
  'Public Facilities': 'Ganesh More (Civil Supervisor)',
  Administration: 'Rajesh Shinde (Officer)',
};

// Suggest the responsible department from the complaint category.
const CATEGORY_TO_DEPARTMENT: Record<string, string> = {
  'Road Issues': 'Road Maintenance',
  'Street Light Problems': 'Street Lighting',
  'Water Supply Issues': 'Water Supply',
  'Drainage & Sanitation': 'Sanitation',
  'Waste Management': 'Waste Management',
  'Public Facilities': 'Public Facilities',
  Other: 'Administration',
};

// Option label keys are translated at render time.
const ALLOWED_STATUSES: { labelKey: string; value: ComplaintStatus }[] = [
  { labelKey: 'adet.st.submittedNew', value: 'SUBMITTED' },
  { labelKey: 'status.UNDER_REVIEW', value: 'UNDER_REVIEW' },
  { labelKey: 'status.ASSIGNED', value: 'ASSIGNED' },
  { labelKey: 'status.IN_PROGRESS', value: 'IN_PROGRESS' },
  { labelKey: 'status.RESOLVED', value: 'RESOLVED' },
  { labelKey: 'status.REJECTED', value: 'REJECTED' },
];

const VALID_TRANSITIONS: Record<ComplaintStatus, ComplaintStatus[]> = {
  SUBMITTED: ['UNDER_REVIEW', 'ASSIGNED', 'IN_PROGRESS', 'REJECTED'],
  UNDER_REVIEW: ['ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'REJECTED'],
  ASSIGNED: ['UNDER_REVIEW', 'IN_PROGRESS', 'RESOLVED', 'REJECTED'],
  IN_PROGRESS: ['ASSIGNED', 'RESOLVED', 'REJECTED'],
  RESOLVED: ['UNDER_REVIEW', 'IN_PROGRESS'],
  REJECTED: ['UNDER_REVIEW', 'SUBMITTED'],
};

function isValidStatusTransition(current: ComplaintStatus, target: ComplaintStatus): boolean {
  if (current === target) return true;
  return VALID_TRANSITIONS[current]?.includes(target) ?? false;
}

// Labels come from 'priority.<VALUE>', hints from 'adet.prio.hint.<VALUE>'.
const PRIORITY_OPTIONS: ComplaintPriority[] = ['HIGH', 'MEDIUM', 'LOW'];

const DECISION_OPTIONS: { labelKey: string; value: OfficialVerificationDecisionType }[] = [
  { labelKey: 'det.decision.OFFICIALLY_VERIFIED', value: 'OFFICIALLY_VERIFIED' },
  { labelKey: 'adet.ver.reinspection', value: 'REINSPECTION_REQUESTED' },
  { labelKey: 'det.decision.INCONCLUSIVE', value: 'INCONCLUSIVE' },
];

export const AdminComplaintDetail: React.FC = () => {
  const { t, tValue } = useLanguage();
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const { success, error: toastError } = useToast();

  const backTarget = (location.state as { from?: string } | null)?.from || '/admin/complaints';

  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [imageLoadError, setImageLoadError] = useState(false);

  // Priority update state
  const [newPriority, setNewPriority] = useState<ComplaintPriority>('MEDIUM');
  const [priorityRemarks, setPriorityRemarks] = useState('');
  const [isUpdatingPriority, setIsUpdatingPriority] = useState(false);

  // Status Update Modal / Form State
  const [newStatus, setNewStatus] = useState<ComplaintStatus>('IN_PROGRESS');
  const [statusRemarks, setStatusRemarks] = useState('');
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);

  // Assignment Modal / Form State
  const [assignDept, setAssignDept] = useState('Road Maintenance');
  const [assignStaff, setAssignStaff] = useState(DEFAULT_STAFF['Road Maintenance'] || '');
  const [assignPriority, setAssignPriority] = useState<ComplaintPriority>('MEDIUM');
  const [assignRemarks, setAssignRemarks] = useState('');
  const [isAssigning, setIsAssigning] = useState(false);
  const [assignModalOpen, setAssignModalOpen] = useState(false);

  // GramSure Inspection & Verification State
  const [staffList, setStaffList] = useState<StaffMemberSummary[]>([]);
  const [inspectionStaffId, setInspectionStaffId] = useState('');
  const [inspectionNotes, setInspectionNotes] = useState('');
  const [isAssigningInspection, setIsAssigningInspection] = useState(false);

  const [verificationDecision, setVerificationDecision] =
    useState<OfficialVerificationDecisionType>('OFFICIALLY_VERIFIED');
  const [verificationRemarks, setVerificationRemarks] = useState('');
  const [linkedInspectionId, setLinkedInspectionId] = useState('');
  const [isSubmittingVerification, setIsSubmittingVerification] = useState(false);

  const fetchComplaint = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    setLoadError(null);
    setImageLoadError(false);
    try {
      const [res, staffRes] = await Promise.all([
        adminApi.getComplaintById(id),
        adminApi.getStaff().catch(() => ({ success: false, data: [] as StaffMemberSummary[] })),
      ]);

      if (staffRes.success && staffRes.data) {
        setStaffList(staffRes.data);
        if (!inspectionStaffId && staffRes.data.length > 0) {
          const preferred = staffRes.data.find((s) => s.role === 'STAFF') || staffRes.data[0];
          setInspectionStaffId(preferred.id);
        }
      }

      if (res.success && res.data) {
        const record = res.data;
        const normalizedP = normalizePriority(record.priority);
        setComplaint({ ...record, priority: normalizedP });
        setNewPriority(normalizedP);
        setAssignPriority(normalizedP);
        setNewStatus(record.status);

        const submittedInspection = record.inspections?.find((ins) => ins.status === 'SUBMITTED');
        if (submittedInspection) {
          setLinkedInspectionId(submittedInspection.id);
        } else {
          setLinkedInspectionId('');
        }

        if (record.assignedDepartment) {
          setAssignDept(record.assignedDepartment);
          setAssignStaff(record.assignedStaff || DEFAULT_STAFF[record.assignedDepartment] || '');
        } else {
          const suggestedDept = CATEGORY_TO_DEPARTMENT[record.category] || 'Administration';
          setAssignDept(suggestedDept);
          setAssignStaff(record.assignedStaff || DEFAULT_STAFF[suggestedDept] || '');
        }
      } else {
        // Fallbacks are stored as translation keys and translated at render.
        setLoadError(res.message || 'adet.err.notFound');
      }
    } catch (err: any) {
      setLoadError(err.message || 'adet.err.loadFailed');
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchComplaint();
  }, [fetchComplaint]);

  const handlePriorityUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaint) return;

    setIsUpdatingPriority(true);
    try {
      const res = await adminApi.updatePriority(complaint.id, {
        priority: newPriority,
        remarks: priorityRemarks.trim() || undefined,
      });
      if (res.success) {
        success(t('adet.t.priorityUpdated', { priority: tValue('priority', newPriority) }));
        setPriorityRemarks('');
        fetchComplaint();
      } else {
        toastError(res.message || t('adet.t.priorityFailed'));
      }
    } catch (err: any) {
      toastError(err.message || t('adet.t.priorityFailed'));
    } finally {
      setIsUpdatingPriority(false);
    }
  };

  const executeStatusTransition = async (target: ComplaintStatus, remarksText: string) => {
    if (!complaint) return;
    setIsUpdatingStatus(true);
    try {
      const res = await adminApi.updateStatus(complaint.id, {
        status: target,
        remarks: remarksText.trim(),
      });
      if (res.success) {
        success(t('adet.t.statusChanged', { status: tValue('status', target) }));
        setStatusRemarks('');
        setConfirmDialogOpen(false);
        fetchComplaint();
      } else {
        toastError(res.message || t('adet.t.statusFailed'));
      }
    } catch (err: any) {
      toastError(err.message || t('adet.t.statusFailed'));
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleStatusUpdate = () => executeStatusTransition(newStatus, statusRemarks);

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaint) return;
    if (!assignStaff.trim()) {
      toastError(t('adet.t.staffRequired'));
      return;
    }

    setIsAssigning(true);
    try {
      const res = await adminApi.assignComplaint(complaint.id, {
        assignedDepartment: assignDept,
        assignedStaff: assignStaff.trim(),
        priority: assignPriority,
        remarks: assignRemarks.trim(),
      });
      if (res.success) {
        success(t('adet.t.assigned', { dept: tValue('dept', assignDept), staff: assignStaff }));
        setAssignModalOpen(false);
        setAssignRemarks('');
        fetchComplaint();
      } else {
        toastError(res.message || t('adet.t.assignFailed'));
      }
    } catch (err: any) {
      toastError(err.message || t('adet.t.assignFailed'));
    } finally {
      setIsAssigning(false);
    }
  };

  const handleAssignInspection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaint) return;
    if (!inspectionStaffId) {
      toastError(t('adet.t.selectInspector'));
      return;
    }

    setIsAssigningInspection(true);
    try {
      const res = await adminApi.assignInspection(complaint.id, {
        staffId: inspectionStaffId,
        assignmentNotes: inspectionNotes.trim() || undefined,
      });
      if (res.success) {
        success(t('adet.t.inspAssigned'));
        setInspectionNotes('');
        fetchComplaint();
      }
    } catch (err: any) {
      toastError(err.message || t('adet.t.inspFailed'));
    } finally {
      setIsAssigningInspection(false);
    }
  };

  const handleOfficialVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaint) return;
    if (verificationRemarks.trim().length < 5) {
      toastError(t('adet.t.remarksRequired'));
      return;
    }

    setIsSubmittingVerification(true);
    try {
      const res = await adminApi.submitOfficialVerification(complaint.id, {
        decision: verificationDecision,
        remarks: verificationRemarks.trim(),
        inspectionId: linkedInspectionId || undefined,
      });
      if (res.success) {
        success(
          t('adet.t.verRecorded', { decision: t(`det.decision.${verificationDecision}`) })
        );
        setVerificationRemarks('');
        fetchComplaint();
      }
    } catch (err: any) {
      toastError(err.message || t('adet.t.verFailed'));
    } finally {
      setIsSubmittingVerification(false);
    }
  };

  const handleDeleteEvidence = async (evidenceId: string) => {
    if (!complaint) return;
    try {
      await complaintApi.deleteEvidence(complaint.id, evidenceId);
      success(t('adet.t.evRemoved'));
      fetchComplaint();
    } catch (err: any) {
      toastError(err.message || t('adet.t.evDeleteFailed'));
    }
  };

  if (isLoading) {
    return <DetailSkeleton />;
  }

  if (loadError || !complaint) {
    return (
      <div className="p-8 text-center bg-white rounded-3xl border border-slate-200 max-w-2xl mx-auto">
        <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-slate-800">{t('adet.err.title')}</h3>
        <p className="text-xs text-slate-500 mt-1 mb-5">
          {loadError
            ? loadError.startsWith('adet.')
              ? t(loadError)
              : loadError
            : t('adet.err.missing')}
        </p>
        <div className="flex items-center justify-center gap-3">
          <Button
            variant="secondary"
            size="sm"
            onClick={fetchComplaint}
            leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
          >
            {t('det.retry')}
          </Button>
          <Link to={backTarget}>
            <Button variant="outline" size="sm">
              {t('adet.backComplaints')}
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const resolvedImageUrl = resolveComplaintImageUrl(complaint.imageUrl);
  const canMoveToReview = complaint.status === 'SUBMITTED';
  const canAssign = complaint.status !== 'RESOLVED' && complaint.status !== 'REJECTED';
  const canMoveInProgress =
    complaint.status === 'SUBMITTED' ||
    complaint.status === 'UNDER_REVIEW' ||
    complaint.status === 'ASSIGNED';
  const canResolve =
    complaint.status === 'UNDER_REVIEW' ||
    complaint.status === 'ASSIGNED' ||
    complaint.status === 'IN_PROGRESS';

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top Navigation & Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={backTarget}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-cyber-blue transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t('adet.backList')}</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {canMoveToReview && (
            <Button
              size="sm"
              variant="outline"
              disabled={isUpdatingStatus}
              onClick={() =>
                executeStatusTransition('UNDER_REVIEW', 'Taken up for administrative review.')
              }
            >
              {t('adet.act.markReview')}
            </Button>
          )}

          {canAssign && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setAssignPriority(normalizePriority(complaint.priority));
                setAssignModalOpen(true);
              }}
              leftIcon={<Briefcase className="w-4 h-4 text-cyber-blue" />}
            >
              {complaint.assignedDepartment ? t('adet.act.reassign') : t('adet.act.assignDept')}
            </Button>
          )}

          {canMoveInProgress && (
            <Button
              size="sm"
              variant="secondary"
              disabled={isUpdatingStatus}
              onClick={() =>
                executeStatusTransition('IN_PROGRESS', 'Field work moved into active progress.')
              }
              leftIcon={<RefreshCw className="w-3.5 h-3.5 text-cyber-cyan" />}
            >
              {t('adet.act.moveProgress')}
            </Button>
          )}

          {canResolve && (
            <Button
              size="sm"
              variant="primary"
              disabled={isUpdatingStatus}
              onClick={() => {
                setNewStatus('RESOLVED');
                setConfirmDialogOpen(true);
              }}
              leftIcon={<CheckCircle2 className="w-4 h-4" />}
            >
              {t('adet.act.markResolved')}
            </Button>
          )}
        </div>
      </div>

      {/* Main Dossier Card */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-card space-y-6">
        {/* Header Bar */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-6">
          <div>
            <div className="flex flex-wrap items-center gap-2.5 mb-2">
              <span className="font-mono text-base font-extrabold text-cyber-blue bg-cyan-50 px-3 py-1 rounded-xl border border-cyan-100">
                {complaint.complaintNumber}
              </span>
              <PriorityBadge priority={complaint.priority} size="md" showPriorityWord />
              <StatusBadge status={complaint.status} size="md" />
              <CategoryBadge category={complaint.category} />
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight mt-2">
              {complaint.title}
            </h1>
          </div>

          <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200/80 text-right min-w-[190px]">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              {t('adet.deptAssigned')}
            </span>
            <span className="text-xs font-bold text-slate-800 block mt-0.5">
              {complaint.assignedDepartment ? (
                tValue('dept', complaint.assignedDepartment)
              ) : (
                <span className="text-amber-600 font-semibold italic">{t('adet.unassigned')}</span>
              )}
            </span>
            {complaint.assignedStaff && (
              <span className="text-[11px] text-slate-500 block">
                {t('adet.staff', { name: complaint.assignedStaff })}
              </span>
            )}
          </div>
        </div>

        {/* Citizen Information Card */}
        <div className="bg-cyber-dark/5 p-4 rounded-2xl border border-cyber-cyan/20 space-y-2">
          <div className="flex items-center justify-between border-b border-cyber-cyan/15 pb-2">
            <span className="text-xs font-bold text-cyber-deep flex items-center gap-1.5">
              <User className="w-4 h-4 text-cyber-blue" />
              {t('adet.cit.title')}
            </span>
            <span className="text-[11px] text-slate-500">{t('adet.cit.registered')}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1">
            <div>
              <span className="text-slate-400 text-[10px] uppercase font-bold block">{t('adet.cit.name')}</span>
              <span className="font-bold text-slate-800">{complaint.user?.name || t('adet.cit.fallback')}</span>
            </div>
            <div>
              <span className="text-slate-400 text-[10px] uppercase font-bold block">{t('adet.cit.mobile')}</span>
              <span className="font-bold text-slate-800">{complaint.user?.mobile || '-'}</span>
            </div>
            <div>
              <span className="text-slate-400 text-[10px] uppercase font-bold block">{t('adet.cit.address')}</span>
              <span className="font-medium text-slate-700 truncate block">
                {complaint.user?.address || '-'}
              </span>
            </div>
          </div>
        </div>

        {/* Location, Dates & Photo Indicator */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs text-slate-600 bg-slate-50/80 p-4 rounded-2xl border border-slate-100">
          <div className="flex items-center gap-2.5">
            <MapPin className="w-4 h-4 text-slate-400 flex-shrink-0" />
            <div>
              <span className="text-[10px] text-slate-400 font-bold uppercase block">{t('adet.f.location')}</span>
              <span className="font-semibold text-slate-800">{complaint.location}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Calendar className="w-4 h-4 text-slate-400 flex-shrink-0" />
            <div>
              <span className="text-[10px] text-slate-400 font-bold uppercase block">{t('adet.f.submittedAt')}</span>
              <span className="font-semibold text-slate-800">
                {new Date(complaint.submittedAt).toLocaleString(undefined, {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Clock className="w-4 h-4 text-slate-400 flex-shrink-0" />
            <div>
              <span className="text-[10px] text-slate-400 font-bold uppercase block">{t('adet.f.resolutionDate')}</span>
              <span className="font-semibold text-slate-800">
                {complaint.resolvedAt
                  ? new Date(complaint.resolvedAt).toLocaleDateString()
                  : t('adet.f.pending')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <ImageIcon
              className={`w-4 h-4 flex-shrink-0 ${
                resolvedImageUrl ? 'text-emerald-600' : 'text-slate-400'
              }`}
            />
            <div>
              <span className="text-[10px] text-slate-400 font-bold uppercase block">{t('adet.f.sitePhoto')}</span>
              <span className="font-semibold text-slate-800">
                {resolvedImageUrl ? t('adet.f.attached') : t('adet.f.notProvided')}
              </span>
            </div>
          </div>
        </div>

        {/* Problem Description */}
        <div>
          <h3 className="text-xs font-bold uppercase text-slate-400 tracking-wider mb-2">
            {t('adet.f.description')}
          </h3>
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
            {complaint.description}
          </div>
        </div>

        {/* Uploaded Evidence Photo */}
        {resolvedImageUrl && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-bold uppercase text-slate-400 tracking-wider">
                {t('adet.photo.title')}
              </h3>
              <a
                href={resolvedImageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-bold text-cyber-blue hover:underline"
              >
                <span>{t('adet.photo.open')}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
            <div className="rounded-2xl overflow-hidden border border-slate-200 max-w-lg bg-slate-100 shadow-sm">
              {imageLoadError ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  {t('adet.photo.previewFailed', { url: resolvedImageUrl })}
                </div>
              ) : (
                <img
                  src={resolvedImageUrl}
                  alt={t('adet.photo.alt', { id: complaint.complaintNumber })}
                  onError={() => setImageLoadError(true)}
                  className="w-full h-auto object-cover max-h-96"
                />
              )}
            </div>
          </div>
        )}

        {/* GramSure Verification & Inspection Console */}
        <div className="space-y-5">
          <GramSureSummaryCard complaint={complaint} />

          {/* Evidence Gallery (Admin Moderation View) */}
          <SupportingEvidenceSection
            complaintStatus={complaint.status}
            evidence={complaint.supportingEvidence || []}
            canAddEvidence={false}
            onDeleteEvidence={handleDeleteEvidence}
          />

          {/* Official Inspection Assignment & Verification Controls */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Assign Field Inspection */}
            <form
              onSubmit={handleAssignInspection}
              className="bg-slate-50/80 p-5 rounded-2xl border border-slate-200 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ClipboardCheck className="w-4 h-4 text-cyber-blue" />
                  <h3 className="text-sm font-extrabold text-slate-900">
                    {t('adet.insp.title')}
                  </h3>
                </div>
                <VerificationStatusBadge verificationStatus={complaint.verificationStatus} size="sm" />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  {t('adet.insp.inspectorLabel')}
                </label>
                <select
                  required
                  value={inspectionStaffId}
                  onChange={(e) => setInspectionStaffId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
                >
                  {staffList.length === 0 ? (
                    <option value="">{t('adet.insp.noStaff')}</option>
                  ) : (
                    staffList.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.role}
                        {s.department ? ` - ${tValue('dept', s.department)}` : ''})
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  {t('adet.insp.notesLabel')}
                </label>
                <textarea
                  rows={2}
                  value={inspectionNotes}
                  onChange={(e) => setInspectionNotes(e.target.value)}
                  placeholder={t('adet.insp.notesPh')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
                />
              </div>

              <Button
                type="submit"
                size="sm"
                variant="outline"
                isLoading={isAssigningInspection}
                disabled={staffList.length === 0}
                leftIcon={<ClipboardCheck className="w-3.5 h-3.5" />}
              >
                {t('adet.insp.dispatch')}
              </Button>
            </form>

            {/* Official Administrator Decision */}
            <form
              onSubmit={handleOfficialVerification}
              className="bg-emerald-50/40 p-5 rounded-2xl border border-emerald-200 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Gavel className="w-4 h-4 text-emerald-700" />
                  <h3 className="text-sm font-extrabold text-slate-900">
                    {t('adet.ver.title')}
                  </h3>
                </div>
                {complaint.officialVerificationOutcome && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-emerald-200 text-emerald-800">
                    {t('adet.ver.last', {
                      decision: t(`det.decision.${complaint.officialVerificationOutcome}`),
                    })}
                  </span>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">{t('adet.ver.outcome')}</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {DECISION_OPTIONS.map((opt) => {
                    const active = verificationDecision === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setVerificationDecision(opt.value)}
                        className={`px-2.5 py-2 rounded-xl text-[11px] font-extrabold border transition-all ${
                          active
                            ? opt.value === 'OFFICIALLY_VERIFIED'
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : opt.value === 'REINSPECTION_REQUESTED'
                              ? 'bg-amber-600 text-white border-amber-600'
                              : 'bg-slate-800 text-white border-slate-800'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-cyber-cyan'
                        }`}
                      >
                        {t(opt.labelKey)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {(complaint.inspections?.length ?? 0) > 0 && (
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    {t('adet.ver.linkLabel')}
                  </label>
                  <select
                    value={linkedInspectionId}
                    onChange={(e) => setLinkedInspectionId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
                  >
                    <option value="">{t('adet.ver.overall')}</option>
                    {complaint.inspections!.map((ins) => (
                      <option key={ins.id} value={ins.id}>
                        {ins.staff?.name || t('adet.ver.inspectorFallback')} —{' '}
                        {ins.finding ? t(`det.finding.${ins.finding}`) : t(`det.insp.${ins.status}`)} (
                        {new Date(ins.assignedAt).toLocaleDateString()})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  {t('adet.ver.remarksLabel')}
                </label>
                <textarea
                  required
                  rows={2}
                  value={verificationRemarks}
                  onChange={(e) => setVerificationRemarks(e.target.value)}
                  placeholder={t('adet.ver.remarksPh')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] text-slate-500">
                  {t('adet.ver.note')}
                </p>
                <Button
                  type="submit"
                  size="sm"
                  isLoading={isSubmittingVerification}
                  leftIcon={<ShieldCheck className="w-3.5 h-3.5" />}
                >
                  {t('adet.ver.save')}
                </Button>
              </div>
            </form>
          </div>

          <VerificationTimeline
            inspections={complaint.inspections || []}
            decisions={complaint.verificationDecisions || []}
          />
        </div>

        {/* Priority Management Control */}
        <form
          onSubmit={handlePriorityUpdate}
          className="bg-slate-50/70 p-6 rounded-2xl border border-slate-200 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Flag className="w-4 h-4 text-cyber-blue" />
              <h3 className="text-sm font-extrabold text-slate-900">
                {t('adet.prio.title')}
              </h3>
            </div>
            <PriorityBadge priority={complaint.priority} size="sm" showPriorityWord />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {PRIORITY_OPTIONS.map((value) => {
              const opt = {
                value,
                label: tValue('priority', value),
                hint: t(`adet.prio.hint.${value}`),
              };
              const selected = newPriority === opt.value;
              const styleMap: Record<ComplaintPriority, string> = {
                HIGH: selected
                  ? 'border-red-500 bg-red-50 text-red-800 ring-1 ring-red-400'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-red-300',
                MEDIUM: selected
                  ? 'border-amber-500 bg-amber-50 text-amber-900 ring-1 ring-amber-400'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-amber-300',
                LOW: selected
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-800 ring-1 ring-emerald-400'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-300',
              };
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setNewPriority(opt.value)}
                  className={`p-3 rounded-xl border text-left transition-all ${styleMap[opt.value]}`}
                >
                  <span className="text-xs font-extrabold block">{opt.label}</span>
                  <span className="text-[11px] opacity-80 block mt-0.5">{opt.hint}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
            <div className="flex-1">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t('adet.prio.noteLabel')}
              </label>
              <input
                type="text"
                value={priorityRemarks}
                onChange={(e) => setPriorityRemarks(e.target.value)}
                placeholder={t('adet.prio.notePh')}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
              />
            </div>

            <Button
              type="submit"
              size="sm"
              variant="outline"
              isLoading={isUpdatingPriority}
              disabled={newPriority === complaint.priority && !priorityRemarks.trim()}
            >
              {t('adet.prio.update')}
            </Button>
          </div>
        </form>

        {/* ADMIN STATUS UPDATE CONTROL */}
        <div className="bg-slate-50/70 p-6 rounded-2xl border border-slate-200 space-y-4">
          <div className="flex items-center gap-2">
            <Edit3 className="w-4 h-4 text-cyber-blue" />
            <h3 className="text-sm font-extrabold text-slate-900">
              {t('adet.st.title')}
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t('adet.st.target')}
              </label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value as ComplaintStatus)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
              >
                {ALLOWED_STATUSES.map((st) => {
                  const allowed = isValidStatusTransition(complaint.status, st.value);
                  return (
                    <option key={st.value} value={st.value} disabled={!allowed}>
                      {t(st.labelKey)}
                      {!allowed ? ` ${t('adet.st.requiresStep')}` : ''}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {t('adet.st.remarksLabel')}
              </label>
              <input
                type="text"
                value={statusRemarks}
                onChange={(e) => setStatusRemarks(e.target.value)}
                placeholder={t('adet.st.remarksPh')}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              size="sm"
              variant="primary"
              onClick={() => {
                if (newStatus === 'RESOLVED' || newStatus === 'REJECTED') {
                  setConfirmDialogOpen(true);
                } else {
                  handleStatusUpdate();
                }
              }}
              isLoading={isUpdatingStatus}
            >
              {t('adet.st.update')}
            </Button>
          </div>
        </div>

        {/* Timeline Component */}
        <div className="pt-4 border-t border-slate-100">
          <Timeline currentStatus={complaint.status} history={complaint.statusHistory} />
        </div>

        {/* Citizen Feedback View if present */}
        {complaint.feedback && (
          <div className="pt-6 border-t border-slate-200">
            <div className="bg-emerald-50 rounded-2xl p-5 border border-emerald-200 space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                {t('adet.fb.title')}
              </span>
              <div className="flex items-center gap-1.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`w-4 h-4 ${
                      i < complaint.feedback!.rating
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-300'
                    }`}
                  />
                ))}
                <span className="text-xs font-bold text-slate-800 ml-2">
                  {t('adet.fb.stars', { rating: complaint.feedback.rating })}
                </span>
              </div>
              {complaint.feedback.comment && (
                <p className="text-xs text-slate-700 italic">"{complaint.feedback.comment}"</p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Confirmation Dialog for Status Change */}
      <ConfirmationDialog
        isOpen={confirmDialogOpen}
        title={newStatus === 'RESOLVED' ? t('adet.cd.resolveTitle') : t('adet.cd.rejectTitle')}
        message={
          newStatus === 'RESOLVED' ? t('adet.cd.resolveMsg') : t('adet.cd.rejectMsg')
        }
        confirmText={
          newStatus === 'RESOLVED' ? t('adet.cd.resolveConfirm') : t('adet.cd.rejectConfirm')
        }
        variant={newStatus === 'REJECTED' ? 'danger' : 'primary'}
        isLoading={isUpdatingStatus}
        onConfirm={handleStatusUpdate}
        onCancel={() => setConfirmDialogOpen(false)}
      />

      {/* Modal Dialog for Department Assignment */}
      {assignModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-cyber-blue" />
                <span>{t('adet.as.title')}</span>
              </h3>
              <button
                type="button"
                aria-label={t('action.close')}
                title={t('action.close')}
                onClick={() => setAssignModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAssignSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t('adet.as.dept')}
                </label>
                <select
                  value={assignDept}
                  onChange={(e) => {
                    const nextDept = e.target.value;
                    setAssignDept(nextDept);
                    setAssignStaff(DEFAULT_STAFF[nextDept] || '');
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
                >
                  {DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {tValue('dept', d)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t('adet.as.staff')}
                </label>
                <input
                  type="text"
                  value={assignStaff}
                  onChange={(e) => setAssignStaff(e.target.value)}
                  placeholder={t('adet.as.staffPh')}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t('adet.as.priority')}
                </label>
                <select
                  value={assignPriority}
                  onChange={(e) => setAssignPriority(e.target.value as ComplaintPriority)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
                >
                  <option value="HIGH">{t('priority.HIGH_full')}</option>
                  <option value="MEDIUM">{t('priority.MEDIUM_full')}</option>
                  <option value="LOW">{t('priority.LOW_full')}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {t('adet.as.remarks')}
                </label>
                <input
                  type="text"
                  value={assignRemarks}
                  onChange={(e) => setAssignRemarks(e.target.value)}
                  placeholder={t('adet.as.remarksPh')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-cyber-cyan"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setAssignModalOpen(false)}
                >
                  {t('action.cancel')}
                </Button>
                <Button type="submit" size="sm" isLoading={isAssigning}>
                  {t('adet.as.confirm')}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
