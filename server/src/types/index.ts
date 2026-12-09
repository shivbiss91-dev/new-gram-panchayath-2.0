import { Request } from 'express';

export type UserRole = 'CITIZEN' | 'STAFF' | 'ADMIN';

export type ComplaintStatus =
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'RESOLVED'
  | 'REJECTED';

export type ComplaintPriority = 'HIGH' | 'MEDIUM' | 'LOW';

export type CorroborationResponseType =
  | 'I_FACE_THIS_TOO'
  | 'I_HAVE_SEEN_THIS_ISSUE'
  | 'I_LIVE_NEARBY';

export type GramSureVerificationStatus =
  | 'AWAITING_COMMUNITY_INPUT'
  | 'COMMUNITY_CORROBORATED'
  | 'FIELD_VERIFICATION_REQUIRED'
  | 'OFFICIALLY_VERIFIED';

export type InspectionStatus = 'ASSIGNED' | 'SUBMITTED' | 'REVIEWED';

export type InspectionFinding = 'CONFIRMED' | 'PARTIALLY_CONFIRMED' | 'NOT_FOUND';

export type OfficialVerificationDecisionType =
  | 'OFFICIALLY_VERIFIED'
  | 'REINSPECTION_REQUESTED'
  | 'INCONCLUSIVE';

export type ComplaintCategory =
  | 'Road Issues'
  | 'Street Light Problems'
  | 'Water Supply Issues'
  | 'Drainage & Sanitation'
  | 'Waste Management'
  | 'Public Facilities'
  | 'Other';

export interface AuthUserPayload {
  id: string;
  email: string;
  mobile: string;
  name: string;
  role: UserRole;
  department?: string | null;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUserPayload;
}
