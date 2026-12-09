import {
  ComplaintCredibility,
  CorroborationResponseType,
  CredibilityLevel,
  GramSureSummary,
  GramSureVerificationStatus,
  InspectionFinding,
  InspectionStatus,
  OfficialVerificationDecisionType,
} from '../types';

export const GRAMSURE_THRESHOLDS = {
  corroboratedMinResponses: 3,
  corroboratedWithEvidenceMinResponses: 2,
  fieldReviewEscalationResponses: 5,
  notificationMilestones: [3, 5, 10, 25] as const,
};

export const CORROBORATION_OPTIONS: {
  value: CorroborationResponseType;
  label: string;
  shortLabel: string;
  description: string;
}[] = [
  {
    value: 'I_FACE_THIS_TOO',
    label: 'I Face This Too',
    shortLabel: 'Personal Experience',
    description: 'I personally experience this issue in my daily route or household.',
  },
  {
    value: 'I_HAVE_SEEN_THIS_ISSUE',
    label: 'I Have Seen This Issue',
    shortLabel: 'Direct Observation',
    description: 'I have directly observed this problem on site.',
  },
  {
    value: 'I_LIVE_NEARBY',
    label: 'I Live Nearby',
    shortLabel: 'Local Context',
    description: 'I reside in this ward/locality and confirm the local context.',
  },
];

export const VERIFICATION_STATUS_META: Record<
  GramSureVerificationStatus,
  {
    label: string;
    description: string;
    bg: string;
    text: string;
    border: string;
  }
> = {
  AWAITING_COMMUNITY_INPUT: {
    label: 'Awaiting Community Input',
    description:
      'Recorded and visible for review. Low community counts never automatically reject or hide a complaint.',
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    border: 'border-slate-300',
  },
  COMMUNITY_CORROBORATED: {
    label: 'Community Corroborated',
    description:
      'Supported by multiple independent citizens (3+ responses, or 2+ with supporting evidence).',
    bg: 'bg-cyan-50',
    text: 'text-cyber-blue',
    border: 'border-cyan-200',
  },
  FIELD_VERIFICATION_REQUIRED: {
    label: 'Field Verification Required',
    description:
      'Queued for on-site inspection or awaiting Gram Panchayat Administrator review of field findings.',
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-300',
  },
  OFFICIALLY_VERIFIED: {
    label: 'Officially Verified',
    description:
      'Certified by an authorised Gram Panchayat Administrator after reviewing evidence and/or field inspection findings.',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-300',
  },
};

export interface CredibilityInput {
  voteCount?: number;
  imageUrl?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  status?: string;
}

export function normalizeVerificationStatus(raw?: string | null): GramSureVerificationStatus {
  const upper = (raw || 'AWAITING_COMMUNITY_INPUT').trim().toUpperCase();
  if (upper in VERIFICATION_STATUS_META) {
    return upper as GramSureVerificationStatus;
  }
  return 'AWAITING_COMMUNITY_INPUT';
}

export function computeComplaintCredibility(input: CredibilityInput): ComplaintCredibility {
  const voteCount = Math.max(0, Number(input.voteCount ?? 0));
  const hasPhoto = Boolean(input.imageUrl && input.imageUrl.trim().length > 0);
  const hasGps =
    input.latitude !== null &&
    input.latitude !== undefined &&
    input.longitude !== null &&
    input.longitude !== undefined;
  const isPending = input.status === 'SUBMITTED' || input.status === 'UNDER_REVIEW';
  const communityEscalated =
    voteCount >= GRAMSURE_THRESHOLDS.fieldReviewEscalationResponses && isPending;

  let level: CredibilityLevel = 'LOW';
  let label = 'Awaiting Community Input';

  if (
    voteCount >= GRAMSURE_THRESHOLDS.fieldReviewEscalationResponses ||
    (voteCount >= GRAMSURE_THRESHOLDS.corroboratedMinResponses && hasPhoto)
  ) {
    level = 'HIGH';
    label = 'Community Corroborated';
  } else if (
    voteCount >= GRAMSURE_THRESHOLDS.corroboratedWithEvidenceMinResponses ||
    hasPhoto ||
    hasGps
  ) {
    level = 'MEDIUM';
    label = 'Partially Corroborated';
  }

  const signals: string[] = [];
  if (voteCount > 0) {
    signals.push(`${voteCount} citizen response${voteCount === 1 ? '' : 's'}`);
  } else {
    signals.push('No other citizen responses yet');
  }
  if (hasPhoto) signals.push('Original photo attached');
  if (hasGps) signals.push('GPS tagged');

  return {
    level,
    label,
    voteCount,
    hasPhoto,
    hasGps,
    communityEscalated,
    summary: signals.join(' • '),
  };
}

export function deriveVerificationStatus(params: {
  officialVerificationOutcome?: string | null;
  latestInspectionStatus?: string | null;
  totalResponses: number;
  supportingEvidenceCount: number;
  complaintStatus?: string;
}): GramSureVerificationStatus {
  if (params.officialVerificationOutcome === 'OFFICIALLY_VERIFIED') {
    return 'OFFICIALLY_VERIFIED';
  }
  if (
    params.officialVerificationOutcome === 'REINSPECTION_REQUESTED' ||
    params.officialVerificationOutcome === 'INCONCLUSIVE'
  ) {
    return 'FIELD_VERIFICATION_REQUIRED';
  }
  if (
    params.latestInspectionStatus === 'ASSIGNED' ||
    params.latestInspectionStatus === 'SUBMITTED'
  ) {
    return 'FIELD_VERIFICATION_REQUIRED';
  }

  const isClosed = params.complaintStatus === 'RESOLVED' || params.complaintStatus === 'REJECTED';
  if (!isClosed && params.totalResponses >= GRAMSURE_THRESHOLDS.fieldReviewEscalationResponses) {
    return 'FIELD_VERIFICATION_REQUIRED';
  }

  if (
    params.totalResponses >= GRAMSURE_THRESHOLDS.corroboratedMinResponses ||
    (params.totalResponses >= GRAMSURE_THRESHOLDS.corroboratedWithEvidenceMinResponses &&
      params.supportingEvidenceCount > 0)
  ) {
    return 'COMMUNITY_CORROBORATED';
  }

  return 'AWAITING_COMMUNITY_INPUT';
}

export function buildGramSureSummary(input: {
  votes?: { responseType?: string; isLegacy?: boolean }[];
  voteCount?: number;
  supportingEvidence?: { latitude?: number | null; longitude?: number | null }[];
  supportingEvidenceCount?: number;
  inspections?: { status?: string; finding?: string | null; assignedAt?: string }[];
  imageUrl?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  status?: string;
  verificationStatus?: string | null;
  officialVerificationOutcome?: string | null;
}): GramSureSummary {
  const counts = {
    I_FACE_THIS_TOO: 0,
    I_HAVE_SEEN_THIS_ISSUE: 0,
    I_LIVE_NEARBY: 0,
  };
  let legacyCount = 0;

  if (Array.isArray(input.votes)) {
    for (const v of input.votes) {
      const rt = (v.responseType || 'I_FACE_THIS_TOO') as CorroborationResponseType;
      if (rt in counts) counts[rt] += 1;
      else counts.I_FACE_THIS_TOO += 1;
      if (v.isLegacy) legacyCount += 1;
    }
  } else if (typeof input.voteCount === 'number' && input.voteCount > 0) {
    counts.I_FACE_THIS_TOO = input.voteCount;
  }

  const totalResponses = Array.isArray(input.votes)
    ? input.votes.length
    : Math.max(0, input.voteCount ?? 0);

  const evidenceList = Array.isArray(input.supportingEvidence) ? input.supportingEvidence : [];
  const supportingEvidenceCount = Array.isArray(input.supportingEvidence)
    ? evidenceList.length
    : Math.max(0, input.supportingEvidenceCount ?? 0);

  const hasOriginalPhoto = Boolean(input.imageUrl && input.imageUrl.trim().length > 0);
  const hasOriginalGps =
    input.latitude !== null &&
    input.latitude !== undefined &&
    input.longitude !== null &&
    input.longitude !== undefined;
  const hasEvidenceWithGps = evidenceList.some(
    (e) =>
      e.latitude !== null &&
      e.latitude !== undefined &&
      e.longitude !== null &&
      e.longitude !== undefined
  );

  const inspectionsList = Array.isArray(input.inspections) ? input.inspections : [];
  const sortedInspections = [...inspectionsList].sort((a, b) => {
    const ta = a.assignedAt ? new Date(a.assignedAt).getTime() : 0;
    const tb = b.assignedAt ? new Date(b.assignedAt).getTime() : 0;
    return tb - ta;
  });
  const latest = sortedInspections[0];

  const derivedStatus = input.verificationStatus
    ? normalizeVerificationStatus(input.verificationStatus)
    : deriveVerificationStatus({
        officialVerificationOutcome: input.officialVerificationOutcome,
        latestInspectionStatus: latest?.status || null,
        totalResponses,
        supportingEvidenceCount,
        complaintStatus: input.status,
      });

  const meta = VERIFICATION_STATUS_META[derivedStatus];

  return {
    totalResponses,
    counts,
    legacyCount,
    supportingEvidenceCount,
    hasOriginalPhoto,
    hasOriginalGps,
    hasEvidenceWithGps,
    inspectionsCount: inspectionsList.length,
    latestInspectionStatus: (latest?.status as InspectionStatus) || null,
    latestInspectionFinding: (latest?.finding as InspectionFinding) || null,
    verificationStatus: derivedStatus,
    verificationLabel: meta.label,
    verificationDescription: meta.description,
    officialVerificationOutcome:
      (input.officialVerificationOutcome as OfficialVerificationDecisionType) || null,
    thresholds: {
      corroboratedMinResponses: GRAMSURE_THRESHOLDS.corroboratedMinResponses,
      corroboratedWithEvidenceMinResponses:
        GRAMSURE_THRESHOLDS.corroboratedWithEvidenceMinResponses,
      fieldReviewEscalationResponses: GRAMSURE_THRESHOLDS.fieldReviewEscalationResponses,
    },
  };
}
