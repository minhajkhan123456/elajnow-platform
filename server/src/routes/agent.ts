import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { AuthedRequest, requireAuth, requireRole } from "../middleware/auth";

const router = Router();

router.get("/dashboard", requireAuth, requireRole("AGENT", "ADMIN"), async (_req, res) => {
  const [waiting, homeopathicRequests, unassigned, doctorsOnline, doctorsBusy, activeConsultations, waitingConsultations] = await Promise.all([
    prisma.consultation.count({ where: { status: "WAITING_FOR_ASSIGNMENT" } }),
    prisma.consultation.count({ where: { status: "WAITING_FOR_ASSIGNMENT", homeopathicPreference: true } }),
    prisma.consultation.count({ where: { status: "WAITING_FOR_ASSIGNMENT" } }),
    prisma.doctorProfile.count({ where: { availability: "ONLINE" } }),
    prisma.doctorProfile.count({ where: { availability: "BUSY" } }),
    prisma.consultation.count({ where: { status: { in: ["ACCEPTED", "IN_PROGRESS"] } } }),
    prisma.consultation.findMany({ where: { status: "WAITING_FOR_ASSIGNMENT" }, select: { paidAt: true } }),
  ]);

  const now = Date.now();
  const waitTimes = waitingConsultations
    .filter((c) => c.paidAt)
    .map((c) => (now - new Date(c.paidAt!).getTime()) / 60000);
  const avgWaitingMinutes = waitTimes.length ? Math.round(waitTimes.reduce((a, b) => a + b, 0) / waitTimes.length) : 0;

  return res.json({
    patientsWaiting: waiting,
    avgWaitingMinutes,
    doctorsOnline,
    doctorsBusy,
    homeopathicRequests,
    unassignedRequests: unassigned,
    activeConsultations,
  });
});

router.get("/assistance-requests", requireAuth, requireRole("AGENT", "ADMIN"), async (_req, res) => {
  const requests = await prisma.supportRequest.findMany({
    where: { status: "OPEN" },
    orderBy: { createdAt: "asc" },
    include: { user: { include: { patientProfile: true } } },
  });
  return res.json(requests);
});

router.post("/assistance-requests/:id/resolve", requireAuth, requireRole("AGENT", "ADMIN"), async (req, res) => {
  const request = await prisma.supportRequest.update({
    where: { id: req.params.id },
    data: { status: "RESOLVED" },
  });
  return res.json(request);
});

const supportSchema = z.object({ subject: z.string().min(1), message: z.string().min(1) });

router.post("/support-requests", requireAuth, async (req: AuthedRequest, res) => {
  const parsed = supportSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const request = await prisma.supportRequest.create({
    data: { userId: req.user!.sub, subject: parsed.data.subject, message: parsed.data.message },
  });
  return res.status(201).json(request);
});

export default router;
