"use client";

import { useCallback, useEffect, useState } from "react";
import { FileText, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import { DoctorPageHeader, EmptyState, LoadingBlock } from "../../doctor-shared";
import type { Consultation } from "../../types";
import { formatMethod, formatPatientMeta, formatStatusLabel, getConsultationStatusTone, getErrorMessage } from "../../utils";

export default function DoctorRequestsPage() {
  const { toast } = useToast();
  const [requests, setRequests] = useState<Consultation[]>([]);
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState<string | null>(null);

  const loadRequests = useCallback(async (showErrorToast = true) => {
    try {
      const response = await apiFetch<Consultation[]>("/api/consultations/requests");
      setRequests(response);
    } catch (error) {
      if (showErrorToast) toast("Unable to load requests", getErrorMessage(error), "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadRequests(false);
  }, [loadRequests]);

  async function handleAction(id: string, action: "accept" | "decline") {
    setActingId(id);
    try {
      await apiFetch(`/api/consultations/${id}/${action}`, { method: "POST" });
      toast(
        action === "accept" ? "Consultation accepted" : "Consultation declined",
        action === "accept" ? "The patient has moved into your active queue." : "The consultation was returned for reassignment.",
        "success"
      );
      await loadRequests(false);
    } catch (error) {
      toast(`Unable to ${action} request`, getErrorMessage(error), "error");
    } finally {
      setActingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <DoctorPageHeader
        title="Consultation requests"
        description="Review new patient assignments and decide whether to accept them into your active workload."
        actions={
          <Button type="button" variant="outline" onClick={() => void loadRequests()}>
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        }
      />

      {loading ? <LoadingBlock label="Loading consultation requests..." /> : null}
      {!loading && requests.length === 0 ? (
        <EmptyState
          title="No consultation requests right now"
          description="When the care team assigns new consultations to you, they will appear here for review."
        />
      ) : null}

      {!loading ? (
        <div className="grid gap-4">
          {requests.map((consultation) => {
            const patientMeta = formatPatientMeta(consultation.patient?.dateOfBirth, consultation.patient?.gender);
            const isActing = actingId === consultation.id;
            return (
              <Card key={consultation.id}>
                <CardHeader>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <CardTitle>{consultation.patient?.fullName ?? "Patient"}</CardTitle>
                      <CardDescription className="mt-1">
                        {patientMeta ?? "Patient profile details are limited."} • Assigned {formatDate(consultation.assignedAt ?? consultation.createdAt)}
                      </CardDescription>
                    </div>
                    <Badge tone={getConsultationStatusTone(consultation.status)}>{formatStatusLabel(consultation.status)}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Detail label="Health concern" value={consultation.healthConcern || "Not provided"} />
                    <Detail label="Consultation method" value={formatMethod(consultation.method)} />
                    <Detail label="Symptoms" value={consultation.symptoms || "Not provided"} />
                    <Detail label="Severity / duration" value={[consultation.symptomSeverity, consultation.symptomDuration].filter(Boolean).join(" • ") || "Not specified"} />
                  </div>

                  <div>
                    <p className="text-sm font-medium text-slate-700">Documents</p>
                    {consultation.files?.length ? (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {consultation.files.map((file) => (
                          <a
                            key={file.id}
                            href={file.fileUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 hover:border-primary-300 hover:text-primary-700"
                          >
                            <FileText className="h-4 w-4" />
                            {file.fileName}
                          </a>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-2 text-sm text-slate-500">No documents uploaded for this request.</p>
                    )}
                  </div>

                  <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                    <Button type="button" variant="outline" loading={isActing} onClick={() => void handleAction(consultation.id, "decline")}>
                      Decline
                    </Button>
                    <Button type="button" loading={isActing} onClick={() => void handleAction(consultation.id, "accept")}>
                      Accept consultation
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-slate-50 p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-sm text-slate-800">{value}</p>
    </div>
  );
}
