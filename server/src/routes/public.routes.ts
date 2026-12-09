import { Router, Request, Response } from 'express';
import prisma from '../database';
import { optionalAuthenticate } from '../middleware/auth';
import { AuthenticatedRequest } from '../types';
import { buildComplaintWhere } from '../utils/complaintFilters';
import { attachVoteMetadata } from '../utils/complaintCredibility';

const router = Router();

const PUBLIC_GRAMSURE_SELECT = {
  id: true,
  complaintNumber: true,
  userId: true,
  category: true,
  title: true,
  description: true,
  location: true,
  latitude: true,
  longitude: true,
  imageUrl: true,
  priority: true,
  status: true,
  verificationStatus: true,
  officialVerificationOutcome: true,
  officialVerifiedAt: true,
  assignedDepartment: true,
  submittedAt: true,
  updatedAt: true,
  resolvedAt: true,
  votes: {
    select: {
      userId: true,
      responseType: true,
      isLegacy: true,
    },
  },
  supportingEvidence: {
    orderBy: { createdAt: 'desc' as const },
    select: {
      id: true,
      userId: true,
      imageUrl: true,
      explanation: true,
      observedAt: true,
      landmark: true,
      latitude: true,
      longitude: true,
      createdAt: true,
      user: {
        select: {
          name: true,
          role: true,
        },
      },
    },
  },
  inspections: {
    orderBy: { assignedAt: 'desc' as const },
    select: {
      id: true,
      status: true,
      finding: true,
      inspectionNotes: true,
      photoUrl: true,
      latitude: true,
      longitude: true,
      inspectedAt: true,
      assignedAt: true,
      staff: {
        select: {
          name: true,
          department: true,
        },
      },
    },
  },
  verificationDecisions: {
    orderBy: { createdAt: 'desc' as const },
    select: {
      id: true,
      decision: true,
      resultingStatus: true,
      remarks: true,
      createdAt: true,
      admin: {
        select: {
          name: true,
        },
      },
    },
  },
};

// GET /api/public/stats - Real portal statistics for landing page
router.get('/stats', async (_req: Request, res: Response): Promise<void> => {
  try {
    const [total, resolved, inProgress, pending, underReview, assigned, officiallyVerified] = await Promise.all([
      prisma.complaint.count(),
      prisma.complaint.count({ where: { status: 'RESOLVED' } }),
      prisma.complaint.count({ where: { status: 'IN_PROGRESS' } }),
      prisma.complaint.count({ where: { status: 'SUBMITTED' } }),
      prisma.complaint.count({ where: { status: 'UNDER_REVIEW' } }),
      prisma.complaint.count({ where: { status: 'ASSIGNED' } }),
      prisma.complaint.count({ where: { verificationStatus: 'OFFICIALLY_VERIFIED' } }),
    ]);

    res.json({
      success: true,
      data: {
        totalComplaints: total,
        resolvedComplaints: resolved,
        inProgressComplaints: inProgress,
        pendingComplaints: pending + underReview,
        assignedComplaints: assigned,
        officiallyVerifiedComplaints: officiallyVerified,
        resolutionRate: total > 0 ? Math.round((resolved / total) * 100) : 0,
      },
    });
  } catch (error) {
    console.error('Public stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch portal statistics.',
    });
  }
});

// GET /api/public/track/:complaintNumber - Public tracking without exposing citizen PII
router.get('/track/:complaintNumber', async (req: Request, res: Response): Promise<void> => {
  try {
    const rawNumber = req.params.complaintNumber?.trim().toUpperCase();
    if (!rawNumber) {
      res.status(400).json({ success: false, message: 'Please provide a complaint ID.' });
      return;
    }

    const complaint = await prisma.complaint.findUnique({
      where: { complaintNumber: rawNumber },
      select: {
        ...PUBLIC_GRAMSURE_SELECT,
        statusHistory: {
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            status: true,
            remarks: true,
            changedBy: true,
            createdAt: true,
          },
        },
        feedback: {
          select: {
            rating: true,
            comment: true,
            createdAt: true,
          },
        },
      },
    });

    if (!complaint) {
      res.status(404).json({
        success: false,
        message: `Complaint with ID "${rawNumber}" was not found. Please verify the ID and try again.`,
      });
      return;
    }

    const enriched = attachVoteMetadata(complaint, undefined, {
      includeFullVotes: true,
      sanitizePublic: true,
    });
    const { userId: _hiddenUserId, ...publicSafe } = enriched;

    res.json({
      success: true,
      data: publicSafe,
    });
  } catch (error) {
    console.error('Public tracking error:', error);
    res.status(500).json({
      success: false,
      message: 'Unable to track complaint at this time. Please try again.',
    });
  }
});

// GET /api/public/community - Privacy-safe GramSure Village Community Board
router.get('/community', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const {
      search,
      status,
      category,
      verificationStatus,
      sortBy = 'votes',
      page = '1',
      limit = '12',
    } = req.query as Record<string, string>;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const take = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
    const skip = (pageNum - 1) * take;

    const baseWhere: Record<string, any> =
      !status || status === 'ALL' ? { status: { not: 'REJECTED' } } : {};

    const where = buildComplaintWhere(
      {
        search,
        status: status === 'OPEN' ? 'PENDING,ACTIVE' : status,
        category,
        verificationStatus,
      },
      baseWhere,
      { includeUserSearch: false }
    );

    const orderBy =
      sortBy === 'newest'
        ? [{ submittedAt: 'desc' as const }]
        : [{ votes: { _count: 'desc' as const } }, { submittedAt: 'desc' as const }];

    const currentUserId = req.user?.id;

    const [total, rawComplaints] = await Promise.all([
      prisma.complaint.count({ where }),
      prisma.complaint.findMany({
        where,
        orderBy,
        skip,
        take,
        select: PUBLIC_GRAMSURE_SELECT,
      }),
    ]);

    const complaints = rawComplaints.map((c) => {
      const enriched = attachVoteMetadata(c, currentUserId, {
        includeFullVotes: true,
        sanitizePublic: true,
      });
      const { userId: _hiddenUserId, ...publicSafe } = enriched;
      return publicSafe;
    });

    res.json({
      success: true,
      data: complaints,
      pagination: {
        total,
        page: pageNum,
        limit: take,
        totalPages: Math.ceil(total / take) || 1,
      },
    });
  } catch (error) {
    console.error('Public community board error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to load community complaints.',
    });
  }
});

// GET /api/public/community/:id - Privacy-safe GramSure complaint detail, corroboration & verification history
router.get('/community/:id', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const idOrNumber = req.params.id?.trim();
    if (!idOrNumber) {
      res.status(400).json({ success: false, message: 'Complaint ID is required.' });
      return;
    }

    const complaint = await prisma.complaint.findFirst({
      where: {
        OR: [{ id: idOrNumber }, { complaintNumber: idOrNumber.toUpperCase() }],
      },
      select: {
        ...PUBLIC_GRAMSURE_SELECT,
        statusHistory: {
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            status: true,
            remarks: true,
            changedBy: true,
            createdAt: true,
          },
        },
        feedback: {
          select: {
            rating: true,
            comment: true,
            createdAt: true,
          },
        },
      },
    });

    if (!complaint) {
      res.status(404).json({ success: false, message: 'Complaint not found.' });
      return;
    }

    const enriched = attachVoteMetadata(complaint, req.user?.id, {
      includeFullVotes: true,
      sanitizePublic: true,
    });
    const { userId: _hiddenUserId, ...publicSafe } = enriched;

    res.json({
      success: true,
      data: publicSafe,
    });
  } catch (error) {
    console.error('Public community detail error:', error);
    res.status(500).json({ success: false, message: 'Failed to load complaint verification details.' });
  }
});

export default router;
