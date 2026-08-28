import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { AuthedRequest, requireAuth, requireRole } from "../middleware/auth";

const router = Router();

// Public-ish: list verified, available doctors (for agent assignment screen)
router.get("/available", requireAuth, requireRole("AGENT", "ADMIN"), async (req, res) => {
  const { specialty, language, homeopathic } = req.query as Record<string, string | undefined>;
  const doctors = await prisma.doctorProfile.findMany({
    where: {
      status: "VERIFIED",
      availability: "ONLINE",
      ...(specialty ? { specialty: { equals: specialty, mode: "insensitive" } } : {}),
      ...(language ? { languages: { has: language } } : {}),
      ...(homeopathic === "true" ? { homeopathicQualified: true } : {}),
    },
    orderBy: { fullName: "asc" },
  });
  return res.json(doctors);
});

router.get("/dashboard", requireAuth, requireRole("DOCTOR"), async (req: AuthedRequest, res) => {
  const doctor = await prisma.doctorProfile.findUnique({ where: { userId: req.user!.sub } });
  if (!doctor) return res.status(404).json({ error: "Doctor profile not found" });
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const [waiting, newAssignments, completedToday, earningsToday] = await Promise.all([
    prisma.consultation.count({ where: { doctorId: doctor.id, status: { in: ["ACCEPTED", "IN_PROGRESS"] } } }),
    prisma.consultation.count({ where: { doctorId: doctor.id, status: "AWAITING_DOCTOR_ACCEPTANCE" } }),
    prisma.consultation.count({ where: { doctorId: doctor.id, status: "COMPLETED", completedAt: { gte: startOfDay } } }),
    prisma.doctorEarning.aggregate({
      where: { doctorId: doctor.id, createdAt: { gte: startOfDay } },
      _sum: { netAmount: true },
    }),
  ]);

  return res.json({
    availability: doctor.availability,
    patientsWaiting: waiting,
    newAssignments,
    completedToday,
    earningsTodayCents: earningsToday._sum.netAmount ?? 0,
  });
});

router.patch("/availability", requireAuth, requireRole("DOCTOR"), async (req: AuthedRequest, res) => {
  const schema = z.object({ availability: z.enum(["ONLINE", "BUSY", "OFFLINE"]) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const doctor = await prisma.doctorProfile.update({
    where: { userId: req.user!.sub },
    data: { availability: parsed.data.availability },
  });
  return res.json(doctor);
});

router.get("/earnings", requireAuth, requireRole("DOCTOR"), async (req: AuthedRequest, res) => {
  const doctor = await prisma.doctorProfile.findUnique({ where: { userId: req.user!.sub } });
  if (!doctor) return res.status(404).json({ error: "Doctor profile not found" });
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const [thisMonth, allTime, payouts] = await Promise.all([
    prisma.doctorEarning.aggregate({ where: { doctorId: doctor.id, createdAt: { gte: startOfMonth } }, _sum: { netAmount: true, grossAmount: true }, _count: true }),
    prisma.doctorEarning.aggregate({ where: { doctorId: doctor.id }, _sum: { netAmount: true, grossAmount: true }, _count: true }),
    prisma.payout.findMany({ where: { doctorId: doctor.id }, orderBy: { createdAt: "desc" } }),
  ]);

  return res.json({
    thisMonth: { completed: thisMonth._count, gross: thisMonth._sum.grossAmount ?? 0, net: thisMonth._sum.netAmount ?? 0 },
    allTime: { completed: allTime._count, gross: allTime._sum.grossAmount ?? 0, net: allTime._sum.netAmount ?? 0 },
    pendingPayout: payouts.filter((p) => p.status === "PENDING").reduce((sum, p) => sum + p.amount, 0),
    paidPayout: payouts.filter((p) => p.status === "PAID").reduce((sum, p) => sum + p.amount, 0),
    payouts,
  });
});

router.get("/profile", requireAuth, requireRole("DOCTOR"), async (req: AuthedRequest, res) => {
  const doctor = await prisma.doctorProfile.findUnique({ where: { userId: req.user!.sub }, include: { documents: true, availabilitySlots: true } });
  if (!doctor) return res.status(404).json({ error: "Doctor profile not found" });
  return res.json(doctor);
});

const profileSchema = z.object({
  fullName: z.string().min(1).optional(),
  specialty: z.string().min(1).optional(),
  subSpecialty: z.string().optional(),
  qualification: z.string().optional(),
  experienceYears: z.number().int().min(0).optional(),
  languages: z.array(z.string()).optional(),
  hospitalAffiliation: z.string().optional(),
  bio: z.string().optional(),
  photoUrl: z.string().optional(),
});

router.patch("/profile", requireAuth, requireRole("DOCTOR"), async (req: AuthedRequest, res) => {
  const parsed = profileSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const doctor = await prisma.doctorProfile.update({ where: { userId: req.user!.sub }, data: parsed.data });
  return res.json(doctor);
});

router.post("/prescriptions/:consultationId", requireAuth, requireRole("DOCTOR"), async (req: AuthedRequest, res) => {
  const schema = z.object({
    diagnosis: z.string().optional(),
    advice: z.string().optional(),
    recommendedTests: z.string().optional(),
    followUpDate: z.string().optional(),
    notes: z.string().optional(),
    items: z.array(z.object({
      medicineName: z.string().min(1),
      strength: z.string().optional(),
      dosage: z.string().optional(),
      frequency: z.string().optional(),
      duration: z.string().optional(),
    })).min(1),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const doctor = await prisma.doctorProfile.findUnique({ where: { userId: req.user!.sub } });
  const consultation = await prisma.consultation.findUnique({ where: { id: req.params.consultationId } });
  if (!consultation || consultation.doctorId !== doctor?.id) {
    return res.status(404).json({ error: "Consultation not found" });
  }

  const { items, followUpDate, ...rest } = parsed.data;
  const prescription = await prisma.prescription.create({
    data: {
      consultationId: consultation.id,
      doctorId: doctor!.id,
      followUpDate: followUpDate ? new Date(followUpDate) : undefined,
      ...rest,
      items: { create: items },
    },
    include: { items: true },
  });
  return res.status(201).json(prescription);
});

export default router;
