"use client";

import { useCallback, useEffect, useState } from "react";
import { AgentShell } from "@/components/agent/agent-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { ApiError, apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/utils";

interface AssistanceRequest {
  id: string;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
  user: {
    email: string;
    patientProfile: {
      fullName: string;
      phone: string | null;
      city: string | null;
    } | null;
  };
}

export default function AgentAssistancePage() {
  const { toast } = useToast();
  const [requests, setRequests] = useState<AssistanceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [resolvingId, setResolvingId] = useState<string | null>(null);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    try {
      const response = await apiFetch<AssistanceRequest[]>("/api/agent/assistance-requests");
      setRequests(response);
    } catch (error) {
      toast("Unable to load assistance requests", error instanceof ApiError ? error.message : "Please try again.", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  async function resolveRequest(id: string) {
    setResolvingId(id);
    try {
      await apiFetch(`/api/agent/assistance-requests/${id}/resolve`, { method: "POST" });
      setRequests((current) => current.filter((request) => request.id !== id));
      toast("Request resolved", "The support request has been marked as resolved.", "success");
    } catch (error) {
      toast("Unable to resolve request", error instanceof ApiError ? error.message : "Please try again.", "error");
    } finally {
      setResolvingId(null);
    }
  }

  return (
    <AgentShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Patient assistance</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">This workspace is for care coordinators to help patients with access, billing, or consultation support requests and close them once handled.</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Open support requests</CardTitle>
            <CardDescription>Respond to the oldest open requests first for faster patient follow-up.</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex min-h-[220px] items-center justify-center">
                <Spinner className="h-8 w-8" />
              </div>
            ) : requests.length === 0 ? (
              <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 text-center">
                <p className="text-lg font-semibold text-slate-900">No open assistance requests.</p>
                <p className="text-sm text-slate-500">New patient support issues will appear here automatically.</p>
              </div>
            ) : (
              <div className="grid gap-4">
                {requests.map((request) => (
                  <div key={request.id} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-base font-semibold text-slate-900">{request.user.patientProfile?.fullName || request.user.email}</h2>
                          <Badge tone="warning">{request.status}</Badge>
                        </div>
                        <p className="mt-1 text-sm text-slate-500">{request.user.email}</p>
                      </div>
                      <Button size="sm" loading={resolvingId === request.id} onClick={() => void resolveRequest(request.id)}>
                        Mark resolved
                      </Button>
                    </div>
                    <div className="mt-4 grid gap-3 md:grid-cols-2">
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Subject</p>
                        <p className="mt-1 text-sm text-slate-900">{request.subject}</p>
                      </div>
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Requested</p>
                        <p className="mt-1 text-sm text-slate-900">{formatDate(request.createdAt)}</p>
                      </div>
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Phone</p>
                        <p className="mt-1 text-sm text-slate-900">{request.user.patientProfile?.phone || "Not provided"}</p>
                      </div>
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Location</p>
                        <p className="mt-1 text-sm text-slate-900">{request.user.patientProfile?.city || "Unknown"}</p>
                      </div>
                    </div>
                    <div className="mt-4">
                      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Message</p>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{request.message}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AgentShell>
  );
}
