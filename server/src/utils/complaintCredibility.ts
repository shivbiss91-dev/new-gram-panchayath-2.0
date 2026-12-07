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

export interface CredibilityInput {
  voteCount?: number;
  imageUrl?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  status?: string;
}

/**
 * Computes an administrative credibility & community-verification summary
 * using unique citizen confirmation votes, attached photo evidence, and GPS coordinates.
 */
export function computeComplaintCredibility(input: CredibilityInput): ComplaintCredibility {
  const voteCount = Math.max(0, Number(input.voteCount ?? 0));
  const hasPhoto = Boolean(input.imageUrl && input.imageUrl.trim().length > 0);
  const hasGps = input.latitude !== null && input.latitude !== undefined && input.longitude !== null && input.longitude !== undefined;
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

/**
 * Formats a Prisma complaint record (with optional `_count.votes` and user-scoped `votes`)
 * into a clean API payload including `voteCount`, `credibility`, and optional `userHasVoted`.
 */
export function attachVoteMetadata<T extends Record<string, any>>(
  complaint: T,
  currentUserId?: string
): Omit<T, '_count' | 'votes'> & {
  voteCount: number;
  credibility: ComplaintCredibility;
  userHasVoted?: boolean;
  isOwnComplaint?: boolean;
} {
  const voteCount =
    typeof complaint.voteCount === 'number'
      ? complaint.voteCount
      : complaint._count?.votes ?? 0;

  const userHasVoted = Array.isArray(complaint.votes)
    ? complaint.votes.length > 0
    : undefined;

  const { _count, votes, ...rest } = complaint;

  const credibility = computeComplaintCredibility({
    voteCount,
    imageUrl: complaint.imageUrl,
    latitude: complaint.latitude,
    longitude: complaint.longitude,
    status: complaint.status,
  });

  return {
    ...rest,
    voteCount,
    credibility,
    ...(userHasVoted !== undefined ? { userHasVoted } : {}),
    ...(currentUserId ? { isOwnComplaint: complaint.userId === currentUserId } : {}),
  };
}
