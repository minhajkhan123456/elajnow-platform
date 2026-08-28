import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { AuthedRequest, requireAuth, requireRole } from "../middleware/auth";
import { logAudit } from "../lib/audit";

const router = Router();
router.use(requireAuth, requireRole("ADMIN"));

function pctGrowth(current: number, previous: number) {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 100);
}

router.get("/overview", async (_req, res) => {
  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);

  const [
    totalPatients,
    patientsPrev30,
    verifiedDoctors,
    verifiedDoctorsPrev30,
    activeDoctors,
    totalConsultations,
    consultationsPrev30,
    completedConsultations,
    cancelledConsultations,
    revenueAgg,
    refundsAgg,
    waitingConsultations,
  ] = await Promise.all([
    prisma.patientProfile.count(),
    prisma.patientProfile.count({ where: { createdAt: { gte: sixtyDaysAgo, lt: thirtyDaysAgo } } }),
    prisma.doctorProfile.count({ where: { status: "VERIFIED" } }),
    prisma.doctorProfile.count({ where: { status: "VERIFIED", createdAt: { gte: sixtyDaysAgo, lt: thirtyDaysAgo } } }),
    prisma.doctorProfile.count({ where: { availability: { in: ["ONLINE", "BUSY"] } } }),
    prisma.consultation.count(),
    prisma.consultation.count({ where: { createdAt: { gte: sixtyDaysAgo, lt: thirtyDaysAgo } } }),
    prisma.consultation.count({ where: { status: "COMPLETED" } }),
    prisma.consultation.count({ where: { status: "CANCELLED" } }),
    prisma.payment.aggregate({ where: { status: "PAID" }, _sum: { amount: true } }),
    prisma.refund.aggregate({ _sum: { amount: true } }),
    prisma.consultation.findMany({ where: { status: "WAITING_FOR_ASSIGNMENT" }, select: { paidAt: true } }),
  ]);

  const waitTimes = waitingConsultations.filter((c) => c.paidAt).map((c) => (Date.now() - new Date(c.paidAt!).getTime()) / 60000);
  const avgWaitingMinutes = waitTimes.length ? Math.round(waitTimes.reduce((a, b) => a + b, 0) / waitTimes.length) : 0;

  const byDayRaw = await prisma.$queryRawUnsafe<{ day: string; count: bigint }[]>(
    `SELECT to_char("createdAt", 'YYYY-MM-DD') as day, count(*)::bigint as count FROM "Consultation" WHERE "createdAt" > NOW() - INTERVAL '14 days' GROUP BY 1 ORDER BY 1`
  );
  const bySpecialtyRaw = await prisma.$queryRawUnsafe<{ specialty: string; count: bigint }[]>(
    `SELECT d.specialty as specialty, count(*)::bigint as count FROM "Consultation" c JOIN "DoctorProfile" d ON c."doctorId" = d.id GROUP BY 1 ORDER BY 2 DESC LIMIT 10`
  );
  const byMethod = await prisma.consultation.groupBy({ by: ["method"], _count: true });

  return res.json({
    totalPatients,
    totalPatientsGrowth: pctGrowth(totalPatients, patientsPrev30),
    verifiedDoctors,
    verifiedDoctorsGrowth: pctGrowth(verifiedDoctors, verifiedDoctorsPrev30),
    activeDoctors,
    totalConsultations,
    totalConsultationsGrowth: pctGrowth(totalConsultations, consultationsPrev30),
    completedConsultations,
    cancelledConsultations,
    avgWaitingMinutes,
    totalRevenue: revenueAgg._sum.amount ?? 0,
    totalRefunds: refundsAgg._sum.amount ?? 0,
    consultationsByDay: byDayRaw.map((r) => ({ day: r.day, count: Number(r.count) })),
    consultationsBySpecialty: bySpecialtyRaw.map((r) => ({ specialty: r.specialty, count: Number(r.count) })),
    consultationsByMethod: byMethod.map((r) => ({ method: r.method, count: r._count })),
  });
});

// Doctor management
router.get("/doctors", async (req, res) => {
  const { status, specialty, availability, q } = req.query as Record<string, string | undefined>;
  const doctors = await prisma.doctorProfile.findMany({
    where: {
      ...(status ? { status: status as any } : {}),
      ...(specialty ? { specialty: { equals: specialty, mode: "insensitive" } } : {}),
      ...(availability ? { availability: availability as any } : {}),
      ...(q ? { fullName: { contains: q, mode: "insensitive" } } : {}),
    },
    include: { documents: true, user: { select: { email: true, status: true } } },
    orderBy: { createdAt: "desc" },
  });
  return res.json(doctors);
});

const doctorStatusSchema = z.object({ status: z.enum(["PENDING", "UNDER_REVIEW", "VERIFIED", "REJECTED", "SUSPENDED"]) });

router.patch("/doctors/:id/status", async (req: AuthedRequest, res) => {
  const parsed = doctorStatusSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const doctor = await prisma.doctorProfile.update({ where: { id: req.params.id }, data: { status: parsed.data.status } });
  if (parsed.data.status === "SUSPENDED" || parsed.data.status === "VERIFIED") {
    await prisma.user.update({ where: { id: doctor.userId }, data: { status: parsed.data.status === "SUSPENDED" ? "SUSPENDED" : "ACTIVE" } });
  }
  await logAudit(req.user!.sub, `DOCTOR_STATUS_${parsed.data.status}`, "DoctorProfile", doctor.id);
  return res.json(doctor);
});

// Patient management
router.get("/patients", async (req, res) => {
  const { q, status } = req.query as Record<string, string | undefined>;
  const patients = await prisma.patientProfile.findMany({
    where: {
      ...(q ? { fullName: { contains: q, mode: "insensitive" } } : {}),
      ...(status ? { user: { status: status as any } } : {}),
    },
    include: { user: { select: { email: true, status: true } }, consultations: { select: { id: true, status: true } } },
    orderBy: { createdAt: "desc" },
  });
  return res.json(patients);
});

router.patch("/patients/:id/status", async (req: AuthedRequest, res) => {
  const schema = z.object({ status: z.enum(["ACTIVE", "SUSPENDED"]) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const patient = await prisma.patientProfile.findUnique({ where: { id: req.params.id } });
  if (!patient) return res.status(404).json({ error: "Patient not found" });
  await prisma.user.update({ where: { id: patient.userId }, data: { status: parsed.data.status } });
  await logAudit(req.user!.sub, `PATIENT_STATUS_${parsed.data.status}`, "PatientProfile", patient.id);
  return res.json({ ...patient, status: parsed.data.status });
});

// Agent management
router.get("/agents", async (_req, res) => {
  const agents = await prisma.agentProfile.findMany({ include: { user: { select: { email: true, status: true } } }, orderBy: { createdAt: "desc" } });
  return res.json(agents);
});

const createAgentSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().min(1),
  team: z.string().optional(),
  region: z.string().optional(),
});

router.post("/agents", async (req: AuthedRequest, res) => {
  const parsed = createAgentSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const { email, password, fullName, team, region } = parsed.data;
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return res.status(409).json({ error: "An account with this email already exists" });
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: { email, passwordHash, role: "AGENT", agentProfile: { create: { fullName, team, region } } },
    include: { agentProfile: true },
  });
  await logAudit(req.user!.sub, "AGENT_CREATED", "AgentProfile", user.agentProfile!.id);
  return res.status(201).json(user.agentProfile);
});

router.patch("/agents/:id", async (req: AuthedRequest, res) => {
  const schema = z.object({ fullName: z.string().optional(), team: z.string().optional(), region: z.string().optional() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const agent = await prisma.agentProfile.update({ where: { id: req.params.id }, data: parsed.data });
  return res.json(agent);
});

router.patch("/agents/:id/status", async (req: AuthedRequest, res) => {
  const schema = z.object({ status: z.enum(["ACTIVE", "SUSPENDED"]) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const agent = await prisma.agentProfile.findUnique({ where: { id: req.params.id } });
  if (!agent) return res.status(404).json({ error: "Agent not found" });
  await prisma.user.update({ where: { id: agent.userId }, data: { status: parsed.data.status } });
  await logAudit(req.user!.sub, `AGENT_STATUS_${parsed.data.status}`, "AgentProfile", agent.id);
  return res.json({ ...agent, status: parsed.data.status });
});

// Payments & refunds
router.get("/payments", async (req, res) => {
  const { status, patientId } = req.query as Record<string, string | undefined>;
  const payments = await prisma.payment.findMany({
    where: {
      ...(status ? { status: status as any } : {}),
      ...(patientId ? { patientId } : {}),
    },
    include: { patient: true, refunds: true, consultation: { include: { doctor: true } } },
    orderBy: { createdAt: "desc" },
  });
  return res.json(payments);
});

const refundSchema = z.object({ amount: z.number().int().positive(), reason: z.string().optional() });

router.post("/payments/:id/refund", async (req: AuthedRequest, res) => {
  const parsed = refundSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const payment = await prisma.payment.findUnique({ where: { id: req.params.id }, include: { refunds: true } });
  if (!payment || payment.status !== "PAID" && payment.status !== "PARTIALLY_REFUNDED") {
    return res.status(409).json({ error: "Payment is not eligible for refund" });
  }
  const alreadyRefunded = payment.refunds.reduce((sum, r) => sum + r.amount, 0);
  if (alreadyRefunded + parsed.data.amount > payment.amount) {
    return res.status(400).json({ error: "Refund amount exceeds payment amount" });
  }
  const newTotal = alreadyRefunded + parsed.data.amount;
  const [refund, updatedPayment] = await prisma.$transaction([
    prisma.refund.create({ data: { paymentId: payment.id, amount: parsed.data.amount, reason: parsed.data.reason } }),
    prisma.payment.update({
      where: { id: payment.id },
      data: { status: newTotal >= payment.amount ? "REFUNDED" : "PARTIALLY_REFUNDED" },
    }),
  ]);
  await logAudit(req.user!.sub, "REFUND_PROCESSED", "Payment", payment.id, { amount: parsed.data.amount });
  return res.status(201).json({ refund, payment: updatedPayment });
});

// Consultations
router.get("/consultations", async (req, res) => {
  const { status, method, doctorId, patientId } = req.query as Record<string, string | undefined>;
  const consultations = await prisma.consultation.findMany({
    where: {
      ...(status ? { status: status as any } : {}),
      ...(method ? { method: method as any } : {}),
      ...(doctorId ? { doctorId } : {}),
      ...(patientId ? { patientId } : {}),
    },
    include: { patient: true, doctor: true, payment: true },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return res.json(consultations);
});

// Settings
router.get("/settings", async (_req, res) => {
  const settings = await prisma.platformSetting.upsert({
    where: { id: "singleton" },
    update: {},
    create: { id: "singleton" },
  });
  return res.json(settings);
});

const settingsSchema = z.object({ commissionPercent: z.number().int().min(0).max(100).optional(), consultationFee: z.number().int().min(0).optional() });

router.patch("/settings", async (req: AuthedRequest, res) => {
  const parsed = settingsSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const settings = await prisma.platformSetting.upsert({
    where: { id: "singleton" },
    update: parsed.data,
    create: { id: "singleton", ...parsed.data },
  });
  await logAudit(req.user!.sub, "SETTINGS_UPDATED", "PlatformSetting", "singleton", parsed.data);
  return res.json(settings);
});

// Audit logs
router.get("/audit-logs", async (req, res) => {
  const { userId, action } = req.query as Record<string, string | undefined>;
  const logs = await prisma.auditLog.findMany({
    where: {
      ...(userId ? { userId } : {}),
      ...(action ? { action: { contains: action, mode: "insensitive" } } : {}),
    },
    include: { user: { select: { email: true, role: true } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return res.json(logs);
});

export default router;
