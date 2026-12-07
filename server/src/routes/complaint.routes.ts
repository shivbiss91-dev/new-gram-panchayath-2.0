import { Router, Response } from 'express';
import prisma from '../database';
import { authenticate } from '../middleware/auth';
import { uploadComplaintImage } from '../middleware/upload';
import { generateComplaintNumber } from '../utils/complaintId';
import { AuthenticatedRequest } from '../types';
import { complaintCreateSchema, feedbackSchema } from '../validators/schemas';
import { buildComplaintWhere } from '../utils/complaintFilters';
import { attachVoteMetadata, computeComplaintCredibility } from '../utils/complaintCredibility';

const router = Router();

// All complaint endpoints require authentication
router.use(authenticate);

// GET /api/complaints - Get citizen's complaints with search, filter, and pagination
router.get('/', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const {
      search,
      status,
      priority,
      category,
      page = '1',
      limit = '10',
    } = req.query as Record<string, string>;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const take = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * take;

    const where = buildComplaintWhere(
      { search, status, priority, category },
      { userId: req.user.id }
    );

    const [total, rawComplaints] = await Promise.all([
      prisma.complaint.count({ where }),
      prisma.complaint.findMany({
        where,
        orderBy: { submittedAt: 'desc' },
        skip,
        take,
        include: {
          _count: {
            select: { votes: true },
          },
          feedback: {
            select: { rating: true, comment: true },
          },
        },
      }),
    ]);

    const complaints = rawComplaints.map((c) => attachVoteMetadata(c, req.user!.id));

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
    console.error('Fetch complaints error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve complaints.' });
  }
});

// POST /api/complaints - Create new complaint
router.post(
  '/',
  uploadComplaintImage.single('image'),
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, message: 'Unauthorized' });
        return;
      }

      const parsed = complaintCreateSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: parsed.error.errors[0]?.message || 'Invalid complaint details',
        });
        return;
      }

      const { category, title, description, location, latitude, longitude } = parsed.data;
      // Priority is exclusively assigned/updated by Gram Panchayat administrators
      const initialPriority = 'MEDIUM';

      const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;
      const complaintNumber = await generateComplaintNumber();

      const complaint = await prisma.$transaction(async (tx) => {
        const created = await tx.complaint.create({
          data: {
            complaintNumber,
            userId: req.user!.id,
            category,
            title,
            description,
            location,
            latitude: latitude !== undefined ? latitude : null,
            longitude: longitude !== undefined ? longitude : null,
            imageUrl,
            priority: initialPriority,
            status: 'SUBMITTED',
          },
        });

        // Add initial status history
        await tx.complaintStatusHistory.create({
          data: {
            complaintId: created.id,
            status: 'SUBMITTED',
            remarks: 'Complaint registered by citizen on the portal. Priority will be triaged by the Panchayat Admin.',
            changedBy: req.user!.name,
          },
        });

        // Add citizen in-app notification
        await tx.notification.create({
          data: {
            userId: req.user!.id,
            complaintId: created.id,
            title: 'Complaint Registered',
            message: `Your complaint ${complaintNumber} regarding "${title}" has been successfully recorded.`,
          },
        });

        return created;
      });

      res.status(201).json({
        success: true,
        message: 'Complaint submitted successfully.',
        data: attachVoteMetadata({ ...complaint, voteCount: 0 }, req.user.id),
      });
    } catch (error) {
      console.error('Submit complaint error:', error);
      res.status(500).json({
        success: false,
        message: 'Complaint could not be submitted. Please check your inputs and try again.',
      });
    }
  }
);

// GET /api/complaints/similar - Find similar open complaints to prevent duplicates & encourage confirmation votes
router.get('/similar', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const { category, search } = req.query as Record<string, string>;
    const openStatuses = ['SUBMITTED', 'UNDER_REVIEW', 'ASSIGNED', 'IN_PROGRESS'];

    const where: Record<string, any> = {
      status: { in: openStatuses },
      ...(category && category !== 'ALL' ? { category } : {}),
    };

    if (search && search.trim().length >= 3) {
      const stopWords = new Set(['near', 'the', 'and', 'for', 'with', 'road', 'ward', 'issue', 'problem']);
      const keywords = search
        .trim()
        .split(/\s+/)
        .map((w) => w.replace(/[^a-zA-Z0-9]/g, ''))
        .filter((w) => w.length >= 3 && !stopWords.has(w.toLowerCase()))
        .slice(0, 4);

      if (keywords.length > 0) {
        where.OR = keywords.flatMap((kw) => [
          { title: { contains: kw } },
          { location: { contains: kw } },
          { description: { contains: kw } },
        ]);
      }
    }

    const rawMatches = await prisma.complaint.findMany({
      where,
      take: 3,
      orderBy: [{ votes: { _count: 'desc' } }, { submittedAt: 'desc' }],
      select: {
        id: true,
        complaintNumber: true,
        userId: true,
        category: true,
        title: true,
        location: true,
        imageUrl: true,
        latitude: true,
        longitude: true,
        priority: true,
        status: true,
        submittedAt: true,
        _count: { select: { votes: true } },
        votes: {
          where: { userId: req.user.id },
          select: { id: true },
        },
      },
    });

    const matches = rawMatches.map((c) => {
      const enriched = attachVoteMetadata(c, req.user!.id);
      const { userId: _hidden, ...publicSafe } = enriched;
      return publicSafe;
    });

    res.json({
      success: true,
      data: matches,
    });
  } catch (error) {
    console.error('Similar complaints lookup error:', error);
    res.status(500).json({ success: false, message: 'Failed to check similar complaints.' });
  }
});

// POST /api/complaints/:id/vote - Toggle citizen confirmation vote on a complaint
router.post('/:id/vote', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    if (req.user.role !== 'CITIZEN') {
      res.status(403).json({
        success: false,
        message: 'Only registered citizens can submit community confirmation votes.',
      });
      return;
    }

    const complaint = await prisma.complaint.findUnique({
      where: { id: req.params.id },
    });

    if (!complaint) {
      res.status(404).json({ success: false, message: 'Complaint not found.' });
      return;
    }

    if (complaint.userId === req.user.id) {
      res.status(400).json({
        success: false,
        message: 'You cannot vote on your own complaint; fellow citizens confirm it.',
      });
      return;
    }

    if (complaint.status === 'RESOLVED' || complaint.status === 'REJECTED') {
      res.status(400).json({
        success: false,
        message: 'Community voting is closed for resolved or rejected complaints.',
      });
      return;
    }

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.complaintVote.findUnique({
        where: {
          complaintId_userId: {
            complaintId: complaint.id,
            userId: req.user!.id,
          },
        },
      });

      let voted = false;
      if (existing) {
        await tx.complaintVote.delete({ where: { id: existing.id } });
        voted = false;
      } else {
        await tx.complaintVote.create({
          data: {
            complaintId: complaint.id,
            userId: req.user!.id,
          },
        });
        voted = true;
      }

      const voteCount = await tx.complaintVote.count({
        where: { complaintId: complaint.id },
      });

      return { voted, voteCount };
    });

    const credibility = computeComplaintCredibility({
      voteCount: result.voteCount,
      imageUrl: complaint.imageUrl,
      latitude: complaint.latitude,
      longitude: complaint.longitude,
      status: complaint.status,
    });

    res.json({
      success: true,
      message: result.voted
        ? 'Thank you! Your confirmation vote has been recorded.'
        : 'Your confirmation vote has been removed.',
      data: {
        complaintId: complaint.id,
        voted: result.voted,
        voteCount: result.voteCount,
        credibility,
      },
    });
  } catch (error) {
    console.error('Toggle vote error:', error);
    res.status(500).json({ success: false, message: 'Failed to update confirmation vote.' });
  }
});

// GET /api/complaints/:id - View complaint details
router.get('/:id', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const complaint = await prisma.complaint.findUnique({
      where: { id: req.params.id },
      include: {
        _count: {
          select: { votes: true },
        },
        votes: {
          where: { userId: req.user.id },
          select: { id: true },
        },
        statusHistory: {
          orderBy: { createdAt: 'asc' },
        },
        feedback: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            mobile: true,
            address: true,
          },
        },
      },
    });

    if (!complaint) {
      res.status(404).json({ success: false, message: 'Complaint not found.' });
      return;
    }

    // Role verification: citizen can only view their own complaint; admin can view any
    if (req.user.role !== 'ADMIN' && complaint.userId !== req.user.id) {
      res.status(403).json({
        success: false,
        message: 'Access denied: You are not authorized to view this complaint.',
      });
      return;
    }

    res.json({
      success: true,
      data: attachVoteMetadata(complaint, req.user.id),
    });
  } catch (error) {
    console.error('Get complaint detail error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve complaint details.' });
  }
});

// POST /api/complaints/:id/feedback - Provide citizen feedback after resolution
router.post('/:id/feedback', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const complaint = await prisma.complaint.findUnique({
      where: { id: req.params.id },
    });

    if (!complaint) {
      res.status(404).json({ success: false, message: 'Complaint not found.' });
      return;
    }

    // Must be the owner
    if (complaint.userId !== req.user.id) {
      res.status(403).json({
        success: false,
        message: 'Access denied: You can only provide feedback on your own complaints.',
      });
      return;
    }

    // Must be RESOLVED
    if (complaint.status !== 'RESOLVED') {
      res.status(400).json({
        success: false,
        message: 'Feedback can only be submitted for resolved complaints.',
      });
      return;
    }

    const parsed = feedbackSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: parsed.error.errors[0]?.message || 'Invalid feedback data',
      });
      return;
    }

    const { rating, comment } = parsed.data;

    // Upsert feedback
    const feedback = await prisma.feedback.upsert({
      where: { complaintId: complaint.id },
      create: {
        complaintId: complaint.id,
        userId: req.user.id,
        rating,
        comment: comment || '',
      },
      update: {
        rating,
        comment: comment || '',
      },
    });

    res.json({
      success: true,
      message: 'Thank you for your feedback! It helps improve our Gram Panchayat services.',
      data: feedback,
    });
  } catch (error) {
    console.error('Submit feedback error:', error);
    res.status(500).json({ success: false, message: 'Failed to submit feedback.' });
  }
});

export default router;
