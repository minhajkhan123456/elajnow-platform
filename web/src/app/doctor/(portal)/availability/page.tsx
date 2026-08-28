"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { apiFetch } from "@/lib/api";
import { AvailabilityBadge, AvailabilityToggle, DoctorPageHeader, LoadingBlock } from "../../doctor-shared";
import type { DoctorAvailabilityStatus, DoctorProfile } from "../../types";
import { formatAvailabilitySlot, getErrorMessage } from "../../utils";

export default function DoctorAvailabilityPage() {
  const { toast } = useToast();
  const [profile, setProfile] = useState<DoctorProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    async function loadProfile() {
      try {
        const response = await apiFetch<DoctorProfile>("/api/doctors/profile");
        setProfile(response);
      } catch (error) {
        toast("Unable to load availability", getErrorMessage(error), "error");
      } finally {
        setLoading(false);
      }
    }

    void loadProfile();
  }, [toast]);

  async function handleAvailabilityChange(next: DoctorAvailabilityStatus) {
    if (!profile || next === profile.availability) return;
    const previous = profile.availability;
    setProfile({ ...profile, availability: next });
    setUpdating(true);
    try {
      const updated = await apiFetch<DoctorProfile>("/api/doctors/availability", { method: "PATCH", body: { availability: next } });
      setProfile((prev) => (prev ? { ...prev, availability: updated.availability } : prev));
      toast("Availability updated", `Your status is now ${next.toLowerCase()}.`, "success");
    } catch (error) {
      setProfile({ ...profile, availability: previous });
      toast("Unable to update availability", getErrorMessage(error), "error");
    } finally {
      setUpdating(false);
    }
  }

  if (loading) return <LoadingBlock label="Loading availability settings..." />;
  if (!profile) return <LoadingBlock label="Availability details are unavailable." />;

  return (
    <div className="space-y-6">
      <DoctorPageHeader
        title="Availability"
        description="Update your live availability so new consultation assignments accurately reflect your workload."
      />

      <Card>
        <CardHeader>
          <CardTitle>Live consultation status</CardTitle>
          <CardDescription>Use these controls whenever you start or finish consultations, take a break, or step away.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-3">
            <AvailabilityBadge status={profile.availability} />
            <p className="text-sm text-slate-500">This status updates the assignment experience across the platform.</p>
          </div>
          <AvailabilityToggle value={profile.availability} loading={updating} onChange={handleAvailabilityChange} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Working hours on file</CardTitle>
          <CardDescription>
            Availability slots are read-only here because the current backend does not expose an update endpoint for scheduling.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {profile.availabilitySlots?.length ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {profile.availabilitySlots.map((slot) => (
                <div key={slot.id} className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                  {formatAvailabilitySlot(slot)}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">No recurring availability slots are currently configured for your profile.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>How to use statuses</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-3">
          {[
            ["Online", "Accepting new assignments immediately."],
            ["Busy", "Temporarily unavailable while wrapping up current work."],
            ["Offline", "Not available for new consultation assignments."],
          ].map(([title, body]) => (
            <div key={title} className="rounded-lg border border-slate-200 p-4">
              <p className="font-semibold text-slate-900">{title}</p>
              <p className="mt-2 text-sm text-slate-500">{body}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
