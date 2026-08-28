"use client";

import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { patientNavItems } from "../nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/utils";

interface PrescriptionItem {
  id: string;
  medicineName: string;
  strength?: string | null;
  dosage?: string | null;
  frequency?: string | null;
  duration?: string | null;
}

interface Consultation {
  id: string;
  createdAt: string;
  doctor?: { fullName: string; specialty: string } | null;
  prescription?: {
    id: string;
    diagnosis?: string | null;
    advice?: string | null;
    recommendedTests?: string | null;
    notes?: string | null;
    followUpDate?: string | null;
    createdAt: string;
    items: PrescriptionItem[];
  } | null;
}

export default function PrescriptionsPage() {
  const [consultations, setConsultations] = useState<Consultation[] | null>(null);

  useEffect(() => {
    apiFetch<Consultation[]>("/api/consultations/mine")
      .then(setConsultations)
      .catch(() => setConsultations([]));
  }, []);

  const withPrescriptions = consultations?.filter((c) => c.prescription) ?? [];

  function downloadPrescription(c: Consultation) {
    if (!c.prescription) return;
    const lines = [
      `Elajnow Digital Prescription`,
      `Date: ${formatDate(c.prescription.createdAt)}`,
      `Doctor: ${c.doctor?.fullName ?? ""} (${c.doctor?.specialty ?? ""})`,
      `Diagnosis: ${c.prescription.diagnosis ?? "-"}`,
      "",
      "Medicines:",
      ...c.prescription.items.map(
        (i) => `- ${i.medicineName} ${i.strength ?? ""} | ${i.dosage ?? ""} | ${i.frequency ?? ""} | ${i.duration ?? ""}`
      ),
      "",
      `Advice: ${c.prescription.advice ?? "-"}`,
      `Recommended tests: ${c.prescription.recommendedTests ?? "-"}`,
      `Notes: ${c.prescription.notes ?? "-"}`,
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `prescription-${c.id.slice(0, 8)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <DashboardShell role="PATIENT" navItems={patientNavItems}>
      <h1 className="mb-6 text-2xl font-bold text-slate-900">Prescriptions</h1>
      {!consultations ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : withPrescriptions.length === 0 ? (
        <p className="text-sm text-slate-500">You don&apos;t have any prescriptions yet.</p>
      ) : (
        <div className="space-y-4">
          {withPrescriptions.map((c) => (
            <Card key={c.id}>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>{c.doctor?.fullName ?? "Doctor"}</CardTitle>
                <button
                  onClick={() => downloadPrescription(c)}
                  className="text-sm font-medium text-primary-600 hover:underline"
                >
                  Download
                </button>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-slate-500">{formatDate(c.prescription!.createdAt)}</p>
                {c.prescription!.diagnosis && (
                  <p className="mt-2 text-sm">
                    <span className="font-medium">Diagnosis:</span> {c.prescription!.diagnosis}
                  </p>
                )}
                <ul className="mt-3 space-y-1 text-sm">
                  {c.prescription!.items.map((item) => (
                    <li key={item.id}>
                      • {item.medicineName} {item.strength} — {item.dosage}, {item.frequency}, {item.duration}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
