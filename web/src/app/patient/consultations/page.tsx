"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { patientNavItems } from "../nav";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import { apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/utils";

interface Consultation {
  id: string;
  status: string;
  healthConcern: string | null;
  method: string | null;
  createdAt: string;
  doctor?: { fullName: string } | null;
}

const statusTone: Record<string, "default" | "success" | "warning" | "danger" | "info"> = {
  DRAFT: "default",
  WAITING_FOR_ASSIGNMENT: "warning",
  AWAITING_DOCTOR_ACCEPTANCE: "info",
  ACCEPTED: "info",
  IN_PROGRESS: "info",
  COMPLETED: "success",
  CANCELLED: "danger",
};

export default function MyConsultationsPage() {
  const [consultations, setConsultations] = useState<Consultation[] | null>(null);

  useEffect(() => {
    apiFetch<Consultation[]>("/api/consultations/mine")
      .then(setConsultations)
      .catch(() => setConsultations([]));
  }, []);

  return (
    <DashboardShell role="PATIENT" navItems={patientNavItems}>
      <h1 className="mb-6 text-2xl font-bold text-slate-900">My Consultations</h1>
      {!consultations ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : consultations.length === 0 ? (
        <p className="text-sm text-slate-500">You haven&apos;t started any consultations yet.</p>
      ) : (
        <div className="space-y-3">
          {consultations.map((c) => (
            <Link key={c.id} href={`/patient/consultations/${c.id}`}>
              <Card className="transition-shadow hover:shadow-md">
                <CardContent className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-slate-900">{c.healthConcern || "Untitled consultation"}</p>
                    <p className="text-xs text-slate-500">
                      {formatDate(c.createdAt)} {c.doctor ? `· ${c.doctor.fullName}` : ""} {c.method ? `· ${c.method}` : ""}
                    </p>
                  </div>
                  <Badge tone={statusTone[c.status] ?? "default"}>{c.status.replaceAll("_", " ")}</Badge>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
