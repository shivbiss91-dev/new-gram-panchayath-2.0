import { Router, Response } from 'express';
import { Prisma } from '@prisma/client';
import prisma from '../database';
import { authenticate, requireRole } from '../middleware/auth';
import { createRateLimiter } from '../middleware/rateLimit';
import { uploadComplaintImage } from '../middleware/upload';
import { generateComplaintNumber } from '../utils/complaintId';
import { AuthenticatedRequest, CorroborationResponseType } from '../types';
import {
  complaintCreateSchema,
  corroborateSchema,
  feedbackSchema,
  supportingEvidenceSchema,
} from '../validators/schemas';
import { buildComplaintWhere } from '../utils/complaintFilters';
import {
  attachVoteMetadata,
  buildGramSureSummary,
  computeComplaintCredibility,
  syncComplaintVerificationStatus,
} from '../utils/complaintCredibility';
import { GRAMSURE_THRESHOLDS } from '../config/gramSureConfig';

const router = Router();

const corroborateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 30,
  testMaxRequests: 100,
  message: 'Too many corroboration updates. Please wait a minute and try again.',
});

const evidenceLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 10,
  testMaxRequests: 50,
  message: 'Too many evidence submissions. Please wait a minute before uploading more.',
});

async function notifyCorroborationMilestone(
  tx: Prisma.TransactionClient,
  complaint: { id: string; userId: string; complaintNumber: string; title: string },
  totalResponses: number
): Promise<void> {
  if (!(GRAMSURE_THRESHOLDS.notificationMilestones as readonly number[]).includes(totalResponses)) {
    return;
  }

  const milestoneTitle = `Community Corroboration Milestone (${totalResponses} Citizens)`;
  const alreadyNotified = await tx.notification.findFirst({
    where: {
      complaintId: complaint.id,
      userId: complaint.userId,
      title: milestoneTitle,
    },
    select: { id: true },
  });

  if (alreadyNotified) return;

  await tx.notification.create({
    data: {
      userId: complaint.userId,
      complaintId: complaint.id,
      title: milestoneTitle,
      message: `${totalResponses} village residents have now corroborated your complaint ${complaint.complaintNumber} ("${complaint.title}").`,
    },
  });
}

async function handleCorroborationMutation(params: {
  complaintId: string;
  userId: string;
  mode: 'SET' | 'WITHDRAW' | 'TOGGLE';
  responseType?: CorroborationResponseType;
}) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.complaintVote.findUnique({
      where: {
        complaintId_userId: {
          complaintId: params.complaintId,
          userId: params.userId,
        },
      },
    });

    let action: 'ADDED' | 'UPDATED' | 'WITHDRAWN' | 'UNCHANGED' = 'UNCHANGED';
    let voted = Boolean(existing);
    let userResponseType: CorroborationResponseType | null = existing
      ? (existing.responseType as CorroborationResponseType)
      : null;

    if (params.mode === 'WITHDRAW') {
      if (existing) {
        await tx.complaintVote.delete({ where: { id: existing.id } });
        action = 'WITHDRAWN';
      }
      voted = false;
      userResponseType = null;
    } else if (params.mode === 'TOGGLE') {
      const targetType = params.responseType || 'I_FACE_THIS_TOO';
      if (existing && (!params.responseType || existing.responseType === targetType)) {
        await tx.complaintVote.delete({ where: { id: existing.id } });
        action = 'WITHDRAWN';
        voted = false;
        userResponseType = null;
      } else if (existing) {
        await tx.complaintVote.update({
          where: { id: existing.id },
          data: { responseType: targetType, isLegacy: false },
        });
        action = 'UPDATED';
        voted = true;
        userResponseType = targetType;
      } else {
        await tx.complaintVote.create({
          data: {
            complaintId: params.complaintId,
            userId: params.userId,
            responseType: targetType,
            isLegacy: false,
          },
        });
        action = 'ADDED';
        voted = true;
        userResponseType = targetType;
      }
    } else {
      const targetType = params.responseType!;
      if (existing) {
        if (existing.responseType !== targetType) {
          await tx.complaintVote.update({
            where: { id: existing.id },
            data: { responseType: targetType, isLegacy: false },
          });
          action = 'UPDATED';
        }
        voted = true;
        userResponseType = targetType;
      } else {
        await tx.complaintVote.create({
          data: {
            complaintId: params.complaintId,
            userId: params.userId,
            responseType: targetType,
            isLegacy: false,
          },
        });
        action = 'ADDED';
        voted = true;
        userResponseType = targetType;
      }
    }

    const verificationStatus = await syncComplaintVerificationStatus(tx, params.complaintId);

    const updatedComplaint = await tx.complaint.findUnique({
      where: { id: params.complaintId },
      include: {
        votes: { select: { responseType: true, isLegacy: true } },
        supportingEvidence: { select: { latitude: true, longitude: true } },
        inspections: {
          orderBy: { assignedAt: 'desc' },
          select: { status: true, finding: true, assignedAt: true },
        },
      },
    });

    const totalResponses = updatedComplaint?.votes.length ?? 0;
    if (action === 'ADDED' && updatedComplaint) {
      await notifyCorroborationMilestone(tx, updatedComplaint, totalResponses);
    }

    const gramSureSummary = buildGramSureSummary({
      votes: updatedComplaint?.votes,
      supportingEvidence: updatedComplaint?.supportingEvidence,
      inspections: updatedComplaint?.inspections,
      imageUrl: updatedComplaint?.imageUrl,
      latitude: updatedComplaint?.latitude,
      longitude: updatedComplaint?.longitude,
      status: updatedComplaint?.status,
      verificationStatus,
      officialVerificationOutcome: updatedComplaint?.officialVerificationOutcome,
    });

    const credibility = computeComplaintCredibility({
      voteCount: totalResponses,
      imageUrl: updatedComplaint?.imageUrl,
      latitude: updatedComplaint?.latitude,
      longitude: updatedComplaint?.longitude,
      status: updatedComplaint?.status,
    });

    return {
      action,
      voted,
      voteCount: totalResponses,
      userResponseType,
      verificationStatus,
      gramSureSummary,
      credibility,
    };
  });
}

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
      verificationStatus,
      page = '1',
      limit = '10',
    } = req.query as Record<string, string>;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const take = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * take;

    const where = buildComplaintWhere(
      { search, status, priority, category, verificationStatus },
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
          votes: {
            select: { userId: true, responseType: true, isLegacy: true },
          },
          _count: {
            select: { votes: true, supportingEvidence: true },
          },
          inspections: {
            orderBy: { assignedAt: 'desc' },
            select: { status: true, finding: true, assignedAt: true },
          },
          feedback: {
            select: { rating: true, comment: true },
          },
        },
      }),
    ]);

    const complaints = rawComplaints.map((c) =>
      attachVoteMetadata(c, req.user!.id, { includeFullVotes: true })
    );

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
            verificationStatus: 'AWAITING_COMMUNITY_INPUT',
          },
        });

        await tx.complaintStatusHistory.create({
          data: {
            complaintId: created.id,
            status: 'SUBMITTED',
            remarks:
              'Complaint registered by citizen on the portal. Priority will be triaged by the Panchayat Admin.',
            changedBy: req.user!.name,
          },
        });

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
        data: attachVoteMetadata({ ...complaint, voteCount: 0, votes: [] }, req.user.id, {
          includeFullVotes: true,
        }),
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

// GET /api/complaints/similar - Find similar open complaints to prevent duplicates & encourage corroboration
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
        verificationStatus: true,
        officialVerificationOutcome: true,
        submittedAt: true,
        votes: {
          select: { userId: true, responseType: true, isLegacy: true },
        },
        _count: { select: { votes: true, supportingEvidence: true } },
      },
    });

    const matches = rawMatches.map((c) => {
      const enriched = attachVoteMetadata(c, req.user!.id, {
        includeFullVotes: true,
        sanitizePublic: true,
      });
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

// POST /api/complaints/:id/corroborate - Submit or update structured corroboration response
router.post(
  '/:id/corroborate',
  corroborateLimiter,
  requireRole('CITIZEN'),
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const parsed = corroborateSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: parsed.error.errors[0]?.message || 'Invalid corroboration response type.',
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

      if (complaint.userId === req.user!.id) {
        res.status(400).json({
          success: false,
          message: 'You cannot corroborate your own complaint; other village residents verify it.',
        });
        return;
      }

      if (complaint.status === 'RESOLVED' || complaint.status === 'REJECTED') {
        res.status(400).json({
          success: false,
          message: 'Community corroboration is closed for resolved or rejected complaints.',
        });
        return;
      }

      const result = await handleCorroborationMutation({
        complaintId: complaint.id,
        userId: req.user!.id,
        mode: 'SET',
        responseType: parsed.data.responseType,
      });

      res.json({
        success: true,
        message:
          result.action === 'UPDATED'
            ? 'Your corroboration response has been updated.'
            : 'Thank you! Your community corroboration has been recorded.',
        data: {
          complaintId: complaint.id,
          ...result,
        },
      });
    } catch (error) {
      console.error('Corroboration submit error:', error);
      res.status(500).json({ success: false, message: 'Failed to save corroboration response.' });
    }
  }
);

// DELETE /api/complaints/:id/corroborate - Withdraw citizen's corroboration response
router.delete(
  '/:id/corroborate',
  corroborateLimiter,
  requireRole('CITIZEN'),
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const complaint = await prisma.complaint.findUnique({
        where: { id: req.params.id },
      });

      if (!complaint) {
        res.status(404).json({ success: false, message: 'Complaint not found.' });
        return;
      }

      if (complaint.status === 'RESOLVED' || complaint.status === 'REJECTED') {
        res.status(400).json({
          success: false,
          message: 'Corroboration cannot be modified for resolved or rejected complaints.',
        });
        return;
      }

      const result = await handleCorroborationMutation({
        complaintId: complaint.id,
        userId: req.user!.id,
        mode: 'WITHDRAW',
      });

      res.json({
        success: true,
        message: 'Your corroboration response has been withdrawn.',
        data: {
          complaintId: complaint.id,
          ...result,
        },
      });
    } catch (error) {
      console.error('Withdraw corroboration error:', error);
      res.status(500).json({ success: false, message: 'Failed to withdraw corroboration.' });
    }
  }
);

// POST /api/complaints/:id/vote - Backward-compatible toggle endpoint delegating to GramSure corroboration
router.post(
  '/:id/vote',
  corroborateLimiter,
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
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

      const requestedType = req.body?.responseType
        ? corroborateSchema.safeParse(req.body)
        : null;
      if (requestedType && !requestedType.success) {
        res.status(400).json({
          success: false,
          message: requestedType.error.errors[0]?.message || 'Invalid response type.',
        });
        return;
      }

      const result = await handleCorroborationMutation({
        complaintId: complaint.id,
        userId: req.user.id,
        mode: 'TOGGLE',
        responseType: requestedType?.data.responseType,
      });

      res.json({
        success: true,
        message: result.voted
          ? 'Thank you! Your confirmation response has been recorded.'
          : 'Your confirmation response has been withdrawn.',
        data: {
          complaintId: complaint.id,
          ...result,
        },
      });
    } catch (error) {
      console.error('Toggle vote error:', error);
      res.status(500).json({ success: false, message: 'Failed to update confirmation vote.' });
    }
  }
);

// GET /api/complaints/:id/evidence - Retrieve supporting evidence for a complaint (privacy-safe)
router.get('/:id/evidence', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const complaint = await prisma.complaint.findUnique({
      where: { id: req.params.id },
      select: { id: true },
    });

    if (!complaint) {
      res.status(404).json({ success: false, message: 'Complaint not found.' });
      return;
    }

    const evidenceList = await prisma.supportingEvidence.findMany({
      where: { complaintId: complaint.id },
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: { id: true, name: true, role: true },
        },
      },
    });

    const sanitize = req.user?.role !== 'ADMIN';
    const data = evidenceList.map((ev) => ({
      id: ev.id,
      complaintId: ev.complaintId,
      imageUrl: ev.imageUrl,
      explanation: ev.explanation,
      observedAt: ev.observedAt,
      landmark: ev.landmark,
      latitude: ev.latitude,
      longitude: ev.longitude,
      createdAt: ev.createdAt,
      isOwnEvidence: req.user ? ev.userId === req.user.id : false,
      user: {
        name: sanitize
          ? `${ev.user.name.split(' ')[0]} (Resident)`
          : ev.user.name,
        role: ev.user.role,
      },
    }));

    res.json({ success: true, data });
  } catch (error) {
    console.error('Get supporting evidence error:', error);
    res.status(500).json({ success: false, message: 'Failed to retrieve supporting evidence.' });
  }
});

// POST /api/complaints/:id/evidence - Citizen submits supporting photo/notes/GPS evidence
router.post(
  '/:id/evidence',
  evidenceLimiter,
  requireRole('CITIZEN'),
  uploadComplaintImage.single('image'),
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const complaint = await prisma.complaint.findUnique({
        where: { id: req.params.id },
      });

      if (!complaint) {
        res.status(404).json({ success: false, message: 'Complaint not found.' });
        return;
      }

      if (complaint.status === 'RESOLVED' || complaint.status === 'REJECTED') {
        res.status(400).json({
          success: false,
          message: 'Supporting evidence cannot be added to resolved or rejected complaints.',
        });
        return;
      }

      const parsed = supportingEvidenceSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: parsed.error.errors[0]?.message || 'Invalid supporting evidence input.',
        });
        return;
      }

      const { explanation, observedAt, landmark, latitude, longitude } = parsed.data;
      const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;

      // Prevent duplicate identical evidence submissions by the same user on the same complaint
      const duplicateCheck = await prisma.supportingEvidence.findFirst({
        where: {
          complaintId: complaint.id,
          userId: req.user!.id,
          explanation,
        },
        select: { id: true },
      });

      if (duplicateCheck) {
        res.status(400).json({
          success: false,
          message: 'You have already submitted identical supporting evidence for this complaint.',
        });
        return;
      }

      const result = await prisma.$transaction(async (tx) => {
        const created = await tx.supportingEvidence.create({
          data: {
            complaintId: complaint.id,
            userId: req.user!.id,
            imageUrl,
            explanation,
            observedAt: new Date(observedAt),
            landmark: landmark || null,
            latitude: latitude !== undefined ? latitude : null,
            longitude: longitude !== undefined ? longitude : null,
          },
        });

        const verificationStatus = await syncComplaintVerificationStatus(tx, complaint.id);

        const refreshed = await tx.complaint.findUnique({
          where: { id: complaint.id },
          include: {
            votes: { select: { responseType: true, isLegacy: true } },
            supportingEvidence: { select: { latitude: true, longitude: true } },
            inspections: {
              orderBy: { assignedAt: 'desc' },
              select: { status: true, finding: true, assignedAt: true },
            },
          },
        });

        const gramSureSummary = buildGramSureSummary({
          votes: refreshed?.votes,
          supportingEvidence: refreshed?.supportingEvidence,
          inspections: refreshed?.inspections,
          imageUrl: refreshed?.imageUrl,
          latitude: refreshed?.latitude,
          longitude: refreshed?.longitude,
          status: refreshed?.status,
          verificationStatus,
          officialVerificationOutcome: refreshed?.officialVerificationOutcome,
        });

        return { created, verificationStatus, gramSureSummary };
      });

      res.status(201).json({
        success: true,
        message: 'Supporting evidence added successfully.',
        data: {
          evidence: {
            id: result.created.id,
            complaintId: result.created.complaintId,
            imageUrl: result.created.imageUrl,
            explanation: result.created.explanation,
            observedAt: result.created.observedAt,
            landmark: result.created.landmark,
            latitude: result.created.latitude,
            longitude: result.created.longitude,
            createdAt: result.created.createdAt,
            isOwnEvidence: true,
            user: {
              name: `${req.user!.name.split(' ')[0]} (Resident)`,
              role: req.user!.role,
            },
          },
          verificationStatus: result.verificationStatus,
          gramSureSummary: result.gramSureSummary,
        },
      });
    } catch (error) {
      console.error('Submit supporting evidence error:', error);
      res.status(500).json({ success: false, message: 'Failed to submit supporting evidence.' });
    }
  }
);

// DELETE /api/complaints/:id/evidence/:evidenceId - Owner or Admin removes supporting evidence
router.delete(
  '/:id/evidence/:evidenceId',
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, message: 'Unauthorized' });
        return;
      }

      const evidence = await prisma.supportingEvidence.findUnique({
        where: { id: req.params.evidenceId },
      });

      if (!evidence || evidence.complaintId !== req.params.id) {
        res.status(404).json({ success: false, message: 'Supporting evidence not found.' });
        return;
      }

      if (req.user.role !== 'ADMIN' && evidence.userId !== req.user.id) {
        res.status(403).json({
          success: false,
          message: 'Access denied: You can only delete your own supporting evidence.',
        });
        return;
      }

      const verificationStatus = await prisma.$transaction(async (tx) => {
        await tx.supportingEvidence.delete({ where: { id: evidence.id } });
        return syncComplaintVerificationStatus(tx, evidence.complaintId);
      });

      res.json({
        success: true,
        message: 'Supporting evidence deleted.',
        data: { verificationStatus },
      });
    } catch (error) {
      console.error('Delete supporting evidence error:', error);
      res.status(500).json({ success: false, message: 'Failed to delete supporting evidence.' });
    }
  }
);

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
          select: { votes: true, supportingEvidence: true },
        },
        votes: {
          select: { userId: true, responseType: true, isLegacy: true },
        },
        supportingEvidence: {
          orderBy: { createdAt: 'desc' },
          include: {
            user: { select: { id: true, name: true, role: true } },
          },
        },
        inspections: {
          orderBy: { assignedAt: 'desc' },
          include: {
            staff: { select: { id: true, name: true, department: true } },
          },
        },
        verificationDecisions: {
          orderBy: { createdAt: 'desc' },
          include: {
            admin: { select: { id: true, name: true } },
          },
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

    // Role verification: citizen can only view their own complaint; admin/staff can view authorized complaints
    if (req.user.role === 'CITIZEN' && complaint.userId !== req.user.id) {
      res.status(403).json({
        success: false,
        message: 'Access denied: You are not authorized to view this complaint.',
      });
      return;
    }

    if (req.user.role === 'STAFF') {
      const assignedToStaff = complaint.inspections.some((ins) => ins.staffId === req.user!.id);
      if (!assignedToStaff) {
        res.status(403).json({
          success: false,
          message: 'Access denied: You can only view complaints assigned to you for inspection.',
        });
        return;
      }
    }

    res.json({
      success: true,
      data: attachVoteMetadata(complaint, req.user.id, {
        includeFullVotes: true,
        sanitizePublic: req.user.role !== 'ADMIN',
      }),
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
