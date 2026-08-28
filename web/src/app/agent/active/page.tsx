"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AgentShell } from "@/components/agent/agent-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { ApiError, apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/utils";

interface StoredAssignment {
  consultationId: string;
  patientName: string;
  doctorName: string;
  method: string;
  preferredLanguage: string;
  assignedAt: string;
}

interface ConsultationMonitorItem {
  id: string;
  status: string;
  healthConcern: string | null;
  preferredLanguage: string | null;
  method: "CHAT" | "AUDIO" | "VIDEO" | null;
  patient: { fullName: string };
  doctor: { fullName: string } | null;
  assignedAt: string | null;
  acceptedAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
}

function toneForStatus(status: string) {
  if (["COMPLETED"].includes(status)) return "success" as const;
  if (["WAITING_FOR_ASSIGNMENT", "CANCELLED"].includes(status)) return "danger" as const;
  if (["AWAITING_DOCTOR_ACCEPTANCE"].includes(status)) return "warning" as const;
  return "info" as const;
}

export default function AgentActiveConsultationsPage() {
  const { toast } = useToast();
  const [storedAssignments, setStoredAssignments] = useState<StoredAssignment[]>([]);
  const [items, setItems] = useState<ConsultationMonitorItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadAssignments = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    else setRefreshing(true);

    const raw = window.sessionStorage.getItem("agentAssignedConsultations");
    const saved = raw ? (JSON.parse(raw) as StoredAssignment[]) : [];
    setStoredAssignments(saved);

    if (saved.length === 0) {
      setItems([]);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      const results = await Promise.all(
        saved.map((assignment) => apiFetch<ConsultationMonitorItem>(`/api/consultations/${assignment.consultationId}`))
      );
      setItems(results);
    } catch (error) {
      toast("Unable to refresh active consultations", error instanceof ApiError ? error.message : "Please try again.", "error");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadAssignments();
  }, [loadAssignments]);

  return (
    <AgentShell>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">Active consultations monitor</h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-500">
              There is no agent-wide API for every live consultation, so this monitor tracks consultations you assigned from this browser session and refreshes each one from the real consultation API.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/agent/queue">
              <Button variant="outline">Open queue</Button>
            </Link>
            <Button variant="outline" onClick={() => void loadAssignments(false)} loading={refreshing}>
              Refresh monitor
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-[240px] items-center justify-center rounded-xl border border-slate-200 bg-white">
            <Spinner className="h-8 w-8" />
          </div>
        ) : items.length === 0 ? (
          <Card>
            <CardContent className="flex min-h-[240px] flex-col items-center justify-center gap-3 text-center">
              <p className="text-lg font-semibold text-slate-900">No tracked assignments yet.</p>
              <p className="max-w-xl text-sm text-slate-500">Assign a doctor from the waiting queue to start monitoring that consultation here.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
            {storedAssignments.map((assignment) => {
              const item = items.find((entry) => entry.id === assignment.consultationId);
              if (!item) return null;

              return (
                <Card key={assignment.consultationId}>
                  <CardHeader>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <CardTitle className="text-base">{item.patient.fullName}</CardTitle>
                        <CardDescription>Consultation #{item.id.slice(0, 8)}</CardDescription>
                      </div>
                      <Badge tone={toneForStatus(item.status)}>{item.status.replaceAll("_", " ")}</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Assigned doctor</p>
                        <p className="mt-1 text-sm text-slate-900">{item.doctor?.fullName || assignment.doctorName}</p>
                      </div>
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Method</p>
                        <p className="mt-1 text-sm text-slate-900">{assignment.method}</p>
                      </div>
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Preferred language</p>
                        <p className="mt-1 text-sm text-slate-900">{item.preferredLanguage || assignment.preferredLanguage}</p>
                      </div>
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Tracked since</p>
                        <p className="mt-1 text-sm text-slate-900">{formatDate(assignment.assignedAt)}</p>
                      </div>
                    </div>
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Health concern</p>
                      <p className="mt-1 text-sm text-slate-700">{item.healthConcern || "No concern recorded."}</p>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Assigned</p>
                        <p className="mt-1 text-sm text-slate-900">{item.assignedAt ? formatDate(item.assignedAt) : "Not available"}</p>
                      </div>
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Accepted</p>
                        <p className="mt-1 text-sm text-slate-900">{item.acceptedAt ? formatDate(item.acceptedAt) : "Pending"}</p>
                      </div>
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Started</p>
                        <p className="mt-1 text-sm text-slate-900">{item.startedAt ? formatDate(item.startedAt) : item.completedAt ? formatDate(item.completedAt) : "Pending"}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AgentShell>
  );
}
