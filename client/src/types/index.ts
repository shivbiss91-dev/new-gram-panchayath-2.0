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

export interface SupportingEvidenceItem {
  id: string;
  complaintId: string;
  imageUrl?: string | null;
  explanation: string;
  observedAt: string;
  landmark?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  createdAt: string;
  isOwnEvidence?: boolean;
  user?: {
    id?: string;
    name: string;
    role?: string;
  };
}

export interface FieldInspectionItem {
  id: string;
  complaintId: string;
  assignedById: string;
  staffId: string;
  assignmentNotes?: string | null;
  status: InspectionStatus;
  finding?: InspectionFinding | null;
  inspectionNotes?: string | null;
  photoUrl?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  inspectedAt?: string | null;
  assignedAt: string;
  updatedAt?: string;
  navigationUrl?: string;
  staff?: {
    id?: string;
    name: string;
    department?: string | null;
    role?: string;
  };
  assignedBy?: {
    id?: string;
    name: string;
  };
  complaint?: Complaint;
}

export interface VerificationDecisionItem {
  id: string;
  complaintId: string;
  adminId: string;
  decision: OfficialVerificationDecisionType;
  resultingStatus: GramSureVerificationStatus;
  remarks: string;
  inspectionId?: string | null;
  createdAt: string;
  admin?: {
    id?: string;
    name: string;
  };
}

export interface StaffMemberSummary {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department?: string | null;
}

export type ComplaintCategory =
  | 'Road Issues'
  | 'Street Light Problems'
  | 'Water Supply Issues'
  | 'Drainage & Sanitation'
  | 'Waste Management'
  | 'Public Facilities'
  | 'Other';

export interface User {
  id: string;
  name: string;
  email: string;
  mobile: string;
  address: string;
  role: UserRole;
  department?: string | null;
  createdAt: string;
  unreadNotificationsCount?: number;
  totalComplaintsCount?: number;
}

export interface ComplaintStatusHistory {
  id: string;
  complaintId: string;
  status: ComplaintStatus;
  remarks?: string | null;
  changedBy: string;
  createdAt: string;
}

export interface Feedback {
  id: string;
  complaintId: string;
  userId: string;
  rating: number;
  comment?: string | null;
  createdAt: string;
}

export interface Complaint {
  id: string;
  complaintNumber: string;
  userId: string;
  category: ComplaintCategory;
  title: string;
  description: string;
  location: string;
  latitude?: number | null;
  longitude?: number | null;
  imageUrl?: string | null;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  verificationStatus?: GramSureVerificationStatus;
  officialVerificationOutcome?: OfficialVerificationDecisionType | null;
  officialVerifiedAt?: string | null;
  assignedDepartment?: string | null;
  assignedStaff?: string | null;
  submittedAt: string;
  updatedAt: string;
  resolvedAt?: string | null;
  user?: {
    id?: string;
    name: string;
    email?: string;
    mobile?: string;
    address?: string;
  };
  statusHistory?: ComplaintStatusHistory[];
  feedback?: Feedback | null;
  voteCount?: number;
  userHasVoted?: boolean;
  userResponseType?: CorroborationResponseType | null;
  isOwnComplaint?: boolean;
  credibility?: ComplaintCredibility;
  gramSureSummary?: GramSureSummary;
  supportingEvidence?: SupportingEvidenceItem[];
  inspections?: FieldInspectionItem[];
  verificationDecisions?: VerificationDecisionItem[];
}

export interface NotificationItem {
  id: string;
  userId: string;
  complaintId?: string | null;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface PortalStats {
  totalComplaints: number;
  resolvedComplaints: number;
  inProgressComplaints: number;
  pendingComplaints: number;
  assignedComplaints: number;
  officiallyVerifiedComplaints?: number;
  resolutionRate: number;
}

export interface AdminDashboardData {
  totalComplaints: number;
  submitted: number;
  underReview: number;
  pendingReview: number;
  assigned: number;
  inProgress: number;
  activeComplaints: number;
  resolved: number;
  rejected: number;
  totalCitizens: number;
  totalVotes?: number;
  totalEvidenceCount?: number;
  communityEscalatedPending?: number;
  verificationCounts?: Record<GramSureVerificationStatus, number>;
  pendingInspectionsCount?: number;
  submittedFindingsCount?: number;
  resolutionRate: number;
  priorityCounts: {
    HIGH: number;
    MEDIUM: number;
    LOW: number;
  };
  highPriorityPending: number;
  mediumPriorityPending: number;
  lowPriorityPending: number;
  recentComplaints: Complaint[];
}

export interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
  pagination?: Pagination;
  unreadCount?: number;
  token?: string;
  user?: User;
}
