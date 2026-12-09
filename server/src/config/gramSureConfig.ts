import {
  CorroborationResponseType,
  GramSureVerificationStatus,
} from '../types';

export const CORROBORATION_TYPES: readonly CorroborationResponseType[] = [
  'I_FACE_THIS_TOO',
  'I_HAVE_SEEN_THIS_ISSUE',
  'I_LIVE_NEARBY',
] as const;

export const VERIFICATION_STATUSES: readonly GramSureVerificationStatus[] = [
  'AWAITING_COMMUNITY_INPUT',
  'COMMUNITY_CORROBORATED',
  'FIELD_VERIFICATION_REQUIRED',
  'OFFICIALLY_VERIFIED',
] as const;

export const GRAMSURE_THRESHOLDS = {
  // Minimum structured citizen responses alone to achieve COMMUNITY_CORROBORATED
  corroboratedMinResponses: Math.max(
    1,
    parseInt(process.env.GRAMSURE_CORROBORATED_MIN || '3', 10) || 3
  ),
  // Minimum responses when paired with >=1 supporting citizen evidence upload
  corroboratedWithEvidenceMinResponses: Math.max(
    1,
    parseInt(process.env.GRAMSURE_CORROBORATED_EVIDENCE_MIN || '2', 10) || 2
  ),
  // Responses threshold that recommends field verification even before admin manually requests it
  fieldReviewEscalationResponses: Math.max(
    2,
    parseInt(process.env.GRAMSURE_FIELD_REVIEW_MIN || '5', 10) || 5
  ),
  notificationMilestones: [3, 5, 10, 25] as const,
};

export const VERIFICATION_STATUS_LABELS: Record<
  GramSureVerificationStatus,
  { label: string; description: string }
> = {
  AWAITING_COMMUNITY_INPUT: {
    label: 'Awaiting Community Input',
    description:
      'Recorded and visible to the Panchayat. Low corroboration never hides or automatically rejects a complaint.',
  },
  COMMUNITY_CORROBORATED: {
    label: 'Community Corroborated',
    description:
      'Multiple independent citizens confirmed this issue or submitted supporting evidence. Awaiting official review.',
  },
  FIELD_VERIFICATION_REQUIRED: {
    label: 'Field Verification Required',
    description:
      'Flagged for on-site inspection or administrative review of staff inspection findings before official certification.',
  },
  OFFICIALLY_VERIFIED: {
    label: 'Officially Verified',
    description:
      'Certified by an authorised Gram Panchayat Administrator after reviewing evidence and/or field inspection findings.',
  },
};
