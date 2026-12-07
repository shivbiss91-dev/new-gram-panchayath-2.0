import { ComplaintCredibility, CredibilityLevel } from '../types';

export interface CredibilityInput {
  voteCount?: number;
  imageUrl?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  status?: string;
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
  const communityEscalated = voteCount >= 5 && isPending;

  let level: CredibilityLevel = 'LOW';
  let label = 'Needs Field Check';

  if (voteCount >= 5 || (voteCount >= 3 && hasPhoto)) {
    level = 'HIGH';
    label = 'Community Verified';
  } else if (voteCount >= 2 || hasPhoto || hasGps) {
    level = 'MEDIUM';
    label = 'Partially Corroborated';
  }

  const signals: string[] = [];
  if (voteCount > 0) {
    signals.push(`${voteCount} citizen confirmation${voteCount === 1 ? '' : 's'}`);
  } else {
    signals.push('No other citizen confirmations yet');
  }
  if (hasPhoto) signals.push('Photo attached');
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
