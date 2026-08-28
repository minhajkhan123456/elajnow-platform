import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { AuthedRequest, requireAuth, requireRole } from "../middleware/auth";
import { logAudit } from "../lib/audit";
import { notify } from "../lib/notify";
import { getIO } from "../sockets/io";

const router = Router();

// Create a draft consultation (patient)
router.post("/", requireAuth, requireRole("PATIENT"), async (req: AuthedRequest, res) => {
  const patient = await prisma.patientProfile.findUnique({ where: { userId: req.user!.sub } });
  if (!patient) return res.status(404).json({ error: "Patient profile not found" });
  const setting = await prisma.platformSetting.findUnique({ where: { id: "singleton" } });
  const consultation = await prisma.consultation.create({
    data: {
      patientId: patient.id,
      status: "DRAFT",
      feeAmount: setting?.consultationFee ?? 2500,
    },
  });
  return res.status(201).json(consultation);
});

const updateSchema = z.object({
  healthConcern: z.string().optional(),
  symptoms: z.string().optional(),
  symptomDuration: z.string().optional(),
  symptomSeverity: z.string().optional(),
  preferredLanguage: z.string().optional(),
  method: z.enum(["CHAT", "AUDIO", "VIDEO"]).optional(),
  homeopathicPreference: z.boolean().optional(),
  isEmergency: z.boolean().optional(),
});

// Update wizard fields (patient)
router.patch("/:id", requireAuth, requireRole("PATIENT"), async (req: AuthedRequest, res) => {
  const patient = await prisma.patientProfile.findUnique({ where: { userId: req.user!.sub } });
  const consultation = await prisma.consultation.findUnique({ where: { id: req.params.id } });
  if (!consultation || consultation.patientId !== patient?.id) {
    return res.status(404).json({ error: "Consultation not found" });
  }
  if (consultation.status !== "DRAFT") {
    return res.status(409).json({ error: "Consultation can no longer be edited" });
  }
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const updated = await prisma.consultation.update({
    where: { id: consultation.id },
    data: parsed.data,
  });
  return res.json(updated);
});

// File upload references for a draft consultation (metadata only; actual storage handled by object storage layer)
router.post("/:id/files", requireAuth, requireRole("PATIENT"), async (req: AuthedRequest, res) => {
  const schema = z.object({ fileUrl: z.string().min(1), fileName: z.string().min(1) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const patient = await prisma.patientProfile.findUnique({ where: { userId: req.user!.sub } });
  const consultation = await prisma.consultation.findUnique({ where: { id: req.params.id } });
  if (!consultation || consultation.patientId !== patient?.id) {
    return res.status(404).json({ error: "Consultation not found" });
  }
  const file = await prisma.consultationFile.create({
    data: { consultationId: consultation.id, fileUrl: parsed.data.fileUrl, fileName: parsed.data.fileName },
  });
  return res.status(201).json(file);
});

// Mock payment - completes consultation payment and moves it into the assignment queue
router.post("/:id/pay", requireAuth, requireRole("PATIENT"), async (req: AuthedRequest, res) => {
  const patient = await prisma.patientProfile.findUnique({ where: { userId: req.user!.sub } });
  const consultation = await prisma.consultation.findUnique({ where: { id: req.params.id } });
  if (!consultation || consultation.patientId !== patient?.id) {
    return res.status(404).json({ error: "Consultation not found" });
  }
  if (!["DRAFT", "AWAITING_PAYMENT"].includes(consultation.status)) {
    return res.status(409).json({ error: "Consultation is not awaiting payment" });
  }
  if (!consultation.healthConcern) {
    return res.status(400).json({ error: "Please complete the consultation details before paying" });
  }
  const schema = z.object({ method: z.string().default("card") });
  const { method } = schema.parse(req.body ?? {});

  const [payment, updated] = await prisma.$transaction([
    prisma.payment.create({
      data: {
        consultationId: consultation.id,
        patientId: patient!.id,
        amount: consultation.feeAmount,
        status: "PAID",
        method,
        reference: `MOCK-${Date.now()}`,
        paidAt: new Date(),
      },
    }),
    prisma.consultation.update({
      where: { id: consultation.id },
      data: { status: "WAITING_FOR_ASSIGNMENT", paidAt: new Date() },
    }),
  ]);

  await logAudit(req.user!.sub, "PAYMENT_COMPLETED", "Consultation", consultation.id);
  getIO()?.to("agents").emit("queue:updated");
  return res.json({ payment, consultation: updated });
});

// Patient: list own consultations
router.get("/mine", requireAuth, requireRole("PATIENT"), async (req: AuthedRequest, res) => {
  const patient = await prisma.patientProfile.findUnique({ where: { userId: req.user!.sub } });
  if (!patient) return res.json([]);
  const consultations = await prisma.consultation.findMany({
    where: { patientId: patient.id },
    orderBy: { createdAt: "desc" },
    include: { doctor: true, payment: true, prescription: { include: { items: true } } },
  });
  return res.json(consultations);
});

// Agent: waiting queue
router.get("/queue", requireAuth, requireRole("AGENT", "ADMIN"), async (_req, res) => {
  const consultations = await prisma.consultation.findMany({
    where: { status: "WAITING_FOR_ASSIGNMENT" },
    orderBy: { paidAt: "asc" },
    include: { patient: true, files: true, payment: true },
  });
  return res.json(consultations);
});

// Agent: assign a doctor to a waiting consultation
router.post("/:id/assign", requireAuth, requireRole("AGENT", "ADMIN"), async (req: AuthedRequest, res) => {
  const schema = z.object({ doctorId: z.string().min(1) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const consultation = await prisma.consultation.findUnique({ where: { id: req.params.id } });
  if (!consultation || consultation.status !== "WAITING_FOR_ASSIGNMENT") {
    return res.status(409).json({ error: "Consultation is not waiting for assignment" });
  }
  const doctor = await prisma.doctorProfile.findUnique({ where: { id: parsed.data.doctorId } });
  if (!doctor || doctor.status !== "VERIFIED") {
    return res.status(400).json({ error: "Doctor is not eligible for assignment" });
  }
  const [assignment, updated] = await prisma.$transaction([
    prisma.consultationAssignment.create({
      data: { consultationId: consultation.id, doctorId: doctor.id, assignedById: req.user!.sub },
    }),
    prisma.consultation.update({
      where: { id: consultation.id },
      data: { doctorId: doctor.id, status: "AWAITING_DOCTOR_ACCEPTANCE", assignedAt: new Date() },
    }),
  ]);
  await notify(doctor.userId, "NEW_CONSULTATION_REQUEST", "New consultation request", "A patient has been assigned to you.");
  await logAudit(req.user!.sub, "DOCTOR_ASSIGNED", "Consultation", consultation.id);
  getIO()?.to(`doctor:${doctor.id}`).emit("consultation:assigned", { consultationId: consultation.id });
  getIO()?.to("agents").emit("queue:updated");
  return res.json({ assignment, consultation: updated });
});

// Doctor: incoming requests
router.get("/requests", requireAuth, requireRole("DOCTOR"), async (req: AuthedRequest, res) => {
  const doctor = await prisma.doctorProfile.findUnique({ where: { userId: req.user!.sub } });
  if (!doctor) return res.json([]);
  const consultations = await prisma.consultation.findMany({
    where: { doctorId: doctor.id, status: "AWAITING_DOCTOR_ACCEPTANCE" },
    include: { patient: true, files: true },
    orderBy: { assignedAt: "asc" },
  });
  return res.json(consultations);
});

// Doctor: active consultations
router.get("/active", requireAuth, requireRole("DOCTOR"), async (req: AuthedRequest, res) => {
  const doctor = await prisma.doctorProfile.findUnique({ where: { userId: req.user!.sub } });
  if (!doctor) return res.json([]);
  const consultations = await prisma.consultation.findMany({
    where: { doctorId: doctor.id, status: { in: ["ACCEPTED", "IN_PROGRESS"] } },
    include: { patient: true },
    orderBy: { acceptedAt: "asc" },
  });
  return res.json(consultations);
});

router.post("/:id/accept", requireAuth, requireRole("DOCTOR"), async (req: AuthedRequest, res) => {
  const doctor = await prisma.doctorProfile.findUnique({ where: { userId: req.user!.sub } });
  const consultation = await prisma.consultation.findUnique({ where: { id: req.params.id } });
  if (!consultation || consultation.doctorId !== doctor?.id || consultation.status !== "AWAITING_DOCTOR_ACCEPTANCE") {
    return res.status(409).json({ error: "Consultation is not awaiting your acceptance" });
  }
  const updated = await prisma.consultation.update({
    where: { id: consultation.id },
    data: { status: "ACCEPTED", acceptedAt: new Date() },
  });
  await prisma.consultationAssignment.updateMany({
    where: { consultationId: consultation.id, doctorId: doctor!.id, status: "PENDING" },
    data: { status: "ACCEPTED", respondedAt: new Date() },
  });
  const patient = await prisma.patientProfile.findUnique({ where: { id: consultation.patientId } });
  if (patient) await notify(patient.userId, "DOCTOR_ASSIGNED", "Doctor accepted your consultation", "Your consultation is starting shortly.");
  getIO()?.to(`consultation:${consultation.id}`).emit("consultation:accepted");
  return res.json(updated);
});

router.post("/:id/decline", requireAuth, requireRole("DOCTOR"), async (req: AuthedRequest, res) => {
  const doctor = await prisma.doctorProfile.findUnique({ where: { userId: req.user!.sub } });
  const consultation = await prisma.consultation.findUnique({ where: { id: req.params.id } });
  if (!consultation || consultation.doctorId !== doctor?.id || consultation.status !== "AWAITING_DOCTOR_ACCEPTANCE") {
    return res.status(409).json({ error: "Consultation is not awaiting your acceptance" });
  }
  const updated = await prisma.consultation.update({
    where: { id: consultation.id },
    data: { status: "WAITING_FOR_ASSIGNMENT", doctorId: null },
  });
  await prisma.consultationAssignment.updateMany({
    where: { consultationId: consultation.id, doctorId: doctor!.id, status: "PENDING" },
    data: { status: "DECLINED", respondedAt: new Date() },
  });
  getIO()?.to("agents").emit("queue:updated");
  return res.json(updated);
});

router.post("/:id/start", requireAuth, requireRole("DOCTOR"), async (req: AuthedRequest, res) => {
  const doctor = await prisma.doctorProfile.findUnique({ where: { userId: req.user!.sub } });
  const consultation = await prisma.consultation.findUnique({ where: { id: req.params.id } });
  if (!consultation || consultation.doctorId !== doctor?.id || consultation.status !== "ACCEPTED") {
    return res.status(409).json({ error: "Consultation cannot be started" });
  }
  const updated = await prisma.consultation.update({
    where: { id: consultation.id },
    data: { status: "IN_PROGRESS", startedAt: new Date() },
  });
  return res.json(updated);
});

router.post("/:id/complete", requireAuth, requireRole("DOCTOR"), async (req: AuthedRequest, res) => {
  const doctor = await prisma.doctorProfile.findUnique({ where: { userId: req.user!.sub } });
  const consultation = await prisma.consultation.findUnique({ where: { id: req.params.id } });
  if (!consultation || consultation.doctorId !== doctor?.id || consultation.status !== "IN_PROGRESS") {
    return res.status(409).json({ error: "Consultation is not in progress" });
  }
  const setting = await prisma.platformSetting.findUnique({ where: { id: "singleton" } });
  const commissionPercent = setting?.commissionPercent ?? 20;
  const gross = consultation.feeAmount;
  const net = Math.round(gross * (1 - commissionPercent / 100));
  const [updated] = await prisma.$transaction([
    prisma.consultation.update({
      where: { id: consultation.id },
      data: { status: "COMPLETED", completedAt: new Date() },
    }),
    prisma.doctorEarning.create({
      data: {
        consultationId: consultation.id,
        doctorId: doctor!.id,
        grossAmount: gross,
        commissionPercent,
        netAmount: net,
      },
    }),
  ]);
  const patient = await prisma.patientProfile.findUnique({ where: { id: consultation.patientId } });
  if (patient) await notify(patient.userId, "PRESCRIPTION_READY", "Consultation completed", "Your prescription is ready to view.");
  return res.json(updated);
});

router.get("/:id", requireAuth, async (req: AuthedRequest, res) => {
  const consultation = await prisma.consultation.findUnique({
    where: { id: req.params.id },
    include: { patient: true, doctor: true, files: true, payment: true, prescription: { include: { items: true } } },
  });
  if (!consultation) return res.status(404).json({ error: "Consultation not found" });
  return res.json(consultation);
});

router.get("/:id/messages", requireAuth, async (req, res) => {
  const messages = await prisma.consultationMessage.findMany({
    where: { consultationId: req.params.id },
    orderBy: { createdAt: "asc" },
  });
  return res.json(messages);
});

router.post("/:id/messages", requireAuth, async (req: AuthedRequest, res) => {
  const schema = z.object({ content: z.string().min(1) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const message = await prisma.consultationMessage.create({
    data: {
      consultationId: req.params.id,
      senderId: req.user!.sub,
      senderRole: req.user!.role,
      content: parsed.data.content,
    },
  });
  getIO()?.to(`consultation:${req.params.id}`).emit("message:new", message);
  return res.status(201).json(message);
});

export default router;
