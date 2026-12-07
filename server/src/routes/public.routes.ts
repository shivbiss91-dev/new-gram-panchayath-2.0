import { Router, Request, Response } from 'express';
import prisma from '../database';
import { optionalAuthenticate } from '../middleware/auth';
import { AuthenticatedRequest } from '../types';
import { buildComplaintWhere } from '../utils/complaintFilters';
import { attachVoteMetadata, computeComplaintCredibility } from '../utils/complaintCredibility';

const router = Router();

// GET /api/public/stats - Real portal statistics for landing page
router.get('/stats', async (_req: Request, res: Response): Promise<void> => {
  try {
    const [total, resolved, inProgress, pending, underReview, assigned] = await Promise.all([
      prisma.complaint.count(),
      prisma.complaint.count({ where: { status: 'RESOLVED' } }),
      prisma.complaint.count({ where: { status: 'IN_PROGRESS' } }),
      prisma.complaint.count({ where: { status: 'SUBMITTED' } }),
      prisma.complaint.count({ where: { status: 'UNDER_REVIEW' } }),
      prisma.complaint.count({ where: { status: 'ASSIGNED' } }),
    ]);

    res.json({
      success: true,
      data: {
        totalComplaints: total,
        resolvedComplaints: resolved,
        inProgressComplaints: inProgress,
        pendingComplaints: pending + underReview,
        assignedComplaints: assigned,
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
      include: {
        _count: {
          select: { votes: true },
        },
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

    const voteCount = complaint._count?.votes ?? 0;
    const credibility = computeComplaintCredibility({
      voteCount,
      imageUrl: complaint.imageUrl,
      latitude: complaint.latitude,
      longitude: complaint.longitude,
      status: complaint.status,
    });

    // Return safe data without exposing citizen email, phone, or exact user details
    res.json({
      success: true,
      data: {
        id: complaint.id,
        complaintNumber: complaint.complaintNumber,
        category: complaint.category,
        title: complaint.title,
        description: complaint.description,
        location: complaint.location,
        imageUrl: complaint.imageUrl,
        priority: complaint.priority,
        status: complaint.status,
        assignedDepartment: complaint.assignedDepartment,
        submittedAt: complaint.submittedAt,
        resolvedAt: complaint.resolvedAt,
        statusHistory: complaint.statusHistory,
        feedback: complaint.feedback,
        voteCount,
        credibility,
      },
    });
  } catch (error) {
    console.error('Public tracking error:', error);
    res.status(500).json({
      success: false,
      message: 'Unable to track complaint at this time. Please try again.',
    });
  }
});

// GET /api/public/community - Privacy-safe Village Community Issues Board
router.get('/community', optionalAuthenticate, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const {
      search,
      status,
      category,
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
        select: {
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
          assignedDepartment: true,
          submittedAt: true,
          updatedAt: true,
          resolvedAt: true,
          _count: {
            select: { votes: true },
          },
          ...(currentUserId
            ? {
                votes: {
                  where: { userId: currentUserId },
                  select: { id: true },
                },
              }
            : {}),
        },
      }),
    ]);

    const complaints = rawComplaints.map((c) => {
      const enriched = attachVoteMetadata(c, currentUserId);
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

export default router;
