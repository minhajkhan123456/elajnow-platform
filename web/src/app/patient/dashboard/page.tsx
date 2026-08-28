"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { patientNavItems } from "../nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/utils";

interface Consultation {
  id: string;
  status: string;
  healthConcern: string | null;
  createdAt: string;
  doctor?: { fullName: string } | null;
  prescription?: { id: string } | null;
}

const statusTone: Record<string, "default" | "success" | "warning" | "danger" | "info"> = {
  DRAFT: "default",
  AWAITING_PAYMENT: "warning",
  PAID: "info",
  WAITING_FOR_ASSIGNMENT: "warning",
  DOCTOR_ASSIGNED: "info",
  AWAITING_DOCTOR_ACCEPTANCE: "info",
  ACCEPTED: "info",
  IN_PROGRESS: "info",
  COMPLETED: "success",
  CANCELLED: "danger",
};

export default function PatientDashboardPage() {
  const [consultations, setConsultations] = useState<Consultation[] | null>(null);

  useEffect(() => {
    apiFetch<Consultation[]>("/api/consultations/mine")
      .then(setConsultations)
      .catch(() => setConsultations([]));
  }, []);

  const current = consultations?.find((c) => !["COMPLETED", "CANCELLED", "DRAFT"].includes(c.status));
  const latestWithPrescription = consultations?.find((c) => c.prescription);
  const recent = consultations?.slice(0, 5) ?? [];

  return (
    <DashboardShell role="PATIENT" navItems={patientNavItems}>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Welcome back</h1>
          <p className="text-sm text-slate-500">Here&apos;s what&apos;s happening with your care.</p>
        </div>
        <Link href="/patient/consult">
          <Button size="lg">Consult a Doctor</Button>
        </Link>
      </div>

      {!consultations ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Current Consultation</CardTitle>
            </CardHeader>
            <CardContent>
              {current ? (
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-slate-900">{current.healthConcern || "Consultation"}</p>
                    <p className="text-sm text-slate-500">{current.doctor?.fullName ?? "Awaiting assignment"}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge tone={statusTone[current.status] ?? "default"}>{current.status.replaceAll("_", " ")}</Badge>
                    <Link href={`/patient/consultations/${current.id}`}>
                      <Button size="sm" variant="outline">
                        View
                      </Button>
                    </Link>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-slate-500">
                  You have no active consultation right now.{" "}
                  <Link href="/patient/consult" className="font-medium text-primary-600 hover:underline">
                    Start one now
                  </Link>
                  .
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Latest Prescription</CardTitle>
            </CardHeader>
            <CardContent>
              {latestWithPrescription ? (
                <Link
                  href={`/patient/prescriptions`}
                  className="text-sm font-medium text-primary-600 hover:underline"
                >
                  View your latest prescription
                </Link>
              ) : (
                <p className="text-sm text-slate-500">No prescriptions yet.</p>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-3">
            <CardHeader>
              <CardTitle>Recent Consultations</CardTitle>
            </CardHeader>
            <CardContent>
              {recent.length === 0 ? (
                <p className="text-sm text-slate-500">No consultations yet.</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {recent.map((c) => (
                    <li key={c.id} className="flex items-center justify-between py-3">
                      <div>
                        <p className="font-medium text-slate-900">{c.healthConcern || "Untitled consultation"}</p>
                        <p className="text-xs text-slate-500">{formatDate(c.createdAt)}</p>
                      </div>
                      <Badge tone={statusTone[c.status] ?? "default"}>{c.status.replaceAll("_", " ")}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </DashboardShell>
  );
}
