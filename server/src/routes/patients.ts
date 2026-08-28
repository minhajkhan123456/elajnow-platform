import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { AuthedRequest, requireAuth, requireRole } from "../middleware/auth";

const router = Router();
router.use(requireAuth, requireRole("PATIENT"));

router.get("/profile", async (req: AuthedRequest, res) => {
  const profile = await prisma.patientProfile.findUnique({ where: { userId: req.user!.sub } });
  if (!profile) return res.status(404).json({ error: "Patient profile not found" });
  return res.json(profile);
});

const profileSchema = z.object({
  fullName: z.string().min(1).optional(),
  dateOfBirth: z.string().optional(),
  gender: z.string().optional(),
  phone: z.string().optional(),
  city: z.string().optional(),
  country: z.string().optional(),
  bloodGroup: z.string().optional(),
  allergies: z.string().optional(),
  conditions: z.string().optional(),
  medications: z.string().optional(),
  medicalHistory: z.string().optional(),
  emergencyContactName: z.string().optional(),
  emergencyContactPhone: z.string().optional(),
  photoUrl: z.string().optional(),
});

router.patch("/profile", async (req: AuthedRequest, res) => {
  const parsed = profileSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const { dateOfBirth, ...rest } = parsed.data;
  const updated = await prisma.patientProfile.update({
    where: { userId: req.user!.sub },
    data: { ...rest, dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined },
  });
  return res.json(updated);
});

router.get("/medical-records", async (req: AuthedRequest, res) => {
  const patient = await prisma.patientProfile.findUnique({ where: { userId: req.user!.sub } });
  if (!patient) return res.json([]);
  const records = await prisma.medicalRecord.findMany({
    where: { patientId: patient.id },
    include: { files: true },
    orderBy: { createdAt: "desc" },
  });
  return res.json(records);
});

const recordSchema = z.object({
  title: z.string().min(1),
  category: z.string().min(1),
  files: z.array(z.object({ fileUrl: z.string().min(1), fileName: z.string().min(1) })).default([]),
});

router.post("/medical-records", async (req: AuthedRequest, res) => {
  const parsed = recordSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const patient = await prisma.patientProfile.findUnique({ where: { userId: req.user!.sub } });
  if (!patient) return res.status(404).json({ error: "Patient profile not found" });
  const record = await prisma.medicalRecord.create({
    data: {
      patientId: patient.id,
      title: parsed.data.title,
      category: parsed.data.category,
      files: { create: parsed.data.files },
    },
    include: { files: true },
  });
  return res.status(201).json(record);
});

router.get("/payments", async (req: AuthedRequest, res) => {
  const patient = await prisma.patientProfile.findUnique({ where: { userId: req.user!.sub } });
  if (!patient) return res.json([]);
  const payments = await prisma.payment.findMany({
    where: { patientId: patient.id },
    include: { consultation: true, refunds: true },
    orderBy: { createdAt: "desc" },
  });
  return res.json(payments);
});

export default router;
