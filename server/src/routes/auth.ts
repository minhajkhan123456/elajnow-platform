import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { signToken } from "../lib/jwt";

const router = Router();

const patientSignupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().min(1),
});

router.post("/patient/signup", async (req, res) => {
  const parsed = patientSignupSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }
  const { email, password, fullName } = parsed.data;
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return res.status(409).json({ error: "An account with this email already exists" });
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      role: "PATIENT",
      patientProfile: { create: { fullName } },
    },
    include: { patientProfile: true },
  });
  const token = signToken({ sub: user.id, role: "PATIENT", email: user.email });
  return res.status(201).json({ token, user: { id: user.id, email: user.email, role: user.role, profile: user.patientProfile } });
});

router.post("/patient/google", async (req, res) => {
  const schema = z.object({ email: z.string().email(), fullName: z.string().min(1), googleId: z.string().min(1) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const { email, fullName, googleId } = parsed.data;
  let user = await prisma.user.findUnique({ where: { email }, include: { patientProfile: true } });
  if (!user) {
    user = await prisma.user.create({
      data: {
        email,
        role: "PATIENT",
        googleId,
        emailVerified: true,
        patientProfile: { create: { fullName } },
      },
      include: { patientProfile: true },
    });
  } else if (user.role !== "PATIENT" || !user.googleId || user.googleId !== googleId) {
    // Prevent Google sign-in from taking over an existing password-based (or mismatched) account.
    return res.status(409).json({ error: "An account with this email already exists. Please sign in with your password instead." });
  }
  const token = signToken({ sub: user.id, role: "PATIENT", email: user.email });
  return res.json({ token, user: { id: user.id, email: user.email, role: user.role, profile: user.patientProfile } });
});

const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1) });

function loginHandler(role: "PATIENT" | "DOCTOR" | "AGENT" | "ADMIN") {
  return async (req: import("express").Request, res: import("express").Response) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    const { email, password } = parsed.data;
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        patientProfile: true,
        doctorProfile: true,
        agentProfile: true,
        adminProfile: true,
      },
    });
    if (!user || user.role !== role || !user.passwordHash) {
      return res.status(401).json({ error: "Invalid credentials" });
    }
    if (user.status === "SUSPENDED") {
      return res.status(403).json({ error: "Account suspended. Contact support." });
    }
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) return res.status(401).json({ error: "Invalid credentials" });
    const token = signToken({ sub: user.id, role: user.role, email: user.email });
    const profile =
      user.patientProfile || user.doctorProfile || user.agentProfile || user.adminProfile || null;
    return res.json({ token, user: { id: user.id, email: user.email, role: user.role, status: user.status, profile } });
  };
}

router.post("/patient/login", loginHandler("PATIENT"));
router.post("/doctor/login", loginHandler("DOCTOR"));
router.post("/agent/login", loginHandler("AGENT"));
router.post("/admin/login", loginHandler("ADMIN"));

const doctorApplySchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().min(1),
  specialty: z.string().min(1),
  qualification: z.string().optional(),
  experienceYears: z.number().int().min(0).optional(),
  languages: z.array(z.string()).optional(),
  hospitalAffiliation: z.string().optional(),
  licenseNumber: z.string().optional(),
  homeopathicQualified: z.boolean().optional(),
});

router.post("/doctor/apply", async (req, res) => {
  const parsed = doctorApplySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  const { email, password, fullName, ...rest } = parsed.data;
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return res.status(409).json({ error: "An account with this email already exists" });
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
      role: "DOCTOR",
      status: "PENDING",
      doctorProfile: {
        create: {
          fullName,
          specialty: rest.specialty,
          qualification: rest.qualification,
          experienceYears: rest.experienceYears ?? 0,
          languages: rest.languages ?? [],
          hospitalAffiliation: rest.hospitalAffiliation,
          licenseNumber: rest.licenseNumber,
          homeopathicQualified: rest.homeopathicQualified ?? false,
          status: "PENDING",
        },
      },
    },
    include: { doctorProfile: true },
  });
  return res.status(201).json({
    message: "Application submitted. Our team will review your credentials.",
    doctorId: user.doctorProfile?.id,
  });
});

export default router;
