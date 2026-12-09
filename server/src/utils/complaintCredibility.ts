import { Prisma } from '@prisma/client';
import {
  GRAMSURE_THRESHOLDS,
  VERIFICATION_STATUSES,
  VERIFICATION_STATUS_LABELS,
} from '../config/gramSureConfig';
import {
  CorroborationResponseType,
  GramSureVerificationStatus,
  InspectionFinding,
  InspectionStatus,
  OfficialVerificationDecisionType,
} from '../types';

export type CredibilityLevel = 'HIGH' | 'MEDIUM' | 'LOW';

export interface ComplaintCredibility {
  level: CredibilityLevel;
  label: string;
  voteCount: number;
  hasPhoto: boolean;
  hasGps: boolean;
  communityEscalated: boolean;
  summary: string;
}

export interface GramSureSummary {
  totalResponses: number;
  counts: {
    I_FACE_THIS_TOO: number;
    I_HAVE_SEEN_THIS_ISSUE: number;
    I_LIVE_NEARBY: number;
  };
  legacyCount: number;
  supportingEvidenceCount: number;
  hasOriginalPhoto: boolean;
  hasOriginalGps: boolean;
  hasEvidenceWithGps: boolean;
  inspectionsCount: number;
  latestInspectionStatus: InspectionStatus | null;
  latestInspectionFinding: InspectionFinding | null;
  verificationStatus: GramSureVerificationStatus;
  verificationLabel: string;
  verificationDescription: string;
  officialVerificationOutcome: OfficialVerificationDecisionType | null;
  thresholds: {
    corroboratedMinResponses: number;
    corroboratedWithEvidenceMinResponses: number;
    fieldReviewEscalationResponses: number;
  };
}

export interface CredibilityInput {
  voteCount?: number;
  imageUrl?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  status?: string;
}

export function normalizeVerificationStatus(raw?: string | null): GramSureVerificationStatus {
  const upper = (raw || 'AWAITING_COMMUNITY_INPUT').trim().toUpperCase();
  if ((VERIFICATION_STATUSES as readonly string[]).includes(upper)) {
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
  const communityEscalated = voteCount >= GRAMSURE_THRESHOLDS.fieldReviewEscalationResponses && isPending;

  let level: CredibilityLevel = 'LOW';
  let label = 'Awaiting Community Input';

  if (voteCount >= GRAMSURE_THRESHOLDS.fieldReviewEscalationResponses || (voteCount >= GRAMSURE_THRESHOLDS.corroboratedMinResponses && hasPhoto)) {
    level = 'HIGH';
    label = 'Community Corroborated';
  } else if (voteCount >= GRAMSURE_THRESHOLDS.corroboratedWithEvidenceMinResponses || hasPhoto || hasGps) {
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
  if (
    !isClosed &&
    params.totalResponses >= GRAMSURE_THRESHOLDS.fieldReviewEscalationResponses
  ) {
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
  inspections?: { status?: string; finding?: string | null; assignedAt?: Date | string }[];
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
      if (rt in counts) {
        counts[rt] += 1;
      } else {
        counts.I_FACE_THIS_TOO += 1;
      }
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
  const latestInspection = sortedInspections[0];

  const derivedStatus = input.verificationStatus
    ? normalizeVerificationStatus(input.verificationStatus)
    : deriveVerificationStatus({
        officialVerificationOutcome: input.officialVerificationOutcome,
        latestInspectionStatus: latestInspection?.status || null,
        totalResponses,
        supportingEvidenceCount,
        complaintStatus: input.status,
      });

  const meta = VERIFICATION_STATUS_LABELS[derivedStatus];

  return {
    totalResponses,
    counts,
    legacyCount,
    supportingEvidenceCount,
    hasOriginalPhoto,
    hasOriginalGps,
    hasEvidenceWithGps,
    inspectionsCount: inspectionsList.length,
    latestInspectionStatus: (latestInspection?.status as InspectionStatus) || null,
    latestInspectionFinding: (latestInspection?.finding as InspectionFinding) || null,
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

/**
 * Recalculates and persists `Complaint.verificationStatus` inside a Prisma transaction.
 */
export async function syncComplaintVerificationStatus(
  tx: Prisma.TransactionClient,
  complaintId: string
): Promise<GramSureVerificationStatus> {
  const complaint = await tx.complaint.findUnique({
    where: { id: complaintId },
    select: {
      id: true,
      status: true,
      officialVerificationOutcome: true,
      _count: {
        select: {
          votes: true,
          supportingEvidence: true,
        },
      },
      inspections: {
        orderBy: { assignedAt: 'desc' },
        take: 1,
        select: { status: true },
      },
    },
  });

  if (!complaint) return 'AWAITING_COMMUNITY_INPUT';

  const nextStatus = deriveVerificationStatus({
    officialVerificationOutcome: complaint.officialVerificationOutcome,
    latestInspectionStatus: complaint.inspections[0]?.status || null,
    totalResponses: complaint._count.votes,
    supportingEvidenceCount: complaint._count.supportingEvidence,
    complaintStatus: complaint.status,
  });

  await tx.complaint.update({
    where: { id: complaint.id },
    data: { verificationStatus: nextStatus },
  });

  return nextStatus;
}

/**
 * Formats a Prisma complaint record into a consistent API payload
 * including voteCount, userResponseType, credibility, and gramSureSummary.
 */
export function attachVoteMetadata<T extends Record<string, any>>(
  complaint: T,
  currentUserId?: string,
  options: { includeFullVotes?: boolean; sanitizePublic?: boolean } = {}
): Record<string, any> {
  const rawVotes = Array.isArray(complaint.votes) ? complaint.votes : undefined;

  let voteCount = 0;
  if (typeof complaint.voteCount === 'number') {
    voteCount = complaint.voteCount;
  } else if (typeof complaint._count?.votes === 'number') {
    voteCount = complaint._count.votes;
  } else if (rawVotes) {
    voteCount = rawVotes.length;
  }

  let userResponseType: CorroborationResponseType | null | undefined;
  let userHasVoted: boolean | undefined;

  if (rawVotes && currentUserId) {
    const mine = rawVotes.find((v: any) => !v.userId || v.userId === currentUserId);
    userHasVoted = Boolean(mine);
    userResponseType = mine ? ((mine.responseType || 'I_FACE_THIS_TOO') as CorroborationResponseType) : null;
  } else if (rawVotes && rawVotes.length > 0 && currentUserId === undefined) {
    // caller did not request user-scoped flag
  }

  const supportingEvidenceCount =
    typeof complaint._count?.supportingEvidence === 'number'
      ? complaint._count.supportingEvidence
      : Array.isArray(complaint.supportingEvidence)
      ? complaint.supportingEvidence.length
      : 0;

  const gramSureSummary = buildGramSureSummary({
    votes: rawVotes && (!currentUserId || options.includeFullVotes) ? rawVotes : undefined,
    voteCount,
    supportingEvidence: Array.isArray(complaint.supportingEvidence)
      ? complaint.supportingEvidence
      : undefined,
    supportingEvidenceCount,
    inspections: Array.isArray(complaint.inspections) ? complaint.inspections : undefined,
    imageUrl: complaint.imageUrl,
    latitude: complaint.latitude,
    longitude: complaint.longitude,
    status: complaint.status,
    verificationStatus: complaint.verificationStatus,
    officialVerificationOutcome: complaint.officialVerificationOutcome,
  });

  const credibility = computeComplaintCredibility({
    voteCount,
    imageUrl: complaint.imageUrl,
    latitude: complaint.latitude,
    longitude: complaint.longitude,
    status: complaint.status,
  });

  // Override credibility label with transparent GramSure verification label when verified/escalated
  if (gramSureSummary.verificationStatus === 'OFFICIALLY_VERIFIED') {
    credibility.level = 'HIGH';
    credibility.label = 'Officially Verified';
  } else if (gramSureSummary.verificationStatus === 'FIELD_VERIFICATION_REQUIRED') {
    credibility.label = 'Field Verification Required';
  } else if (gramSureSummary.verificationStatus === 'COMMUNITY_CORROBORATED') {
    credibility.level = 'HIGH';
    credibility.label = 'Community Corroborated';
  }

  const { _count, votes, ...rest } = complaint;

  // Strip citizen PII from evidence uploaders if public sanitization requested
  const sanitizedEvidence = Array.isArray(rest.supportingEvidence)
    ? rest.supportingEvidence.map((ev: any) => {
        const { user: evUser, userId: evUserId, ...evRest } = ev;
        const safeUser = evUser
          ? options.sanitizePublic
            ? {
                name: evUser.name ? `${evUser.name.split(' ')[0]} (Resident)` : 'Verified Resident',
                role: evUser.role || 'CITIZEN',
              }
            : {
                id: evUser.id,
                name: evUser.name,
                role: evUser.role,
              }
          : undefined;
        return {
          ...evRest,
          isOwnEvidence: currentUserId ? evUserId === currentUserId : false,
          ...(safeUser ? { user: safeUser } : {}),
        };
      })
    : undefined;

  return {
    ...rest,
    ...(sanitizedEvidence !== undefined ? { supportingEvidence: sanitizedEvidence } : {}),
    voteCount,
    credibility,
    gramSureSummary,
    ...(userHasVoted !== undefined ? { userHasVoted } : {}),
    ...(userResponseType !== undefined ? { userResponseType } : {}),
    ...(currentUserId ? { isOwnComplaint: complaint.userId === currentUserId } : {}),
  };
}
