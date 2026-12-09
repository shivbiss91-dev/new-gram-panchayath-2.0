import { Router, Response } from 'express';
import prisma from '../database';
import { authenticate, requireRole } from '../middleware/auth';
import { createRateLimiter } from '../middleware/rateLimit';
import { uploadComplaintImage } from '../middleware/upload';
import { AuthenticatedRequest } from '../types';
import { submitInspectionFindingSchema } from '../validators/schemas';
import {
  attachVoteMetadata,
  syncComplaintVerificationStatus,
} from '../utils/complaintCredibility';

const router = Router();

const inspectionSubmitLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 20,
  testMaxRequests: 60,
  message: 'Too many inspection submissions. Please wait a moment and try again.',
});

router.use(authenticate);
router.use(requireRole('STAFF', 'ADMIN'));

// GET /api/staff/inspections - View assigned field verification tasks
router.get('/inspections', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { status } = req.query as { status?: string };
    const where: Record<string, any> = {};

    if (req.user!.role === 'STAFF') {
      where.staffId = req.user!.id;
    }

    if (status && status !== 'ALL') {
      where.status = status.trim().toUpperCase();
    }

    const inspections = await prisma.fieldInspection.findMany({
      where,
      orderBy: [{ assignedAt: 'desc' }],
      include: {
        assignedBy: {
          select: { id: true, name: true, role: true },
        },
        staff: {
          select: { id: true, name: true, department: true, role: true },
        },
        complaint: {
          include: {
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
              select: { id: true, status: true, finding: true, assignedAt: true },
            },
            verificationDecisions: {
              orderBy: { createdAt: 'desc' },
              include: {
                admin: { select: { id: true, name: true } },
              },
            },
          },
        },
      },
    });

    const formatted = inspections.map((ins) => {
      const enrichedComplaint = attachVoteMetadata(ins.complaint, req.user!.id, {
        includeFullVotes: true,
        sanitizePublic: req.user!.role !== 'ADMIN',
      });
      const { userId: _hidden, ...safeComplaint } = enrichedComplaint;
      const lat = ins.complaint.latitude;
      const lng = ins.complaint.longitude;
      const navigationUrl =
        lat !== null && lat !== undefined && lng !== null && lng !== undefined
          ? `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
          : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ins.complaint.location)}`;

      return {
        id: ins.id,
        complaintId: ins.complaintId,
        assignedById: ins.assignedById,
        staffId: ins.staffId,
        assignmentNotes: ins.assignmentNotes,
        status: ins.status,
        finding: ins.finding,
        inspectionNotes: ins.inspectionNotes,
        photoUrl: ins.photoUrl,
        latitude: ins.latitude,
        longitude: ins.longitude,
        inspectedAt: ins.inspectedAt,
        assignedAt: ins.assignedAt,
        updatedAt: ins.updatedAt,
        assignedBy: ins.assignedBy,
        staff: ins.staff,
        navigationUrl,
        complaint: safeComplaint,
      };
    });

    res.json({
      success: true,
      data: formatted,
    });
  } catch (error) {
    console.error('Staff inspections fetch error:', error);
    res.status(500).json({ success: false, message: 'Failed to load assigned inspections.' });
  }
});

// POST /api/staff/inspections/:inspectionId/findings - Submit field verification findings
router.post(
  '/inspections/:inspectionId/findings',
  inspectionSubmitLimiter,
  uploadComplaintImage.single('image'),
  async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const inspection = await prisma.fieldInspection.findUnique({
        where: { id: req.params.inspectionId },
        include: {
          complaint: true,
          staff: { select: { id: true, name: true, department: true } },
        },
      });

      if (!inspection) {
        res.status(404).json({ success: false, message: 'Inspection assignment not found.' });
        return;
      }

      if (req.user!.role === 'STAFF' && inspection.staffId !== req.user!.id) {
        res.status(403).json({
          success: false,
          message: 'Access denied: This inspection is assigned to another staff member.',
        });
        return;
      }

      if (
        inspection.complaint.status === 'RESOLVED' ||
        inspection.complaint.status === 'REJECTED'
      ) {
        res.status(400).json({
          success: false,
          message: 'Cannot submit inspection findings for a closed complaint.',
        });
        return;
      }

      if (inspection.status === 'REVIEWED') {
        res.status(400).json({
          success: false,
          message:
            'This inspection has already been reviewed by an Administrator. Wait for a new inspection assignment if re-inspection is needed.',
        });
        return;
      }

      const parsed = submitInspectionFindingSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          success: false,
          message: parsed.error.errors[0]?.message || 'Invalid inspection findings payload.',
        });
        return;
      }

      const { finding, inspectionNotes, inspectedAt, latitude, longitude } = parsed.data;
      const photoUrl = req.file ? `/uploads/${req.file.filename}` : inspection.photoUrl;
      const resolvedInspectedAt = inspectedAt ? new Date(inspectedAt) : new Date();

      const updated = await prisma.$transaction(async (tx) => {
        const modifiedInspection = await tx.fieldInspection.update({
          where: { id: inspection.id },
          data: {
            status: 'SUBMITTED',
            finding,
            inspectionNotes,
            photoUrl,
            latitude: latitude !== undefined ? latitude : inspection.latitude,
            longitude: longitude !== undefined ? longitude : inspection.longitude,
            inspectedAt: resolvedInspectedAt,
          },
          include: {
            staff: { select: { id: true, name: true, department: true } },
            assignedBy: { select: { id: true, name: true } },
          },
        });

        // Recalculate verificationStatus -> remains FIELD_VERIFICATION_REQUIRED until Admin reviews & decides
        const verificationStatus = await syncComplaintVerificationStatus(
          tx,
          inspection.complaintId
        );

        await tx.complaintStatusHistory.create({
          data: {
            complaintId: inspection.complaintId,
            status: inspection.complaint.status,
            remarks: `Field Inspection Findings (${finding.replace('_', ' ')}): ${inspectionNotes}`,
            changedBy: `${req.user!.name} (${req.user!.role})`,
          },
        });

        // Notify complaint owner
        await tx.notification.create({
          data: {
            userId: inspection.complaint.userId,
            complaintId: inspection.complaintId,
            title: 'Field Inspection Findings Submitted',
            message: `Field staff submitted inspection findings (${finding.replace('_', ' ')}) for complaint ${inspection.complaint.complaintNumber}. Pending final Panchayat Admin review.`,
          },
        });

        // Notify assigning Admin if different user
        if (inspection.assignedById !== req.user!.id) {
          await tx.notification.create({
            data: {
              userId: inspection.assignedById,
              complaintId: inspection.complaintId,
              title: `Inspection Ready for Review: ${inspection.complaint.complaintNumber}`,
              message: `${req.user!.name} submitted finding "${finding.replace('_', ' ')}" for ${inspection.complaint.complaintNumber}.`,
            },
          });
        }

        return { inspection: modifiedInspection, verificationStatus };
      });

      res.json({
        success: true,
        message: 'Field inspection findings recorded and forwarded for Admin review.',
        data: updated,
      });
    } catch (error) {
      console.error('Submit inspection findings error:', error);
      res.status(500).json({ success: false, message: 'Failed to submit inspection findings.' });
    }
  }
);

export default router;
