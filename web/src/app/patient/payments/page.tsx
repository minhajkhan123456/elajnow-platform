"use client";

import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { patientNavItems } from "../nav";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import { apiFetch } from "@/lib/api";
import { formatCents, formatDate } from "@/lib/utils";

interface Payment {
  id: string;
  amount: number;
  status: string;
  method?: string | null;
  reference?: string | null;
  createdAt: string;
  refunds: { amount: number }[];
}

const tone: Record<string, "default" | "success" | "warning" | "danger" | "info"> = {
  PENDING: "warning",
  PAID: "success",
  FAILED: "danger",
  REFUNDED: "info",
  PARTIALLY_REFUNDED: "info",
};

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[] | null>(null);

  useEffect(() => {
    apiFetch<Payment[]>("/api/patients/payments")
      .then(setPayments)
      .catch(() => setPayments([]));
  }, []);

  return (
    <DashboardShell role="PATIENT" navItems={patientNavItems}>
      <h1 className="mb-6 text-2xl font-bold text-slate-900">Payment History</h1>
      {!payments ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : payments.length === 0 ? (
        <p className="text-sm text-slate-500">No payments yet.</p>
      ) : (
        <div className="space-y-3">
          {payments.map((p) => (
            <Card key={p.id}>
              <CardContent className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-slate-900">{formatCents(p.amount)}</p>
                  <p className="text-xs text-slate-500">
                    {p.reference} · {formatDate(p.createdAt)}
                  </p>
                </div>
                <Badge tone={tone[p.status] ?? "default"}>{p.status.replaceAll("_", " ")}</Badge>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
