import type { ConsultationMethod, DoctorAvailabilitySlot, DoctorAvailabilityStatus } from "./types";

export function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

export function parseLanguagesInput(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function formatMethod(method?: ConsultationMethod | null) {
  if (!method) return "Not specified";
  return method.charAt(0) + method.slice(1).toLowerCase();
}

export function getAvailabilityMeta(status: DoctorAvailabilityStatus) {
  if (status === "ONLINE") return { label: "Online", tone: "success" as const };
  if (status === "BUSY") return { label: "Busy", tone: "warning" as const };
  return { label: "Offline", tone: "default" as const };
}

export function getDoctorStatusTone(status?: string | null) {
  if (!status) return "default" as const;
  if (status === "VERIFIED" || status === "ACTIVE") return "success" as const;
  if (status === "PENDING" || status === "UNDER_REVIEW") return "warning" as const;
  if (status === "REJECTED" || status === "SUSPENDED") return "danger" as const;
  return "default" as const;
}

export function getConsultationStatusTone(status: string) {
  if (["IN_PROGRESS", "ACCEPTED", "COMPLETED"].includes(status)) return "success" as const;
  if (["AWAITING_DOCTOR_ACCEPTANCE", "WAITING_FOR_ASSIGNMENT"].includes(status)) return "warning" as const;
  if (["CANCELLED"].includes(status)) return "danger" as const;
  return "info" as const;
}

export function formatStatusLabel(status: string) {
  return status
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function getPatientAge(dateOfBirth?: string | null) {
  if (!dateOfBirth) return null;
  const birth = new Date(dateOfBirth);
  if (Number.isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  const dayDiff = today.getDate() - birth.getDate();
  if (monthDiff < 0 || (monthDiff === 0 && dayDiff < 0)) age -= 1;
  return age >= 0 ? age : null;
}

export function formatPatientMeta(dateOfBirth?: string | null, gender?: string | null) {
  const age = getPatientAge(dateOfBirth);
  const parts = [age !== null ? `${age} yrs` : null, gender || null].filter(Boolean);
  return parts.length ? parts.join(" • ") : null;
}

export function formatElapsedTime(startAt?: string | null, now = Date.now()) {
  if (!startAt) return "00:00:00";
  const start = new Date(startAt).getTime();
  if (Number.isNaN(start)) return "00:00:00";
  const diffSeconds = Math.max(0, Math.floor((now - start) / 1000));
  const hours = Math.floor(diffSeconds / 3600)
    .toString()
    .padStart(2, "0");
  const minutes = Math.floor((diffSeconds % 3600) / 60)
    .toString()
    .padStart(2, "0");
  const seconds = Math.floor(diffSeconds % 60)
    .toString()
    .padStart(2, "0");
  return `${hours}:${minutes}:${seconds}`;
}

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function formatAvailabilitySlot(slot: DoctorAvailabilitySlot) {
  return `${DAYS[slot.dayOfWeek] ?? `Day ${slot.dayOfWeek}`} • ${slot.startTime} - ${slot.endTime}`;
}
