"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import { DoctorPageHeader, EmptyState, LoadingBlock } from "../../doctor-shared";
import type { Consultation } from "../../types";
import { formatStatusLabel, getConsultationStatusTone, getErrorMessage } from "../../utils";

export default function DoctorHistoryPage() {
  const { toast } = useToast();
  const [requests, setRequests] = useState<Consultation[]>([]);
  const [active, setActive] = useState<Consultation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [requestData, activeData] = await Promise.all([
          apiFetch<Consultation[]>("/api/consultations/requests"),
          apiFetch<Consultation[]>("/api/consultations/active"),
        ]);
        setRequests(requestData);
        setActive(activeData);
      } catch (error) {
        toast("Unable to load available consultation records", getErrorMessage(error), "error");
      } finally {
        setLoading(false);
      }
    }

    void load();
  }, [toast]);

  if (loading) return <LoadingBlock label="Loading available consultation data..." />;

  return (
    <div className="space-y-6">
      <DoctorPageHeader
        title="Consultation history"
        description="A dedicated completed-history endpoint is not currently available for doctors, so this page shows the consultation records currently exposed to your portal."
      />

      <Card>
        <CardHeader>
          <CardTitle>What&apos;s available today</CardTitle>
          <CardDescription>
            You can review pending assignments and active consultations here. Completed consultations are not exposed by a dedicated doctor-history endpoint yet.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <SummaryCard title="Pending requests" value={requests.length} description="Assignments waiting for your response." />
          <SummaryCard title="Active consultations" value={active.length} description="Accepted or in-progress consultations still in your queue." />
        </CardContent>
      </Card>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">Currently available consultation records</h2>
        {requests.length + active.length === 0 ? (
          <EmptyState title="No consultation records available" description="Once you receive assignments or accept a consultation, those records will appear here." />
        ) : (
          <div className="grid gap-4">
            {[...requests, ...active].map((consultation) => (
              <Card key={consultation.id}>
                <CardContent className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-semibold text-slate-900">{consultation.patient?.fullName ?? "Patient"}</p>
                    <p className="mt-1 text-sm text-slate-500">
                      {consultation.healthConcern || "General consultation"} • Created {formatDate(consultation.createdAt)}
                    </p>
                  </div>
                  <Badge tone={getConsultationStatusTone(consultation.status)}>{formatStatusLabel(consultation.status)}</Badge>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function SummaryCard({ title, value, description }: { title: string; value: number; description: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
      <p className="text-sm text-slate-500">{title}</p>
      <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
      <p className="mt-2 text-sm text-slate-500">{description}</p>
    </div>
  );
}
