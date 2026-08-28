"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { ApiError, apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/utils";

interface ConsultationItem {
  id: string;
  status: string;
  method: string | null;
  createdAt: string;
  paidAt: string | null;
  patient: { fullName: string };
  doctor: { fullName: string; specialty: string } | null;
  payment: { status: string } | null;
}

export default function AdminConsultationsPage() {
  const { toast } = useToast();
  const [consultations, setConsultations] = useState<ConsultationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [methodFilter, setMethodFilter] = useState("ALL");

  const loadConsultations = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (methodFilter !== "ALL") params.set("method", methodFilter);
      const response = await apiFetch<ConsultationItem[]>(`/api/admin/consultations${params.toString() ? `?${params.toString()}` : ""}`);
      setConsultations(response);
    } catch (error) {
      toast("Unable to load consultations", error instanceof ApiError ? error.message : "Please try again.", "error");
    } finally {
      setLoading(false);
    }
  }, [methodFilter, statusFilter, toast]);

  useEffect(() => {
    void loadConsultations();
  }, [loadConsultations]);

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Consultations</h1>
          <p className="mt-1 text-sm text-slate-500">Track consultation lifecycle, assignment status, and payment state.</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Filters</CardTitle>
            <CardDescription>Refetch consultation records by status and consult method.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div>
              <Label>Status</Label>
              <select className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                <option value="ALL">All statuses</option>
                <option value="WAITING_FOR_ASSIGNMENT">Waiting for assignment</option>
                <option value="AWAITING_DOCTOR_ACCEPTANCE">Awaiting doctor acceptance</option>
                <option value="ACCEPTED">Accepted</option>
                <option value="IN_PROGRESS">In progress</option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>
            <div>
              <Label>Method</Label>
              <select className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm" value={methodFilter} onChange={(event) => setMethodFilter(event.target.value)}>
                <option value="ALL">All methods</option>
                <option value="CHAT">Chat</option>
                <option value="AUDIO">Audio</option>
                <option value="VIDEO">Video</option>
              </select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Consultation records</CardTitle>
            <CardDescription>{consultations.length} consultation(s) returned.</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex min-h-[240px] items-center justify-center">
                <Spinner className="h-8 w-8" />
              </div>
            ) : consultations.length === 0 ? (
              <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 text-center">
                <p className="text-lg font-semibold text-slate-900">No consultations found.</p>
                <p className="text-sm text-slate-500">Adjust the filters to broaden the search.</p>
              </div>
            ) : (
              <div className="grid gap-4">
                {consultations.map((consultation) => (
                  <div key={consultation.id} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-mono text-sm text-slate-900">#{consultation.id.slice(0, 8)}</h2>
                          <Badge tone="info">{consultation.status.replaceAll("_", " ")}</Badge>
                          {consultation.payment && <Badge tone={consultation.payment.status === "PAID" ? "success" : "warning"}>{consultation.payment.status.replaceAll("_", " ")}</Badge>}
                        </div>
                        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                          <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Patient</p>
                            <p className="mt-1 text-sm text-slate-900">{consultation.patient.fullName}</p>
                          </div>
                          <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Doctor</p>
                            <p className="mt-1 text-sm text-slate-900">{consultation.doctor?.fullName || "Unassigned"}</p>
                          </div>
                          <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Specialty</p>
                            <p className="mt-1 text-sm text-slate-900">{consultation.doctor?.specialty || "—"}</p>
                          </div>
                          <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Method</p>
                            <p className="mt-1 text-sm text-slate-900">{consultation.method || "Not set"}</p>
                          </div>
                        </div>
                        <p className="text-xs text-slate-500">Created {formatDate(consultation.createdAt)}{consultation.paidAt ? ` • Paid ${formatDate(consultation.paidAt)}` : ""}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminShell>
  );
}
