import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const DEMO_PASSWORD = "Demo1234!";

async function main() {
  console.log("Seeding demo data (DEMO ONLY - do not use in production)...");

  await prisma.platformSetting.upsert({
    where: { id: "singleton" },
    update: {},
    create: { id: "singleton", commissionPercent: 20, consultationFee: 2500 },
  });

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  // Admin
  await prisma.user.upsert({
    where: { email: "admin@elajnow.demo" },
    update: {},
    create: {
      email: "admin@elajnow.demo",
      passwordHash,
      role: "ADMIN",
      emailVerified: true,
      adminProfile: { create: { fullName: "Demo Admin" } },
    },
  });

  // Agents
  const agentNames = ["Sara Ahmed", "Omar Khalid", "Lina Youssef", "Hassan Ali", "Maya Iskandar"];
  for (let i = 0; i < agentNames.length; i++) {
    const email = `agent${i + 1}@elajnow.demo`;
    await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        passwordHash,
        role: "AGENT",
        emailVerified: true,
        agentProfile: { create: { fullName: agentNames[i], team: "Care Coordination", region: "MENA" } },
      },
    });
  }

  // Doctors
  const doctorData = [
    { name: "Dr. Amina Farouk", specialty: "General Medicine", status: "VERIFIED", availability: "ONLINE", languages: ["English", "Arabic"], homeopathic: false },
    { name: "Dr. Bilal Nasser", specialty: "Pediatrics", status: "VERIFIED", availability: "ONLINE", languages: ["English", "Arabic"], homeopathic: false },
    { name: "Dr. Carla Mendes", specialty: "Dermatology", status: "VERIFIED", availability: "BUSY", languages: ["English"], homeopathic: false },
    { name: "Dr. Danish Iqbal", specialty: "Cardiology", status: "VERIFIED", availability: "ONLINE", languages: ["English", "Urdu"], homeopathic: false },
    { name: "Dr. Elena Petrova", specialty: "Homeopathy", status: "VERIFIED", availability: "ONLINE", languages: ["English", "Russian"], homeopathic: true },
    { name: "Dr. Farid Haddad", specialty: "Internal Medicine", status: "VERIFIED", availability: "OFFLINE", languages: ["Arabic", "French"], homeopathic: false },
    { name: "Dr. Grace Okoro", specialty: "Psychiatry", status: "UNDER_REVIEW", availability: "OFFLINE", languages: ["English"], homeopathic: false },
    { name: "Dr. Hiro Tanaka", specialty: "ENT", status: "PENDING", availability: "OFFLINE", languages: ["English", "Japanese"], homeopathic: false },
    { name: "Dr. Imran Sheikh", specialty: "Homeopathy", status: "VERIFIED", availability: "ONLINE", languages: ["English", "Hindi"], homeopathic: true },
    { name: "Dr. Julia Costa", specialty: "Gynecology", status: "VERIFIED", availability: "ONLINE", languages: ["English", "Portuguese"], homeopathic: false },
    { name: "Dr. Karim Aziz", specialty: "General Medicine", status: "SUSPENDED", availability: "OFFLINE", languages: ["Arabic"], homeopathic: false },
  ];

  const doctors = [];
  for (let i = 0; i < doctorData.length; i++) {
    const d = doctorData[i];
    const email = `doctor${i + 1}@elajnow.demo`;
    const user = await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        passwordHash,
        role: "DOCTOR",
        emailVerified: true,
        status: d.status === "SUSPENDED" ? "SUSPENDED" : "ACTIVE",
        doctorProfile: {
          create: {
            fullName: d.name,
            specialty: d.specialty,
            qualification: "MBBS, MD",
            experienceYears: 5 + i,
            languages: d.languages,
            hospitalAffiliation: "Elajnow Partner Hospital",
            licenseNumber: `LIC-${1000 + i}`,
            homeopathicQualified: d.homeopathic,
            status: d.status as any,
            availability: d.availability as any,
            bio: `${d.name} is a board-certified ${d.specialty} specialist.`,
          },
        },
      },
      include: { doctorProfile: true },
    });
    doctors.push(user.doctorProfile!);
  }

  // Patients
  const patientNames = [
    "John Carter", "Maria Lopez", "Ahmed Saleh", "Priya Nair", "Wei Chen",
    "Fatima Zahra", "Tom Becker", "Aisha Malik", "Diego Fernandez", "Ngozi Adeyemi", "Layla Hussein",
  ];
  const patients = [];
  for (let i = 0; i < patientNames.length; i++) {
    const email = `patient${i + 1}@elajnow.demo`;
    const user = await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        passwordHash,
        role: "PATIENT",
        emailVerified: true,
        patientProfile: {
          create: {
            fullName: patientNames[i],
            gender: i % 2 === 0 ? "Male" : "Female",
            phone: `+1555000${1000 + i}`,
            city: "Springfield",
            country: "USA",
            bloodGroup: "O+",
          },
        },
      },
      include: { patientProfile: true },
    });
    patients.push(user.patientProfile!);
  }

  // Demo consultations across various states
  const verifiedDoctors = doctors.filter((d) => d.status === "VERIFIED");

  // Completed with prescription
  const completed = await prisma.consultation.create({
    data: {
      patientId: patients[0].id,
      doctorId: verifiedDoctors[0].id,
      status: "COMPLETED",
      healthConcern: "Persistent cough and mild fever for 3 days",
      symptoms: "Cough, low-grade fever, fatigue",
      symptomDuration: "3 days",
      symptomSeverity: "Moderate",
      preferredLanguage: "English",
      method: "VIDEO",
      feeAmount: 2500,
      paidAt: new Date(Date.now() - 1000 * 60 * 60 * 5),
      assignedAt: new Date(Date.now() - 1000 * 60 * 60 * 4),
      acceptedAt: new Date(Date.now() - 1000 * 60 * 60 * 4),
      startedAt: new Date(Date.now() - 1000 * 60 * 60 * 3),
      completedAt: new Date(Date.now() - 1000 * 60 * 60 * 2),
    },
  });
  await prisma.payment.create({
    data: {
      consultationId: completed.id,
      patientId: patients[0].id,
      amount: 2500,
      status: "PAID",
      method: "card",
      reference: "DEMO-PAY-1",
      paidAt: completed.paidAt!,
    },
  });
  await prisma.doctorEarning.create({
    data: { consultationId: completed.id, doctorId: verifiedDoctors[0].id, grossAmount: 2500, commissionPercent: 20, netAmount: 2000 },
  });
  await prisma.prescription.create({
    data: {
      consultationId: completed.id,
      doctorId: verifiedDoctors[0].id,
      diagnosis: "Acute viral upper respiratory tract infection",
      advice: "Rest, hydration, and follow up if symptoms worsen after 5 days.",
      recommendedTests: "None required at this time",
      notes: "Patient advised to monitor temperature twice daily.",
      items: {
        create: [
          { medicineName: "Paracetamol", strength: "500mg", dosage: "1 tablet", frequency: "Every 6 hours", duration: "5 days" },
          { medicineName: "Cough Syrup", strength: "10ml", dosage: "10ml", frequency: "Twice daily", duration: "5 days" },
        ],
      },
    },
  });

  // Waiting for assignment (paid, in queue)
  for (let i = 1; i <= 3; i++) {
    const c = await prisma.consultation.create({
      data: {
        patientId: patients[i].id,
        status: "WAITING_FOR_ASSIGNMENT",
        healthConcern: "Skin rash with itching for a week",
        symptoms: "Redness, itching, mild swelling",
        symptomDuration: "1 week",
        symptomSeverity: "Mild",
        preferredLanguage: "English",
        method: i === 1 ? "CHAT" : i === 2 ? "AUDIO" : "VIDEO",
        homeopathicPreference: i === 3,
        feeAmount: 2500,
        paidAt: new Date(Date.now() - 1000 * 60 * (5 * i)),
      },
    });
    await prisma.payment.create({
      data: { consultationId: c.id, patientId: patients[i].id, amount: 2500, status: "PAID", method: "card", reference: `DEMO-PAY-${i + 1}`, paidAt: c.paidAt! },
    });
  }

  // Awaiting doctor acceptance
  const awaiting = await prisma.consultation.create({
    data: {
      patientId: patients[4].id,
      doctorId: verifiedDoctors[1].id,
      status: "AWAITING_DOCTOR_ACCEPTANCE",
      healthConcern: "Headache and dizziness for 2 days",
      symptoms: "Headache, dizziness, nausea",
      symptomDuration: "2 days",
      symptomSeverity: "Moderate",
      preferredLanguage: "English",
      method: "CHAT",
      feeAmount: 2500,
      paidAt: new Date(Date.now() - 1000 * 60 * 15),
      assignedAt: new Date(Date.now() - 1000 * 60 * 2),
    },
  });
  await prisma.payment.create({
    data: { consultationId: awaiting.id, patientId: patients[4].id, amount: 2500, status: "PAID", method: "card", reference: "DEMO-PAY-6", paidAt: awaiting.paidAt! },
  });
  await prisma.consultationAssignment.create({ data: { consultationId: awaiting.id, doctorId: verifiedDoctors[1].id } });

  // In progress
  const inProgress = await prisma.consultation.create({
    data: {
      patientId: patients[5].id,
      doctorId: verifiedDoctors[2].id,
      status: "IN_PROGRESS",
      healthConcern: "Follow-up on chronic back pain",
      symptoms: "Lower back pain, worse when sitting",
      symptomDuration: "3 months",
      symptomSeverity: "Moderate",
      preferredLanguage: "English",
      method: "VIDEO",
      feeAmount: 2500,
      paidAt: new Date(Date.now() - 1000 * 60 * 30),
      assignedAt: new Date(Date.now() - 1000 * 60 * 25),
      acceptedAt: new Date(Date.now() - 1000 * 60 * 20),
      startedAt: new Date(Date.now() - 1000 * 60 * 10),
    },
  });
  await prisma.payment.create({
    data: { consultationId: inProgress.id, patientId: patients[5].id, amount: 2500, status: "PAID", method: "card", reference: "DEMO-PAY-7", paidAt: inProgress.paidAt! },
  });
  await prisma.consultationMessage.create({
    data: { consultationId: inProgress.id, senderId: patients[5].userId, senderRole: "PATIENT", content: "Hi doctor, thanks for seeing me." },
  });

  // Cancelled
  await prisma.consultation.create({
    data: {
      patientId: patients[6].id,
      status: "CANCELLED",
      healthConcern: "General checkup",
      feeAmount: 2500,
      cancelledAt: new Date(Date.now() - 1000 * 60 * 60 * 24),
    },
  });

  // Draft (in-progress wizard, not paid yet)
  await prisma.consultation.create({
    data: {
      patientId: patients[7].id,
      status: "DRAFT",
      healthConcern: "Allergic reaction after eating shellfish",
      feeAmount: 2500,
    },
  });

  // Support/assistance requests
  await prisma.supportRequest.create({
    data: { userId: patients[8].userId, subject: "Need help completing payment", message: "The payment page is not loading for me.", status: "OPEN" },
  });

  console.log("Seed complete.");
  console.log(`Demo login password for all seeded accounts: ${DEMO_PASSWORD}`);
  console.log("Examples: admin@elajnow.demo, agent1@elajnow.demo, doctor1@elajnow.demo, patient1@elajnow.demo");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
