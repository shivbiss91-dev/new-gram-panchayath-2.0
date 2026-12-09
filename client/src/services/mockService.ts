import {
  User,
  Complaint,
  ComplaintPriority,
  NotificationItem,
  PortalStats,
  AdminDashboardData,
  ComplaintStatus,
  CorroborationResponseType,
  SupportingEvidenceItem,
  FieldInspectionItem,
  VerificationDecisionItem,
  GramSureVerificationStatus,
  InspectionFinding,
  OfficialVerificationDecisionType,
} from '../types';
import {
  INITIAL_USERS,
  INITIAL_COMPLAINTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_VOTES,
  INITIAL_CORROBORATIONS,
  INITIAL_SUPPORTING_EVIDENCE,
  INITIAL_INSPECTIONS,
  INITIAL_VERIFICATION_DECISIONS,
} from './mockData';
import { normalizePriority } from '../components/common/PriorityBadge';
import {
  buildGramSureSummary,
  computeComplaintCredibility,
  deriveVerificationStatus,
} from '../utils/credibility';

const STORAGE_USERS = 'gp_mock_users';
const STORAGE_COMPLAINTS = 'gp_mock_complaints_v2';
const LEGACY_STORAGE_COMPLAINTS = 'gp_mock_complaints';
const STORAGE_NOTIFICATIONS = 'gp_mock_notifications';
const STORAGE_VOTES = 'gp_mock_votes_v1';
const STORAGE_CORROBORATIONS = 'gp_mock_corroborations_v2';
const STORAGE_EVIDENCE = 'gp_mock_evidence_v1';
const STORAGE_INSPECTIONS = 'gp_mock_inspections_v1';
const STORAGE_DECISIONS = 'gp_mock_decisions_v1';
const STORAGE_CURRENT_USER = 'gp_mock_current_user';

interface StoredCorroboration {
  userId: string;
  responseType: CorroborationResponseType;
  isLegacy?: boolean;
  createdAt: string;
  updatedAt: string;
}

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const CORROBORATION_MILESTONES = [3, 5, 10, 25];

function validateImageFile(file: File) {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Only JPG, JPEG, PNG, and WEBP image files are allowed.');
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    throw new Error('Image size must be 5 MB or less.');
  }
}

async function fileToPreviewUrl(file: File): Promise<string> {
  validateImageFile(file);
  if (typeof FileReader !== 'undefined') {
    return await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => resolve(typeof URL !== 'undefined' ? URL.createObjectURL(file) : '');
      reader.readAsDataURL(file);
    });
  }
  return typeof URL !== 'undefined' ? URL.createObjectURL(file) : '';
}

function getStored<T>(key: string, fallback: T): T {
  try {
    const val = localStorage.getItem(key);
    return val ? JSON.parse(val) : fallback;
  } catch {
    return fallback;
  }
}

function setStored<T>(key: string, val: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch (e) {
    console.warn('LocalStorage save error:', e);
  }
}

function normalizeComplaintRecord(c: any): Complaint {
  return {
    ...c,
    priority: normalizePriority(c?.priority),
  };
}

function migrateLegacyVotesToCorroborations(): Record<string, StoredCorroboration[]> {
  const base: Record<string, StoredCorroboration[]> = {};
  Object.entries(INITIAL_CORROBORATIONS).forEach(([cid, items]) => {
    base[cid] = items.map((item) => ({
      userId: item.userId,
      responseType: item.responseType,
      isLegacy: Boolean(item.isLegacy),
      createdAt: item.createdAt || new Date().toISOString(),
      updatedAt: item.createdAt || new Date().toISOString(),
    }));
  });

  const legacyRaw = localStorage.getItem(STORAGE_VOTES);
  if (legacyRaw) {
    try {
      const legacyMap = JSON.parse(legacyRaw) as Record<string, string[]>;
      const now = new Date().toISOString();
      Object.entries(legacyMap).forEach(([complaintId, voterIds]) => {
        if (!Array.isArray(voterIds)) return;
        const existing = base[complaintId] || [];
        const byUser = new Map(existing.map((e) => [e.userId, e]));
        voterIds.forEach((uid) => {
          if (byUser.has(uid)) {
            const cur = byUser.get(uid)!;
            cur.isLegacy = true;
          } else {
            byUser.set(uid, {
              userId: uid,
              responseType: 'I_FACE_THIS_TOO',
              isLegacy: true,
              createdAt: now,
              updatedAt: now,
            });
          }
        });
        base[complaintId] = Array.from(byUser.values());
      });
    } catch {
      // Ignore malformed legacy votes
    }
  } else {
    Object.entries(INITIAL_VOTES).forEach(([complaintId, voterIds]) => {
      const existing = base[complaintId] || [];
      const existingUserIds = new Set(existing.map((e) => e.userId));
      const now = new Date().toISOString();
      voterIds.forEach((uid) => {
        if (!existingUserIds.has(uid)) {
          existing.push({
            userId: uid,
            responseType: 'I_FACE_THIS_TOO',
            isLegacy: true,
            createdAt: now,
            updatedAt: now,
          });
        }
      });
      base[complaintId] = existing;
    });
  }
  return base;
}

// Initialize storage with seeds if first run
export function initMockStorage() {
  if (!localStorage.getItem(STORAGE_USERS)) {
    setStored(STORAGE_USERS, INITIAL_USERS);
  } else {
    // Ensure newly introduced demo STAFF accounts are present in existing localStorage
    const storedUsers = getStored<(User & { password?: string })[]>(STORAGE_USERS, INITIAL_USERS);
    const existingIds = new Set(storedUsers.map((u) => u.id));
    const missingSeedUsers = INITIAL_USERS.filter((u) => !existingIds.has(u.id));
    if (missingSeedUsers.length > 0) {
      setStored(STORAGE_USERS, [...storedUsers, ...missingSeedUsers]);
    }
  }

  if (!localStorage.getItem(STORAGE_COMPLAINTS)) {
    const legacy = localStorage.getItem(LEGACY_STORAGE_COMPLAINTS);
    if (legacy) {
      try {
        const parsed = JSON.parse(legacy);
        if (Array.isArray(parsed) && parsed.length > INITIAL_COMPLAINTS.length) {
          setStored(STORAGE_COMPLAINTS, parsed.map(normalizeComplaintRecord));
        } else {
          setStored(STORAGE_COMPLAINTS, INITIAL_COMPLAINTS);
        }
      } catch {
        setStored(STORAGE_COMPLAINTS, INITIAL_COMPLAINTS);
      }
    } else {
      setStored(STORAGE_COMPLAINTS, INITIAL_COMPLAINTS);
    }
  }
  if (!localStorage.getItem(STORAGE_NOTIFICATIONS)) {
    setStored(STORAGE_NOTIFICATIONS, INITIAL_NOTIFICATIONS);
  }
  if (!localStorage.getItem(STORAGE_CORROBORATIONS)) {
    setStored(STORAGE_CORROBORATIONS, migrateLegacyVotesToCorroborations());
  }
  if (!localStorage.getItem(STORAGE_EVIDENCE)) {
    setStored(STORAGE_EVIDENCE, INITIAL_SUPPORTING_EVIDENCE);
  }
  if (!localStorage.getItem(STORAGE_INSPECTIONS)) {
    setStored(STORAGE_INSPECTIONS, INITIAL_INSPECTIONS);
  }
  if (!localStorage.getItem(STORAGE_DECISIONS)) {
    setStored(STORAGE_DECISIONS, INITIAL_VERIFICATION_DECISIONS);
  }
}

initMockStorage();

function getCorroborationsMap(): Record<string, StoredCorroboration[]> {
  return getStored<Record<string, StoredCorroboration[]>>(STORAGE_CORROBORATIONS, {});
}

function getAllEvidence(): SupportingEvidenceItem[] {
  return getStored<SupportingEvidenceItem[]>(STORAGE_EVIDENCE, INITIAL_SUPPORTING_EVIDENCE);
}

function getAllInspections(): FieldInspectionItem[] {
  return getStored<FieldInspectionItem[]>(STORAGE_INSPECTIONS, INITIAL_INSPECTIONS);
}

function getAllDecisions(): VerificationDecisionItem[] {
  return getStored<VerificationDecisionItem[]>(STORAGE_DECISIONS, INITIAL_VERIFICATION_DECISIONS);
}

function sanitizeEvidenceItem(
  item: SupportingEvidenceItem,
  currentUserId?: string,
  includePrivate = true
): SupportingEvidenceItem {
  const safeName = item.user
    ? includePrivate
      ? item.user.name
      : `${item.user.name.split(' ')[0]} (Resident)`
    : undefined;
  return {
    ...item,
    isOwnEvidence: currentUserId ? item.user?.id === currentUserId : false,
    user: item.user
      ? {
          id: includePrivate ? item.user.id : undefined,
          name: safeName || 'Verified Resident',
          role: item.user.role,
        }
      : undefined,
  };
}

function enrichComplaint(c: Complaint, currentUserId?: string, includePrivate = true): Complaint {
  const corrMap = getCorroborationsMap();
  const corrs = corrMap[c.id] || [];
  const evidence = getAllEvidence()
    .filter((ev) => ev.complaintId === c.id)
    .map((ev) => sanitizeEvidenceItem(ev, currentUserId, includePrivate))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const inspections = getAllInspections()
    .filter((ins) => ins.complaintId === c.id)
    .sort((a, b) => new Date(b.assignedAt).getTime() - new Date(a.assignedAt).getTime());
  const decisions = getAllDecisions()
    .filter((vd) => vd.complaintId === c.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const userVote = currentUserId ? corrs.find((v) => v.userId === currentUserId) : undefined;
  const latestDecision = decisions[0];
  const currentVerificationStatus = deriveVerificationStatus({
    officialVerificationOutcome: c.officialVerificationOutcome || latestDecision?.decision || null,
    latestInspectionStatus: inspections[0]?.status || null,
    totalResponses: corrs.length,
    supportingEvidenceCount: evidence.length,
    complaintStatus: c.status,
  });

  const gramSureSummary = buildGramSureSummary({
    votes: corrs,
    supportingEvidence: evidence,
    inspections,
    imageUrl: c.imageUrl,
    latitude: c.latitude,
    longitude: c.longitude,
    status: c.status,
    verificationStatus: c.verificationStatus || currentVerificationStatus,
    officialVerificationOutcome: c.officialVerificationOutcome || latestDecision?.decision || null,
  });

  const voteCount = gramSureSummary.totalResponses;
  const baseUser = c.user
    ? includePrivate
      ? c.user
      : { id: c.user.id, name: `${c.user.name.split(' ')[0]} (Resident)` }
    : undefined;

  return {
    ...c,
    user: baseUser,
    voteCount,
    userHasVoted: Boolean(userVote),
    userResponseType: userVote ? userVote.responseType : null,
    isOwnComplaint: currentUserId ? c.userId === currentUserId : false,
    verificationStatus: gramSureSummary.verificationStatus,
    officialVerificationOutcome: c.officialVerificationOutcome || latestDecision?.decision || null,
    gramSureSummary,
    supportingEvidence: evidence,
    inspections,
    verificationDecisions: decisions,
    credibility: computeComplaintCredibility({
      voteCount,
      imageUrl: c.imageUrl,
      latitude: c.latitude,
      longitude: c.longitude,
      status: c.status,
    }),
  };
}

function addMockNotification(
  userId: string,
  complaintId: string,
  _type: string,
  title: string,
  message: string,
  dedupTitle?: string
) {
  const notifications = getNotifications();
  if (
    dedupTitle &&
    notifications.some(
      (n) => n.userId === userId && n.complaintId === complaintId && n.message === message
    )
  ) {
    return;
  }
  notifications.unshift({
    id: `not-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    userId,
    complaintId,
    title,
    message,
    read: false,
    createdAt: new Date().toISOString(),
  });
  setStored(STORAGE_NOTIFICATIONS, notifications);
}

function getActiveUserFromStorage(): User | null {
  try {
    const raw = localStorage.getItem(STORAGE_CURRENT_USER);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function getUsers(): (User & { password?: string })[] {
  return getStored(STORAGE_USERS, INITIAL_USERS);
}

function getComplaints(): Complaint[] {
  const list = getStored<any[]>(STORAGE_COMPLAINTS, INITIAL_COMPLAINTS);
  return list
    .map(normalizeComplaintRecord)
    .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
}

function getNotifications(): NotificationItem[] {
  return getStored(STORAGE_NOTIFICATIONS, INITIAL_NOTIFICATIONS);
}

function matchesStatusFilter(complaintStatus: string, rawStatus?: string): boolean {
  if (!rawStatus) return true;
  const trimmed = rawStatus.trim().toUpperCase();
  if (!trimmed || trimmed === 'ALL') return true;
  const tokens = trimmed.split(',').map((t) => t.trim()).filter(Boolean);
  if (tokens.includes('ALL')) return true;

  const allowed = new Set<string>();
  tokens.forEach((tok) => {
    if (tok === 'PENDING') {
      allowed.add('SUBMITTED');
      allowed.add('UNDER_REVIEW');
    } else if (tok === 'ACTIVE' || tok === 'IN_PROGRESS_GROUP') {
      allowed.add('ASSIGNED');
      allowed.add('IN_PROGRESS');
    } else {
      allowed.add(tok);
    }
  });

  return allowed.has(complaintStatus.toUpperCase());
}

function matchesPriorityFilter(complaintPriority: string, rawPriority?: string): boolean {
  if (!rawPriority) return true;
  const trimmed = rawPriority.trim().toUpperCase();
  if (!trimmed || trimmed === 'ALL') return true;
  const tokens = trimmed.split(',').map((t) => t.trim()).filter(Boolean);
  if (tokens.includes('ALL')) return true;
  return tokens.includes(normalizePriority(complaintPriority));
}

function applyComplaintFilters(list: Complaint[], params: any = {}): Complaint[] {
  let filtered = [...list];

  if (params.status && params.status !== 'ALL') {
    filtered = filtered.filter((c) => matchesStatusFilter(c.status, params.status));
  }
  if (params.priority && params.priority !== 'ALL') {
    filtered = filtered.filter((c) => matchesPriorityFilter(c.priority, params.priority));
  }
  if (params.verificationStatus && params.verificationStatus !== 'ALL') {
    const targetVs = String(params.verificationStatus).trim().toUpperCase();
    filtered = filtered.filter((c) => {
      const enriched = enrichComplaint(c);
      return (enriched.verificationStatus || 'AWAITING_COMMUNITY_INPUT') === targetVs;
    });
  }
  if (params.category && params.category !== 'ALL') {
    filtered = filtered.filter((c) => c.category === params.category);
  }
  if (params.department && params.department !== 'ALL') {
    if (params.department === 'UNASSIGNED') {
      filtered = filtered.filter((c) => !c.assignedDepartment);
    } else {
      filtered = filtered.filter((c) => c.assignedDepartment === params.department);
    }
  }
  if (params.dateRange && params.dateRange !== 'ALL') {
    const now = new Date();
    const pastDate = new Date(now);
    if (params.dateRange === '7d') pastDate.setDate(now.getDate() - 7);
    else if (params.dateRange === '30d') pastDate.setDate(now.getDate() - 30);
    else if (params.dateRange === '90d' || params.dateRange === '3m') pastDate.setDate(now.getDate() - 90);
    else if (params.dateRange === '6m') pastDate.setMonth(now.getMonth() - 6);
    else if (params.dateRange === '1y') pastDate.setFullYear(now.getFullYear() - 1);
    filtered = filtered.filter((c) => new Date(c.submittedAt).getTime() >= pastDate.getTime());
  }
  if (params.search && String(params.search).trim() !== '') {
    const q = String(params.search).trim().toLowerCase();
    filtered = filtered.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.complaintNumber.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        (c.assignedDepartment && c.assignedDepartment.toLowerCase().includes(q)) ||
        (c.assignedStaff && c.assignedStaff.toLowerCase().includes(q)) ||
        (c.user?.name && c.user.name.toLowerCase().includes(q)) ||
        (c.user?.mobile && c.user.mobile.toLowerCase().includes(q))
    );
  }

  return filtered;
}

export const mockService = {
  login: async (identifier: string, _password: string) => {
    initMockStorage();
    const users = getUsers();
    const cleanId = identifier.trim().toLowerCase();

    let user = users.find(
      (u) => u.email.toLowerCase() === cleanId || u.mobile === cleanId
    );

    if (!user && (cleanId.includes('admin') || cleanId.includes('officer'))) {
      user = users.find((u) => u.role === 'ADMIN');
    } else if (!user && (cleanId.includes('staff') || cleanId.includes('engineer') || cleanId.includes('inspector'))) {
      user = users.find((u) => u.role === 'STAFF');
    }

    if (!user) {
      user = users.find((u) => u.role === 'CITIZEN') || users[0];
    }

    const token = `mock-token-${user.id}-${Date.now()}`;
    localStorage.setItem(STORAGE_CURRENT_USER, JSON.stringify(user));

    return {
      success: true,
      token,
      user,
      message: 'Login successful (Demo Mode)',
    };
  },

  register: async (payload: any) => {
    initMockStorage();
    const users = getUsers();
    const newUser: User & { password?: string } = {
      id: `usr-cit-${Date.now()}`,
      name: payload.name || 'Citizen User',
      email: payload.email || `citizen${Date.now()}@example.com`,
      mobile: payload.mobile || '9800000000',
      address: payload.address || 'Gram Panchayat Area',
      role: 'CITIZEN',
      password: payload.password,
      createdAt: new Date().toISOString(),
      unreadNotificationsCount: 1,
      totalComplaintsCount: 0,
    };

    users.push(newUser);
    setStored(STORAGE_USERS, users);

    const token = `mock-token-${newUser.id}-${Date.now()}`;
    localStorage.setItem(STORAGE_CURRENT_USER, JSON.stringify(newUser));

    return {
      success: true,
      token,
      user: newUser,
      message: 'Registration successful (Demo Mode)',
    };
  },

  getProfile: async () => {
    initMockStorage();
    const stored = localStorage.getItem(STORAGE_CURRENT_USER);
    if (stored) {
      try {
        const user = JSON.parse(stored);
        return { success: true, data: user };
      } catch {}
    }
    const users = getUsers();
    return { success: true, data: users[1] || users[0] };
  },

  updateProfile: async (payload: any) => {
    initMockStorage();
    const users = getUsers();
    const current = await mockService.getProfile();
    const currentId = current.data?.id;

    const idx = users.findIndex((u) => u.id === currentId);
    if (idx !== -1) {
      users[idx] = { ...users[idx], ...payload };
      setStored(STORAGE_USERS, users);
      localStorage.setItem(STORAGE_CURRENT_USER, JSON.stringify(users[idx]));
      return { success: true, data: users[idx] };
    }
    return { success: true, data: { ...current.data, ...payload } };
  },

  getStats: async (): Promise<{ success: boolean; data: PortalStats }> => {
    initMockStorage();
    const list = getComplaints().map((c) => enrichComplaint(c, undefined, false));
    const total = list.length;
    const resolved = list.filter((c) => c.status === 'RESOLVED').length;
    const inProgress = list.filter((c) => c.status === 'IN_PROGRESS').length;
    const assigned = list.filter((c) => c.status === 'ASSIGNED').length;
    const pending = list.filter((c) => ['SUBMITTED', 'UNDER_REVIEW'].includes(c.status)).length;
    const officiallyVerifiedComplaints = list.filter(
      (c) => c.verificationStatus === 'OFFICIALLY_VERIFIED'
    ).length;
    const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;

    return {
      success: true,
      data: {
        totalComplaints: total,
        resolvedComplaints: resolved,
        inProgressComplaints: inProgress,
        pendingComplaints: pending,
        assignedComplaints: assigned,
        officiallyVerifiedComplaints,
        resolutionRate,
      },
    };
  },

  trackComplaint: async (complaintNumber: string) => {
    initMockStorage();
    const list = getComplaints();
    const c = list.find(
      (item) => item.complaintNumber.toUpperCase() === complaintNumber.trim().toUpperCase()
    );

    if (!c) {
      throw new Error(`Complaint ${complaintNumber} not found.`);
    }

    return {
      success: true,
      data: enrichComplaint(c, undefined, false),
    };
  },

  getCommunityComplaints: async (params: any = {}) => {
    initMockStorage();
    const activeUser = getActiveUserFromStorage();
    let list = getComplaints().map((c) => enrichComplaint(c, activeUser?.id, false));

    if (!params.status || params.status === 'ALL') {
      list = list.filter((c) => c.status !== 'REJECTED');
    } else if (params.status === 'OPEN') {
      list = list.filter((c) => c.status !== 'RESOLVED' && c.status !== 'REJECTED');
    }

    const filtered = applyComplaintFilters(
      list,
      params.status === 'OPEN' ? { ...params, status: 'PENDING,ACTIVE' } : params
    );

    if (params.sortBy === 'newest') {
      filtered.sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());
    } else {
      filtered.sort(
        (a, b) =>
          (b.voteCount ?? 0) - (a.voteCount ?? 0) ||
          new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
      );
    }

    const page = Math.max(1, Number(params.page) || 1);
    const limit = Math.max(1, Number(params.limit) || 12);
    const paginated = filtered.slice((page - 1) * limit, page * limit);

    return {
      success: true,
      data: paginated,
      pagination: {
        total: filtered.length,
        page,
        limit,
        totalPages: Math.ceil(filtered.length / limit) || 1,
      },
    };
  },

  getCommunityComplaintById: async (id: string) => {
    initMockStorage();
    const activeUser = getActiveUserFromStorage();
    const list = getComplaints();
    const c = list.find((item) => item.id === id || item.complaintNumber === id);
    if (!c) throw new Error('Complaint not found');
    return {
      success: true,
      data: enrichComplaint(c, activeUser?.id, false),
    };
  },

  getSimilarComplaints: async (params: { category?: string; search?: string } = {}) => {
    initMockStorage();
    const activeUser = getActiveUserFromStorage();
    let list = getComplaints()
      .filter((c) => !['RESOLVED', 'REJECTED'].includes(c.status))
      .map((c) => enrichComplaint(c, activeUser?.id, false));

    if (params.category && params.category !== 'ALL') {
      list = list.filter((c) => c.category === params.category);
    }

    if (params.search && params.search.trim().length >= 3) {
      const stopWords = new Set(['near', 'the', 'and', 'for', 'with', 'road', 'ward', 'issue', 'problem']);
      const keywords = params.search
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .map((w) => w.replace(/[^a-z0-9]/g, ''))
        .filter((w) => w.length >= 3 && !stopWords.has(w));
      if (keywords.length > 0) {
        list = list.filter((c) =>
          keywords.some(
            (kw) =>
              c.title.toLowerCase().includes(kw) ||
              c.location.toLowerCase().includes(kw) ||
              c.description.toLowerCase().includes(kw)
          )
        );
      }
    }

    list.sort((a, b) => (b.voteCount ?? 0) - (a.voteCount ?? 0));
    return {
      success: true,
      data: list.slice(0, 3),
    };
  },

  corroborateComplaint: async (id: string, responseType: CorroborationResponseType = 'I_FACE_THIS_TOO') => {
    initMockStorage();
    const activeUser = getActiveUserFromStorage();
    if (!activeUser) throw new Error('Please log in as a citizen to corroborate issues.');
    if (activeUser.role !== 'CITIZEN') {
      throw new Error('Only registered citizens can submit community corroboration responses.');
    }

    const list = getComplaints();
    const idx = list.findIndex((item) => item.id === id || item.complaintNumber === id);
    if (idx === -1) throw new Error('Complaint not found');
    const c = list[idx];
    if (c.userId === activeUser.id) {
      throw new Error('You cannot corroborate your own complaint; fellow citizens verify it.');
    }
    if (c.status === 'RESOLVED' || c.status === 'REJECTED') {
      throw new Error('Community corroboration is closed for resolved or rejected complaints.');
    }

    const corrMap = getCorroborationsMap();
    const existingList = corrMap[c.id] || [];
    const now = new Date().toISOString();
    const userIdx = existingList.findIndex((item) => item.userId === activeUser.id);

    if (userIdx !== -1) {
      existingList[userIdx] = {
        ...existingList[userIdx],
        responseType,
        isLegacy: false,
        updatedAt: now,
      };
    } else {
      existingList.push({
        userId: activeUser.id,
        responseType,
        isLegacy: false,
        createdAt: now,
        updatedAt: now,
      });
    }

    corrMap[c.id] = existingList;
    setStored(STORAGE_CORROBORATIONS, corrMap);

    const enriched = enrichComplaint(c, activeUser.id, false);
    const syncedStatus = enriched.verificationStatus || 'AWAITING_COMMUNITY_INPUT';
    if (c.verificationStatus !== syncedStatus) {
      list[idx].verificationStatus = syncedStatus;
      setStored(STORAGE_COMPLAINTS, list);
    }

    const milestoneCount = enriched.gramSureSummary?.totalResponses || 0;
    if (CORROBORATION_MILESTONES.includes(milestoneCount as any)) {
      const milestone = milestoneCount;
      addMockNotification(
        c.userId,
        c.id,
        `CORROBORATION_MILESTONE_${milestone}`,
        'Community Corroboration Milestone',
        `Your complaint ${c.complaintNumber} has been corroborated by ${milestone} citizens.`,
        `CORROBORATION_MILESTONE_${milestone}`
      );
    }

    return {
      success: true,
      message: userIdx !== -1 ? 'Your corroboration response was updated.' : 'Thank you! Your corroboration has been recorded.',
      data: {
        complaintId: c.id,
        voted: true,
        voteCount: enriched.voteCount ?? 0,
        userResponseType: responseType,
        verificationStatus: syncedStatus,
        gramSureSummary: enriched.gramSureSummary!,
        credibility: enriched.credibility,
      },
    };
  },

  withdrawCorroboration: async (id: string) => {
    initMockStorage();
    const activeUser = getActiveUserFromStorage();
    if (!activeUser) throw new Error('Please log in as a citizen to manage your corroboration.');
    if (activeUser.role !== 'CITIZEN') {
      throw new Error('Only registered citizens can manage community corroboration responses.');
    }

    const list = getComplaints();
    const idx = list.findIndex((item) => item.id === id || item.complaintNumber === id);
    if (idx === -1) throw new Error('Complaint not found');
    const c = list[idx];
    if (c.status === 'RESOLVED' || c.status === 'REJECTED') {
      throw new Error('Cannot modify corroboration on resolved or rejected complaints.');
    }

    const corrMap = getCorroborationsMap();
    const currentList = corrMap[c.id] || [];
    corrMap[c.id] = currentList.filter((item) => item.userId !== activeUser.id);
    setStored(STORAGE_CORROBORATIONS, corrMap);

    const enriched = enrichComplaint(c, activeUser.id, false);
    const syncedStatus = enriched.verificationStatus || 'AWAITING_COMMUNITY_INPUT';
    if (c.verificationStatus !== syncedStatus) {
      list[idx].verificationStatus = syncedStatus;
      setStored(STORAGE_COMPLAINTS, list);
    }

    return {
      success: true,
      message: 'Your corroboration response has been withdrawn.',
      data: {
        complaintId: c.id,
        voted: false,
        voteCount: enriched.voteCount ?? 0,
        userResponseType: null,
        verificationStatus: syncedStatus,
        gramSureSummary: enriched.gramSureSummary!,
        credibility: enriched.credibility,
      },
    };
  },

  toggleVote: async (id: string) => {
    initMockStorage();
    const activeUser = getActiveUserFromStorage();
    if (!activeUser) throw new Error('Please log in as a citizen to confirm issues.');
    const corrMap = getCorroborationsMap();
    const list = getComplaints();
    const c = list.find((item) => item.id === id || item.complaintNumber === id);
    if (!c) throw new Error('Complaint not found');

    const already = (corrMap[c.id] || []).some((v) => v.userId === activeUser.id);
    return already
      ? mockService.withdrawCorroboration(c.id)
      : mockService.corroborateComplaint(c.id, 'I_FACE_THIS_TOO');
  },

  getSupportingEvidence: async (id: string) => {
    initMockStorage();
    const list = getComplaints();
    const c = list.find((item) => item.id === id || item.complaintNumber === id);
    if (!c) throw new Error('Complaint not found');
    const evidence = getAllEvidence()
      .filter((ev) => ev.complaintId === c.id)
      .map((ev) => sanitizeEvidenceItem(ev, getActiveUserFromStorage()?.id, true))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return { success: true, data: evidence };
  },

  submitSupportingEvidence: async (id: string, formData: FormData) => {
    initMockStorage();
    const activeUser = getActiveUserFromStorage();
    if (!activeUser) throw new Error('Please log in to submit supporting evidence.');
    if (!['CITIZEN', 'ADMIN', 'STAFF'].includes(activeUser.role)) {
      throw new Error('Unauthorized role.');
    }

    const list = getComplaints();
    const idx = list.findIndex((item) => item.id === id || item.complaintNumber === id);
    if (idx === -1) throw new Error('Complaint not found');
    const c = list[idx];
    if (c.status === 'RESOLVED' || c.status === 'REJECTED') {
      throw new Error('Cannot add evidence to closed complaints.');
    }

    const explanation = String(formData.get('explanation') || '').trim();
    if (explanation.length < 10 || explanation.length > 600) {
      throw new Error('Please provide a clear observation explanation (10 to 600 characters).');
    }

    const observedAt = String(formData.get('observedAt') || '').trim();
    if (!observedAt || Number.isNaN(new Date(observedAt).getTime())) {
      throw new Error('Please record when you observed this problem.');
    }

    const landmarkRaw = String(formData.get('landmark') || '').trim();
    const latRaw = formData.get('latitude');
    const lngRaw = formData.get('longitude');
    const latitude = latRaw !== null && latRaw !== '' ? Number(latRaw) : null;
    const longitude = lngRaw !== null && lngRaw !== '' ? Number(lngRaw) : null;

    const allEvidence = getAllEvidence();
    const duplicate = allEvidence.some(
      (ev) =>
        ev.complaintId === c.id &&
        ev.user?.id === activeUser.id &&
        ev.explanation.trim().toLowerCase() === explanation.toLowerCase()
    );
    if (duplicate) {
      throw new Error('Duplicate supporting evidence submission detected.');
    }

    const rawFile = formData.get('image');
    let imageUrl: string | null = null;
    if (rawFile instanceof File && rawFile.size > 0) {
      imageUrl = await fileToPreviewUrl(rawFile);
    }

    const newEvidence: SupportingEvidenceItem = {
      id: `ev-${Date.now()}`,
      complaintId: c.id,
      imageUrl,
      explanation,
      observedAt: new Date(observedAt).toISOString(),
      landmark: landmarkRaw || null,
      latitude: latitude !== null && !Number.isNaN(latitude) ? latitude : null,
      longitude: longitude !== null && !Number.isNaN(longitude) ? longitude : null,
      createdAt: new Date().toISOString(),
      isOwnEvidence: true,
      user: {
        id: activeUser.id,
        name: activeUser.name,
        role: activeUser.role,
      },
    };

    allEvidence.unshift(newEvidence);
    setStored(STORAGE_EVIDENCE, allEvidence);

    const enriched = enrichComplaint(c, activeUser.id, false);
    const syncedStatus = enriched.verificationStatus || 'AWAITING_COMMUNITY_INPUT';
    if (c.verificationStatus !== syncedStatus) {
      list[idx].verificationStatus = syncedStatus;
      setStored(STORAGE_COMPLAINTS, list);
    }

    return {
      success: true,
      message: 'Supporting evidence added successfully.',
      data: {
        evidence: sanitizeEvidenceItem(newEvidence),
        verificationStatus: syncedStatus,
        gramSureSummary: enriched.gramSureSummary!,
      },
    };
  },

  deleteSupportingEvidence: async (id: string, evidenceId: string) => {
    initMockStorage();
    const activeUser = getActiveUserFromStorage();
    if (!activeUser) throw new Error('Authentication required.');
    const list = getComplaints();
    const idx = list.findIndex((item) => item.id === id || item.complaintNumber === id);
    if (idx === -1) throw new Error('Complaint not found');
    const c = list[idx];

    const allEvidence = getAllEvidence();
    const target = allEvidence.find((ev) => ev.id === evidenceId && ev.complaintId === c.id);
    if (!target) throw new Error('Evidence item not found.');

    const ownerId = target.user?.id;
    if (ownerId !== activeUser.id && activeUser.role !== 'ADMIN') {
      throw new Error('You can only delete supporting evidence you submitted.');
    }

    const remaining = allEvidence.filter((ev) => ev.id !== evidenceId);
    setStored(STORAGE_EVIDENCE, remaining);

    const enriched = enrichComplaint(c, activeUser.id, false);
    const syncedStatus = enriched.verificationStatus || 'AWAITING_COMMUNITY_INPUT';
    list[idx].verificationStatus = syncedStatus;
    setStored(STORAGE_COMPLAINTS, list);

    return {
      success: true,
      message: 'Supporting evidence removed.',
      data: {
        verificationStatus: syncedStatus,
      },
    };
  },

  getComplaints: async (params: any = {}) => {
    initMockStorage();
    let list = getComplaints();
    const profile = await mockService.getProfile();
    const currentUserId = profile.data?.id;

    if (profile.data?.role === 'CITIZEN') {
      list = list.filter((c) => c.userId === currentUserId || c.user?.email === profile.data?.email);
    }

    const filtered = applyComplaintFilters(list, params).map((c) => enrichComplaint(c, currentUserId));
    const page = Math.max(1, Number(params.page) || 1);
    const limit = Math.max(1, Number(params.limit) || 10);
    const paginated = filtered.slice((page - 1) * limit, page * limit);

    return {
      success: true,
      data: paginated,
      pagination: {
        total: filtered.length,
        page,
        limit,
        totalPages: Math.ceil(filtered.length / limit) || 1,
      },
    };
  },

  getComplaintById: async (id: string) => {
    initMockStorage();
    const activeUser = getActiveUserFromStorage();
    const list = getComplaints();
    const c = list.find((item) => item.id === id || item.complaintNumber === id);
    if (!c) throw new Error('Complaint not found');
    return { success: true, data: enrichComplaint(c, activeUser?.id) };
  },

  createComplaint: async (formData: FormData) => {
    initMockStorage();
    const list = getComplaints();
    const profile = await mockService.getProfile();
    const currentUser = profile.data;

    const year = new Date().getFullYear();
    const maxSeq = list.reduce((max, item) => {
      const m = item.complaintNumber.match(/^GP-\d{4}-(\d+)$/);
      return m ? Math.max(max, parseInt(m[1], 10)) : max;
    }, 0);
    const complaintNumber = `GP-${year}-${String(maxSeq + 1).padStart(4, '0')}`;
    const newId = `cmp-${Date.now()}`;

    const title = (formData.get('title') as string) || 'Civic Issue';
    const category = (formData.get('category') as any) || 'Other';
    const description = (formData.get('description') as string) || '';
    const location = (formData.get('location') as string) || 'Ward Area';
    // Priority is exclusively set by Admin triage; citizen submissions start at MEDIUM
    const priority: ComplaintPriority = 'MEDIUM';
    const latitude = formData.get('latitude') ? Number(formData.get('latitude')) : 18.5204;
    const longitude = formData.get('longitude') ? Number(formData.get('longitude')) : 73.8567;
    const rawFile = formData.get('image');
    const imageUrl =
      rawFile instanceof File && rawFile.size > 0
        ? await fileToPreviewUrl(rawFile)
        : null;

    const newComplaint: Complaint = {
      id: newId,
      complaintNumber,
      userId: currentUser?.id || 'usr-cit-1',
      category,
      title,
      description,
      location,
      latitude,
      longitude,
      imageUrl,
      priority,
      status: 'SUBMITTED',
      assignedDepartment: null,
      assignedStaff: null,
      submittedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      resolvedAt: null,
      user: {
        id: currentUser?.id,
        name: currentUser?.name || 'Citizen',
        email: currentUser?.email,
        mobile: currentUser?.mobile,
        address: currentUser?.address,
      },
      statusHistory: [
        {
          id: `sh-${Date.now()}`,
          complaintId: newId,
          status: 'SUBMITTED',
          remarks: 'Complaint submitted by citizen via Digital Portal.',
          changedBy: currentUser?.name || 'Citizen',
          createdAt: new Date().toISOString(),
        },
      ],
      feedback: null,
    };

    list.unshift(newComplaint);
    setStored(STORAGE_COMPLAINTS, list);

    return {
      success: true,
      data: newComplaint,
      message: 'Complaint submitted successfully.',
    };
  },

  submitFeedback: async (id: string, payload: { rating: number; comment?: string }) => {
    initMockStorage();
    const list = getComplaints();
    const idx = list.findIndex((c) => c.id === id || c.complaintNumber === id);
    if (idx !== -1) {
      list[idx].feedback = {
        id: `fb-${Date.now()}`,
        complaintId: list[idx].id,
        userId: list[idx].userId,
        rating: payload.rating,
        comment: payload.comment || null,
        createdAt: new Date().toISOString(),
      };
      setStored(STORAGE_COMPLAINTS, list);
    }
    return { success: true, message: 'Feedback recorded successfully.' };
  },

  // Admin APIs
  getAdminDashboard: async (): Promise<{ success: boolean; data: AdminDashboardData }> => {
    initMockStorage();
    const list = getComplaints().map((c) => enrichComplaint(c));
    const users = getUsers();
    const total = list.length;
    const submitted = list.filter((c) => c.status === 'SUBMITTED').length;
    const underReview = list.filter((c) => c.status === 'UNDER_REVIEW').length;
    const pendingReview = submitted + underReview;
    const assigned = list.filter((c) => c.status === 'ASSIGNED').length;
    const inProgress = list.filter((c) => c.status === 'IN_PROGRESS').length;
    const activeComplaints = assigned + inProgress;
    const resolved = list.filter((c) => c.status === 'RESOLVED').length;
    const rejected = list.filter((c) => c.status === 'REJECTED').length;

    const priorityCounts = {
      HIGH: list.filter((c) => c.priority === 'HIGH').length,
      MEDIUM: list.filter((c) => c.priority === 'MEDIUM').length,
      LOW: list.filter((c) => c.priority === 'LOW').length,
    };

    const isPending = (c: Complaint) => c.status === 'SUBMITTED' || c.status === 'UNDER_REVIEW';
    const highPriorityPending = list.filter((c) => c.priority === 'HIGH' && isPending(c)).length;
    const mediumPriorityPending = list.filter((c) => c.priority === 'MEDIUM' && isPending(c)).length;
    const lowPriorityPending = list.filter((c) => c.priority === 'LOW' && isPending(c)).length;
    const totalVotes = list.reduce((sum, c) => sum + (c.voteCount ?? 0), 0);
    const communityEscalatedPending = list.filter(
      (c) => isPending(c) && (c.voteCount ?? 0) >= 5
    ).length;

    const allInspections = getAllInspections();
    const allEvidence = getAllEvidence();
    const verificationCounts = {
      AWAITING_COMMUNITY_INPUT: list.filter(
        (c) => (c.verificationStatus || 'AWAITING_COMMUNITY_INPUT') === 'AWAITING_COMMUNITY_INPUT'
      ).length,
      COMMUNITY_CORROBORATED: list.filter(
        (c) => c.verificationStatus === 'COMMUNITY_CORROBORATED'
      ).length,
      FIELD_VERIFICATION_REQUIRED: list.filter(
        (c) => c.verificationStatus === 'FIELD_VERIFICATION_REQUIRED'
      ).length,
      OFFICIALLY_VERIFIED: list.filter(
        (c) => c.verificationStatus === 'OFFICIALLY_VERIFIED'
      ).length,
    };
    const pendingInspectionsCount = allInspections.filter((i) => i.status === 'ASSIGNED').length;
    const submittedFindingsCount = allInspections.filter((i) => i.status === 'SUBMITTED').length;

    const totalCitizens = users.filter((u) => u.role === 'CITIZEN').length;
    const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;

    return {
      success: true,
      data: {
        totalComplaints: total,
        submitted,
        underReview,
        pendingReview,
        assigned,
        inProgress,
        activeComplaints,
        resolved,
        rejected,
        totalCitizens,
        totalVotes,
        communityEscalatedPending,
        verificationCounts,
        pendingInspectionsCount,
        submittedFindingsCount,
        totalEvidenceCount: allEvidence.length,
        resolutionRate,
        priorityCounts,
        highPriorityPending,
        mediumPriorityPending,
        lowPriorityPending,
        recentComplaints: list.slice(0, 6),
      },
    };
  },

  getAdminComplaints: async (params: any = {}) => {
    initMockStorage();
    const filtered = applyComplaintFilters(getComplaints(), params).map((c) => enrichComplaint(c));
    if (params.sortBy === 'votes') {
      filtered.sort(
        (a, b) =>
          (b.voteCount ?? 0) - (a.voteCount ?? 0) ||
          new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
      );
    }
    const page = Math.max(1, Number(params.page) || 1);
    const limit = Math.max(1, Number(params.limit) || 10);
    const paginated = filtered.slice((page - 1) * limit, page * limit);

    return {
      success: true,
      data: paginated,
      pagination: {
        total: filtered.length,
        page,
        limit,
        totalPages: Math.ceil(filtered.length / limit) || 1,
      },
    };
  },

  updatePriority: async (
    id: string,
    payload: { priority: ComplaintPriority; remarks?: string }
  ) => {
    initMockStorage();
    const list = getComplaints();
    const idx = list.findIndex((c) => c.id === id || c.complaintNumber === id);
    if (idx === -1) throw new Error('Complaint not found');

    const complaint = list[idx];
    const targetPriority = normalizePriority(payload.priority);
    const oldPriority = complaint.priority;
    complaint.priority = targetPriority;
    complaint.updatedAt = new Date().toISOString();

    if (!complaint.statusHistory) complaint.statusHistory = [];
    complaint.statusHistory.push({
      id: `sh-${Date.now()}`,
      complaintId: complaint.id,
      status: complaint.status,
      remarks: `Priority updated from ${oldPriority} to ${targetPriority}.${payload.remarks ? ` ${payload.remarks}` : ''}`,
      changedBy: 'Rajesh Shinde (Officer)',
      createdAt: new Date().toISOString(),
    });

    list[idx] = complaint;
    setStored(STORAGE_COMPLAINTS, list);
    return { success: true, data: enrichComplaint(complaint, getActiveUserFromStorage()?.id) };
  },

  updateStatus: async (
    id: string,
    payload: { status: ComplaintStatus; priority?: ComplaintPriority; remarks?: string }
  ) => {
    initMockStorage();
    const list = getComplaints();
    const idx = list.findIndex((c) => c.id === id || c.complaintNumber === id);
    if (idx === -1) throw new Error('Complaint not found');

    const complaint = list[idx];
    const validTransitions: Record<string, string[]> = {
      SUBMITTED: ['UNDER_REVIEW', 'ASSIGNED', 'IN_PROGRESS', 'REJECTED'],
      UNDER_REVIEW: ['ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'REJECTED'],
      ASSIGNED: ['UNDER_REVIEW', 'IN_PROGRESS', 'RESOLVED', 'REJECTED'],
      IN_PROGRESS: ['ASSIGNED', 'RESOLVED', 'REJECTED'],
      RESOLVED: ['UNDER_REVIEW', 'IN_PROGRESS'],
      REJECTED: ['UNDER_REVIEW', 'SUBMITTED'],
    };
    if (
      complaint.status !== payload.status &&
      !(validTransitions[complaint.status] || []).includes(payload.status)
    ) {
      throw new Error(`Invalid status transition from "${complaint.status}" to "${payload.status}".`);
    }

    complaint.status = payload.status;
    if (payload.priority) {
      complaint.priority = normalizePriority(payload.priority);
    }
    complaint.updatedAt = new Date().toISOString();
    if (payload.status === 'RESOLVED') {
      complaint.resolvedAt = new Date().toISOString();
    } else if (payload.status === 'REJECTED') {
      complaint.resolvedAt = null;
    }

    if (!complaint.statusHistory) complaint.statusHistory = [];
    complaint.statusHistory.push({
      id: `sh-${Date.now()}`,
      complaintId: complaint.id,
      status: payload.status,
      remarks: payload.remarks || `Status transitioned to ${payload.status}`,
      changedBy: 'Rajesh Shinde (Officer)',
      createdAt: new Date().toISOString(),
    });

    list[idx] = complaint;
    setStored(STORAGE_COMPLAINTS, list);
    return { success: true, data: enrichComplaint(complaint, getActiveUserFromStorage()?.id) };
  },

  assignComplaint: async (
    id: string,
    payload: {
      assignedDepartment: string;
      assignedStaff: string;
      priority?: ComplaintPriority;
      remarks?: string;
    }
  ) => {
    initMockStorage();
    const list = getComplaints();
    const idx = list.findIndex((c) => c.id === id || c.complaintNumber === id);
    if (idx === -1) throw new Error('Complaint not found');

    const complaint = list[idx];
    complaint.assignedDepartment = payload.assignedDepartment;
    complaint.assignedStaff = payload.assignedStaff;
    if (payload.priority) {
      complaint.priority = normalizePriority(payload.priority);
    }
    if (complaint.status === 'SUBMITTED' || complaint.status === 'UNDER_REVIEW') {
      complaint.status = 'ASSIGNED';
    }
    complaint.updatedAt = new Date().toISOString();

    if (!complaint.statusHistory) complaint.statusHistory = [];
    complaint.statusHistory.push({
      id: `sh-${Date.now()}`,
      complaintId: complaint.id,
      status: complaint.status,
      remarks:
        payload.remarks || `Assigned to ${payload.assignedDepartment} (${payload.assignedStaff})`,
      changedBy: 'Rajesh Shinde (Officer)',
      createdAt: new Date().toISOString(),
    });

    list[idx] = complaint;
    setStored(STORAGE_COMPLAINTS, list);
    return { success: true, data: enrichComplaint(complaint, getActiveUserFromStorage()?.id) };
  },

  getStaffList: async () => {
    initMockStorage();
    const staff = getUsers()
      .filter((u) => u.role === 'STAFF' || u.role === 'ADMIN')
      .map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        department: u.department || 'General Administration',
      }));
    return { success: true, data: staff };
  },

  assignFieldInspection: async (
    id: string,
    payload: { staffId: string; assignmentNotes?: string }
  ) => {
    initMockStorage();
    const activeUser = getActiveUserFromStorage();
    if (!activeUser || activeUser.role !== 'ADMIN') {
      throw new Error('Only administrators can assign field inspections.');
    }

    const list = getComplaints();
    const idx = list.findIndex((c) => c.id === id || c.complaintNumber === id);
    if (idx === -1) throw new Error('Complaint not found');
    const complaint = list[idx];

    const users = getUsers();
    const staffMember = users.find((u) => u.id === payload.staffId && (u.role === 'STAFF' || u.role === 'ADMIN'));
    if (!staffMember) throw new Error('Assigned staff member not found or lacks STAFF/ADMIN role.');

    const inspections = getAllInspections();
    const now = new Date().toISOString();
    const newInspection: FieldInspectionItem = {
      id: `ins-${Date.now()}`,
      complaintId: complaint.id,
      assignedById: activeUser.id,
      staffId: staffMember.id,
      assignmentNotes: payload.assignmentNotes?.trim() || null,
      status: 'ASSIGNED',
      assignedAt: now,
      staff: {
        id: staffMember.id,
        name: staffMember.name,
        department: staffMember.department || null,
        role: staffMember.role,
      },
      assignedBy: {
        id: activeUser.id,
        name: activeUser.name,
      },
    };
    inspections.unshift(newInspection);
    setStored(STORAGE_INSPECTIONS, inspections);

    complaint.verificationStatus = 'FIELD_VERIFICATION_REQUIRED';
    complaint.updatedAt = now;
    if (!complaint.statusHistory) complaint.statusHistory = [];
    complaint.statusHistory.push({
      id: `sh-${Date.now()}`,
      complaintId: complaint.id,
      status: complaint.status,
      remarks: `Field verification requested: assigned to ${staffMember.name}.${payload.assignmentNotes ? ` ${payload.assignmentNotes}` : ''}`,
      changedBy: activeUser.name,
      createdAt: now,
    });
    list[idx] = complaint;
    setStored(STORAGE_COMPLAINTS, list);

    addMockNotification(
      complaint.userId,
      complaint.id,
      'INSPECTION_ASSIGNED',
      'Field Inspection Scheduled',
      `Gram Panchayat assigned ${staffMember.name} to inspect ${complaint.complaintNumber}.`
    );
    addMockNotification(
      staffMember.id,
      complaint.id,
      'STAFF_INSPECTION_ASSIGNED',
      'New Field Inspection Assigned',
      `You have been assigned to inspect complaint ${complaint.complaintNumber} at ${complaint.location}.`
    );

    return {
      success: true,
      message: 'Field inspection assigned successfully.',
      data: newInspection,
    };
  },

  submitOfficialVerification: async (
    id: string,
    payload: {
      decision: OfficialVerificationDecisionType;
      remarks: string;
      inspectionId?: string;
    }
  ) => {
    initMockStorage();
    const activeUser = getActiveUserFromStorage();
    if (!activeUser || activeUser.role !== 'ADMIN') {
      throw new Error('Only administrators can record official verification decisions.');
    }

    const remarks = String(payload.remarks || '').trim();
    if (remarks.length < 5) {
      throw new Error('Official remarks (at least 5 characters) are required.');
    }

    const list = getComplaints();
    const idx = list.findIndex((c) => c.id === id || c.complaintNumber === id);
    if (idx === -1) throw new Error('Complaint not found');
    const complaint = list[idx];

    const inspections = getAllInspections();
    const now = new Date().toISOString();
    if (payload.inspectionId) {
      const insIdx = inspections.findIndex((ins) => ins.id === payload.inspectionId && ins.complaintId === complaint.id);
      if (insIdx !== -1 && inspections[insIdx].status === 'SUBMITTED') {
        inspections[insIdx] = {
          ...inspections[insIdx],
          status: 'REVIEWED',
          updatedAt: now,
        };
      }
    } else {
      inspections.forEach((ins, insIdx) => {
        if (ins.complaintId === complaint.id && ins.status === 'SUBMITTED') {
          inspections[insIdx] = { ...ins, status: 'REVIEWED', updatedAt: now };
        }
      });
    }
    setStored(STORAGE_INSPECTIONS, inspections);

    const corrs = getCorroborationsMap()[complaint.id] || [];
    const evCount = getAllEvidence().filter((ev) => ev.complaintId === complaint.id).length;

    let resultingStatus: GramSureVerificationStatus;
    if (payload.decision === 'OFFICIALLY_VERIFIED') {
      resultingStatus = 'OFFICIALLY_VERIFIED';
    } else if (payload.decision === 'REINSPECTION_REQUESTED') {
      resultingStatus = 'FIELD_VERIFICATION_REQUIRED';
    } else {
      resultingStatus = deriveVerificationStatus({
        officialVerificationOutcome: 'INCONCLUSIVE',
        latestInspectionStatus: inspections[0]?.status || null,
        totalResponses: corrs.length,
        supportingEvidenceCount: evCount,
        complaintStatus: complaint.status,
      });
    }

    const decisions = getAllDecisions();
    const newDecision: VerificationDecisionItem = {
      id: `vd-${Date.now()}`,
      complaintId: complaint.id,
      adminId: activeUser.id,
      decision: payload.decision,
      resultingStatus,
      remarks,
      inspectionId: payload.inspectionId || null,
      createdAt: now,
      admin: {
        id: activeUser.id,
        name: activeUser.name,
      },
    };
    decisions.unshift(newDecision);
    setStored(STORAGE_DECISIONS, decisions);

    // Do NOT auto-transition complaint status to RESOLVED or change priority
    complaint.verificationStatus = resultingStatus;
    complaint.officialVerificationOutcome = payload.decision;
    complaint.officialVerifiedAt = now;
    complaint.updatedAt = now;
    if (!complaint.statusHistory) complaint.statusHistory = [];
    complaint.statusHistory.push({
      id: `sh-${Date.now()}`,
      complaintId: complaint.id,
      status: complaint.status,
      remarks: `GramSure Official Verification (${payload.decision}): ${remarks}`,
      changedBy: activeUser.name,
      createdAt: now,
    });
    list[idx] = complaint;
    setStored(STORAGE_COMPLAINTS, list);

    addMockNotification(
      complaint.userId,
      complaint.id,
      'OFFICIAL_VERIFICATION_DECISION',
      'Official Verification Decision Recorded',
      `Verification outcome for ${complaint.complaintNumber}: ${payload.decision.replace(/_/g, ' ')}. Remarks: ${remarks}`
    );

    return {
      success: true,
      message: 'Official verification decision recorded.',
      data: {
        decision: newDecision,
        complaint: enrichComplaint(complaint, activeUser.id),
      },
    };
  },

  getStaffInspections: async (params: { status?: string } = {}) => {
    initMockStorage();
    const activeUser = getActiveUserFromStorage();
    if (!activeUser || !['STAFF', 'ADMIN'].includes(activeUser.role)) {
      throw new Error('Access denied: only authorised staff or administrators can view field inspections.');
    }

    const complaintsMap = new Map(getComplaints().map((c) => [c.id, enrichComplaint(c, activeUser.id)]));
    let inspections = getAllInspections();
    if (activeUser.role === 'STAFF') {
      inspections = inspections.filter((ins) => ins.staffId === activeUser.id);
    }
    if (params.status && params.status !== 'ALL') {
      inspections = inspections.filter((ins) => ins.status === params.status);
    }

    const enriched = inspections
      .sort((a, b) => new Date(b.assignedAt).getTime() - new Date(a.assignedAt).getTime())
      .map((ins) => ({
        ...ins,
        complaint: complaintsMap.get(ins.complaintId),
      }));

    return {
      success: true,
      data: enriched,
    };
  },

  submitInspectionFinding: async (inspectionId: string, formData: FormData) => {
    initMockStorage();
    const activeUser = getActiveUserFromStorage();
    if (!activeUser || !['STAFF', 'ADMIN'].includes(activeUser.role)) {
      throw new Error('Access denied: citizens cannot submit field inspection findings.');
    }

    const inspections = getAllInspections();
    const insIdx = inspections.findIndex((ins) => ins.id === inspectionId);
    if (insIdx === -1) throw new Error('Field inspection assignment not found.');
    const existing = inspections[insIdx];

    if (activeUser.role === 'STAFF' && existing.staffId !== activeUser.id) {
      throw new Error('You can only submit findings for inspections assigned to you.');
    }

    const finding = String(formData.get('finding') || '') as InspectionFinding;
    if (!['CONFIRMED', 'PARTIALLY_CONFIRMED', 'NOT_FOUND'].includes(finding)) {
      throw new Error('Finding must be CONFIRMED, PARTIALLY_CONFIRMED, or NOT_FOUND.');
    }
    const inspectionNotes = String(formData.get('inspectionNotes') || '').trim();
    if (inspectionNotes.length < 5) {
      throw new Error('Please provide detailed inspection notes (at least 5 characters).');
    }

    const inspectedAtRaw = String(formData.get('inspectedAt') || '').trim();
    const inspectedAt =
      inspectedAtRaw && !Number.isNaN(new Date(inspectedAtRaw).getTime())
        ? new Date(inspectedAtRaw).toISOString()
        : new Date().toISOString();
    const latRaw = formData.get('latitude');
    const lngRaw = formData.get('longitude');
    const latitude = latRaw !== null && latRaw !== '' ? Number(latRaw) : existing.latitude ?? null;
    const longitude = lngRaw !== null && lngRaw !== '' ? Number(lngRaw) : existing.longitude ?? null;

    const rawFile = formData.get('image');
    let photoUrl = existing.photoUrl || null;
    if (rawFile instanceof File && rawFile.size > 0) {
      photoUrl = await fileToPreviewUrl(rawFile);
    }

    const updatedInspection: FieldInspectionItem = {
      ...existing,
      status: 'SUBMITTED',
      finding,
      inspectionNotes,
      photoUrl,
      latitude: latitude !== null && !Number.isNaN(latitude) ? latitude : null,
      longitude: longitude !== null && !Number.isNaN(longitude) ? longitude : null,
      inspectedAt,
    };
    inspections[insIdx] = updatedInspection;
    setStored(STORAGE_INSPECTIONS, inspections);

    const list = getComplaints();
    const cIdx = list.findIndex((c) => c.id === existing.complaintId);
    let verificationStatus: GramSureVerificationStatus = 'FIELD_VERIFICATION_REQUIRED';
    if (cIdx !== -1) {
      const complaint = list[cIdx];
      verificationStatus = complaint.verificationStatus || 'FIELD_VERIFICATION_REQUIRED';
      if (!complaint.statusHistory) complaint.statusHistory = [];
      complaint.statusHistory.push({
        id: `sh-${Date.now()}`,
        complaintId: complaint.id,
        status: complaint.status,
        remarks: `Field findings submitted by ${activeUser.name}: ${finding} — ${inspectionNotes}`,
        changedBy: activeUser.name,
        createdAt: new Date().toISOString(),
      });
      list[cIdx] = complaint;
      setStored(STORAGE_COMPLAINTS, list);

      addMockNotification(
        complaint.userId,
        complaint.id,
        'FIELD_FINDINGS_SUBMITTED',
        'Field Inspection Completed',
        `Field staff submitted inspection findings (${finding.replace(/_/g, ' ')}) for ${complaint.complaintNumber}. Admin review pending.`
      );
    }

    return {
      success: true,
      message: 'Field findings submitted for administrator review.',
      data: {
        inspection: updatedInspection,
        verificationStatus,
      },
    };
  },

  getUsers: async (params: any = {}) => {
    initMockStorage();
    let users = getUsers().filter((u) => u.role === 'CITIZEN');
    if (params.search) {
      const q = params.search.toLowerCase();
      users = users.filter((u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));
    }
    return {
      success: true,
      data: users,
      pagination: {
        total: users.length,
        page: 1,
        limit: 10,
        totalPages: 1,
      },
    };
  },

  getAnalytics: async (timeRange = '30d') => {
    initMockStorage();
    const list = applyComplaintFilters(getComplaints(), { dateRange: timeRange });
    const categories: Record<string, number> = {
      'Road Issues': 0,
      'Street Light Problems': 0,
      'Water Supply Issues': 0,
      'Drainage & Sanitation': 0,
      'Waste Management': 0,
      'Public Facilities': 0,
      Other: 0,
    };
    const statuses: Record<string, number> = {
      SUBMITTED: 0,
      UNDER_REVIEW: 0,
      ASSIGNED: 0,
      IN_PROGRESS: 0,
      RESOLVED: 0,
      REJECTED: 0,
    };
    const priorities: Record<ComplaintPriority, number> = {
      HIGH: 0,
      MEDIUM: 0,
      LOW: 0,
    };

    const trendMap: Record<string, { date: string; submitted: number; resolved: number }> = {};

    list.forEach((c) => {
      categories[c.category] = (categories[c.category] || 0) + 1;
      statuses[c.status] = (statuses[c.status] || 0) + 1;
      priorities[c.priority] = (priorities[c.priority] || 0) + 1;

      const dateKey = new Date(c.submittedAt).toISOString().split('T')[0];
      if (!trendMap[dateKey]) {
        trendMap[dateKey] = { date: dateKey, submitted: 0, resolved: 0 };
      }
      trendMap[dateKey].submitted++;
      if (c.status === 'RESOLVED') trendMap[dateKey].resolved++;
    });

    const categoryData = Object.entries(categories).map(([category, count]) => ({ category, count }));
    const statusData = Object.entries(statuses).map(([statusKey, value]) => ({
      name: statusKey.replace('_', ' '),
      statusKey,
      value,
    }));
    const priorityData = (['HIGH', 'MEDIUM', 'LOW'] as ComplaintPriority[]).map((p) => ({
      priority: p,
      name: p.charAt(0) + p.slice(1).toLowerCase(),
      count: priorities[p] || 0,
    }));
    const trendData = Object.values(trendMap).sort((a, b) => a.date.localeCompare(b.date));

    return {
      success: true,
      data: {
        categoryData,
        statusData,
        priorityData,
        trendData,
        totalInRange: list.length,
      },
    };
  },

  getReports: async (params: { category?: string; priority?: string; dateRange?: string } = {}) => {
    initMockStorage();
    const list = applyComplaintFilters(getComplaints(), params);
    const total = list.length;
    const resolved = list.filter((c) => c.status === 'RESOLVED').length;
    const assigned = list.filter((c) => c.status === 'ASSIGNED').length;
    const inProgress = list.filter((c) => c.status === 'IN_PROGRESS').length;
    const pending = list.filter((c) => ['SUBMITTED', 'UNDER_REVIEW'].includes(c.status)).length;
    const resolutionRate = total > 0 ? Math.round((resolved / total) * 100) : 0;

    return {
      success: true,
      data: {
        total,
        resolved,
        assigned,
        inProgress,
        pending,
        priorityCounts: {
          HIGH: list.filter((c) => c.priority === 'HIGH').length,
          MEDIUM: list.filter((c) => c.priority === 'MEDIUM').length,
          LOW: list.filter((c) => c.priority === 'LOW').length,
        },
        resolutionRate,
        avgResolutionDays: 2.8,
      },
    };
  },

  exportCsv: async (params: any = {}): Promise<string> => {
    initMockStorage();
    const complaints = applyComplaintFilters(getComplaints(), params).map((c) => enrichComplaint(c));
    if (params.sortBy === 'votes') {
      complaints.sort((a, b) => (b.voteCount ?? 0) - (a.voteCount ?? 0));
    }

    const escapeCsv = (field: any) => {
      if (field === null || field === undefined) return '""';
      return `"${String(field).replace(/"/g, '""')}"`;
    };

    const headers = [
      'Complaint ID',
      'Priority',
      'Citizen Corroborations',
      'Supporting Evidence Count',
      'GramSure Verification',
      'Category',
      'Title',
      'Description',
      'Location',
      'Status',
      'Assigned Department',
      'Assigned Staff',
      'Citizen Name',
      'Citizen Mobile',
      'Submitted Date',
      'Resolved Date',
      'Resolution Days',
    ];

    const rows = complaints.map((c) => {
      let resolutionDays = '';
      if (c.resolvedAt) {
        resolutionDays = (
          (new Date(c.resolvedAt).getTime() - new Date(c.submittedAt).getTime()) /
          (1000 * 60 * 60 * 24)
        ).toFixed(1);
      }
      return [
        escapeCsv(c.complaintNumber),
        escapeCsv(c.priority || 'MEDIUM'),
        escapeCsv(c.voteCount ?? 0),
        escapeCsv(c.gramSureSummary?.supportingEvidenceCount ?? 0),
        escapeCsv(c.verificationStatus || 'AWAITING_COMMUNITY_INPUT'),
        escapeCsv(c.category),
        escapeCsv(c.title),
        escapeCsv(c.description),
        escapeCsv(c.location),
        escapeCsv(c.status),
        escapeCsv(c.assignedDepartment || 'Unassigned'),
        escapeCsv(c.assignedStaff || 'Unassigned'),
        escapeCsv(c.user?.name || 'Citizen'),
        escapeCsv(c.user?.mobile || '-'),
        escapeCsv(c.submittedAt),
        escapeCsv(c.resolvedAt || 'N/A'),
        escapeCsv(resolutionDays),
      ].join(',');
    });

    return [headers.join(','), ...rows].join('\r\n');
  },

  getNotifications: async () => {
    initMockStorage();
    const notifications = getNotifications();
    return {
      success: true,
      data: notifications,
    };
  },

  markNotificationRead: async (id: string) => {
    initMockStorage();
    const notifications = getNotifications();
    const idx = notifications.findIndex((n) => n.id === id);
    if (idx !== -1) {
      notifications[idx].read = true;
      setStored(STORAGE_NOTIFICATIONS, notifications);
    }
    return { success: true };
  },

  markAllNotificationsRead: async () => {
    initMockStorage();
    const notifications = getNotifications().map((n) => ({ ...n, read: true }));
    setStored(STORAGE_NOTIFICATIONS, notifications);
    return { success: true };
  },
};
