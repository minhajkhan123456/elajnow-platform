"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, Clock3, HeartPulse, UserRoundCheck, UserRoundX, UsersRound } from "lucide-react";
import { AgentShell } from "@/components/agent/agent-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { ApiError, apiFetch } from "@/lib/api";

interface AgentDashboardData {
  patientsWaiting: number;
  avgWaitingMinutes: number;
  doctorsOnline: number;
  doctorsBusy: number;
  homeopathicRequests: number;
  unassignedRequests: number;
  activeConsultations: number;
}

const statDefinitions = [
  { key: "patientsWaiting", label: "Patients waiting", description: "Consultations ready for assignment", icon: UsersRound },
  { key: "avgWaitingMinutes", label: "Average wait", description: "Minutes since payment", icon: Clock3, suffix: " min" },
  { key: "doctorsOnline", label: "Doctors online", description: "Verified and currently online", icon: UserRoundCheck },
  { key: "doctorsBusy", label: "Doctors busy", description: "Currently handling consultations", icon: UserRoundX },
  { key: "homeopathicRequests", label: "Homeopathic requests", description: "Patients preferring homeopathic care", icon: HeartPulse },
  { key: "activeConsultations", label: "Active consultations", description: "Accepted or in progress", icon: Activity },
];

export default function AgentDashboardPage() {
  const { toast } = useToast();
  const [data, setData] = useState<AgentDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboard = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    else setRefreshing(true);

    try {
      const response = await apiFetch<AgentDashboardData>("/api/agent/dashboard");
      setData(response);
    } catch (error) {
      toast("Unable to load dashboard", error instanceof ApiError ? error.message : "Please try again.", "error");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  return (
    <AgentShell>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">Agent dashboard</h1>
            <p className="mt-1 text-sm text-slate-500">Monitor the waiting queue and doctor availability in real time.</p>
          </div>
          <Button variant="outline" onClick={() => void loadDashboard(false)} loading={refreshing}>
            Refresh
          </Button>
        </div>

        {loading ? (
          <div className="flex min-h-[260px] items-center justify-center rounded-xl border border-slate-200 bg-white">
            <Spinner className="h-8 w-8" />
          </div>
        ) : data ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {statDefinitions.map((item) => {
                const Icon = item.icon;
                const value = data[item.key as keyof AgentDashboardData];
                return (
                  <Card key={item.key}>
                    <CardHeader className="flex flex-row items-start justify-between space-y-0">
                      <div>
                        <CardDescription>{item.label}</CardDescription>
                        <CardTitle className="mt-2 text-3xl">
                          {value}
                          {item.suffix ?? ""}
                        </CardTitle>
                      </div>
                      <div className="rounded-full bg-primary-50 p-3 text-primary-700">
                        <Icon className="h-5 w-5" />
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-slate-500">{item.description}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Queue summary</CardTitle>
                <CardDescription>Unassigned requests currently match waiting patients in the assignment queue.</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-sm text-slate-500">Unassigned requests</p>
                  <p className="mt-2 text-2xl font-semibold text-slate-900">{data.unassignedRequests}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-sm text-slate-500">Available online coverage</p>
                  <p className="mt-2 text-2xl font-semibold text-slate-900">{data.doctorsOnline + data.doctorsBusy}</p>
                </div>
              </CardContent>
            </Card>
          </>
        ) : (
          <Card>
            <CardContent className="flex min-h-[220px] flex-col items-center justify-center gap-4 text-center">
              <p className="text-slate-600">No dashboard data is available right now.</p>
              <Button onClick={() => void loadDashboard()}>Try again</Button>
            </CardContent>
          </Card>
        )}
      </div>
    </AgentShell>
  );
}
