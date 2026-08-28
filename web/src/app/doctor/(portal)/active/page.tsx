"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowRight, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import { DoctorPageHeader, EmptyState, LoadingBlock } from "../../doctor-shared";
import type { Consultation } from "../../types";
import { formatMethod, formatPatientMeta, formatStatusLabel, getConsultationStatusTone, getErrorMessage } from "../../utils";

export default function DoctorActiveConsultationsPage() {
  const { toast } = useToast();
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [loading, setLoading] = useState(true);

  const loadConsultations = useCallback(async (showErrorToast = true) => {
    try {
      const response = await apiFetch<Consultation[]>("/api/consultations/active");
      setConsultations(response);
    } catch (error) {
      if (showErrorToast) toast("Unable to load active consultations", getErrorMessage(error), "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadConsultations(false);
  }, [loadConsultations]);

  return (
    <div className="space-y-6">
      <DoctorPageHeader
        title="Active consultations"
        description="Open accepted or in-progress consultations and continue the patient conversation in real time."
        actions={
          <Button type="button" variant="outline" onClick={() => void loadConsultations()}>
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        }
      />

      {loading ? <LoadingBlock label="Loading your active consultations..." /> : null}
      {!loading && consultations.length === 0 ? (
        <EmptyState
          title="No active consultations"
          description="Accepted consultations will appear here once you approve a request."
        />
      ) : null}

      {!loading ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {consultations.map((consultation) => (
            <Card key={consultation.id}>
              <CardHeader>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <CardTitle>{consultation.patient?.fullName ?? "Patient"}</CardTitle>
                    <CardDescription className="mt-1">
                      {formatPatientMeta(consultation.patient?.dateOfBirth, consultation.patient?.gender) ?? "Patient details are limited."}
                    </CardDescription>
                  </div>
                  <Badge tone={getConsultationStatusTone(consultation.status)}>{formatStatusLabel(consultation.status)}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Detail label="Health concern" value={consultation.healthConcern || "Not provided"} />
                  <Detail label="Method" value={formatMethod(consultation.method)} />
                  <Detail label="Accepted" value={consultation.acceptedAt ? formatDate(consultation.acceptedAt) : "Awaiting start"} />
                  <Detail label="Started" value={consultation.startedAt ? formatDate(consultation.startedAt) : "Not started"} />
                </div>
                <Link
                  href={`/doctor/active/${consultation.id}`}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-primary-700 hover:text-primary-800"
                >
                  Open consultation room
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </CardContent>
            </Card>
          ))}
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
