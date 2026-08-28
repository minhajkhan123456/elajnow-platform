"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowRight, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { apiFetch } from "@/lib/api";
import { formatCents } from "@/lib/utils";
import { AvailabilityBadge, AvailabilityToggle, DoctorPageHeader, LoadingBlock, QuickLinkCard } from "../../doctor-shared";
import type { DashboardSummary, DoctorAvailabilityStatus } from "../../types";
import { getErrorMessage } from "../../utils";

export default function DoctorDashboardPage() {
  const { toast } = useToast();
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingAvailability, setUpdatingAvailability] = useState(false);

  const loadDashboard = useCallback(async (showErrorToast = true) => {
    try {
      const response = await apiFetch<DashboardSummary>("/api/doctors/dashboard");
      setData(response);
    } catch (error) {
      if (showErrorToast) toast("Unable to load dashboard", getErrorMessage(error), "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadDashboard(false);
  }, [loadDashboard]);

  async function handleAvailabilityChange(next: DoctorAvailabilityStatus) {
    if (!data || next === data.availability) return;
    const previous = data.availability;
    setData({ ...data, availability: next });
    setUpdatingAvailability(true);
    try {
      await apiFetch("/api/doctors/availability", { method: "PATCH", body: { availability: next } });
      toast("Availability updated", `You are now marked as ${next.toLowerCase()}.`, "success");
    } catch (error) {
      setData({ ...data, availability: previous });
      toast("Unable to update availability", getErrorMessage(error), "error");
    } finally {
      setUpdatingAvailability(false);
    }
  }

  if (loading && !data) return <LoadingBlock label="Loading your doctor dashboard..." />;
  if (!data) return <LoadingBlock label="Dashboard unavailable right now." />;

  const statCards = [
    {
      label: "Today's consultations",
      value: data.patientsWaiting + data.completedToday,
      helper: "Active plus completed consultations tracked for today.",
    },
    { label: "Patients waiting", value: data.patientsWaiting, helper: "Accepted or in-progress consultations" },
    { label: "New assignments", value: data.newAssignments, helper: "Awaiting your acceptance" },
    { label: "Completed today", value: data.completedToday, helper: "Consultations completed since midnight" },
  ];

  return (
    <div className="space-y-6">
      <DoctorPageHeader
        title="Doctor dashboard"
        description="Stay on top of your consultation queue, availability, and earnings for the day."
        actions={
          <Button type="button" variant="outline" onClick={() => void loadDashboard()}>
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Availability status</CardTitle>
          <CardDescription>Patients and agents can only assign you when your status accurately reflects your capacity.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <AvailabilityBadge status={data.availability} />
            <p className="text-sm text-slate-500">Current status: {data.availability.toLowerCase()}</p>
          </div>
          <AvailabilityToggle value={data.availability} loading={updatingAvailability} onChange={handleAvailabilityChange} />
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => (
          <Card key={card.label}>
            <CardHeader>
              <CardDescription>{card.label}</CardDescription>
              <CardTitle className="text-3xl">{card.value}</CardTitle>
            </CardHeader>
            <CardContent className="pt-0 text-sm text-slate-500">{card.helper}</CardContent>
          </Card>
        ))}
        <Card>
          <CardHeader>
            <CardDescription>Earnings today</CardDescription>
            <CardTitle className="text-3xl">{formatCents(data.earningsTodayCents)}</CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-sm text-slate-500">Net earnings created from today&apos;s completed consultations.</CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <QuickLinkCard href="/doctor/requests" title="Review consultation requests" description="Respond quickly to newly assigned patient consultations waiting for your acceptance." />
        <QuickLinkCard href="/doctor/active" title="Open active consultation rooms" description="Continue accepted or in-progress sessions and chat with your current patients." />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Today&apos;s focus</CardTitle>
          <CardDescription>Use the main workflow links below to keep consultations moving.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["/doctor/requests", "New requests"],
            ["/doctor/active", "Active consultations"],
            ["/doctor/earnings", "Earnings summary"],
            ["/doctor/notifications", "Notifications"],
          ].map(([href, label]) => (
            <Link
              key={href}
              href={href}
              className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700 hover:border-primary-300 hover:text-primary-700"
            >
              {label}
              <ArrowRight className="h-4 w-4" />
            </Link>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
