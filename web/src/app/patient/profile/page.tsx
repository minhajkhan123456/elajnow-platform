"use client";

import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { patientNavItems } from "../nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { apiFetch, ApiError } from "@/lib/api";

interface Profile {
  fullName: string;
  dateOfBirth?: string | null;
  gender?: string | null;
  phone?: string | null;
  city?: string | null;
  country?: string | null;
  bloodGroup?: string | null;
  allergies?: string | null;
  conditions?: string | null;
  medications?: string | null;
  medicalHistory?: string | null;
  emergencyContactName?: string | null;
  emergencyContactPhone?: string | null;
}

export default function PatientProfilePage() {
  const { toast } = useToast();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiFetch<Profile>("/api/patients/profile").then(setProfile).catch(() => undefined);
  }, []);

  function update<K extends keyof Profile>(key: K, value: Profile[K]) {
    setProfile((prev) => (prev ? { ...prev, [key]: value } : prev));
  }

  async function onSave() {
    if (!profile) return;
    setSaving(true);
    try {
      const updated = await apiFetch<Profile>("/api/patients/profile", { method: "PATCH", body: profile });
      setProfile(updated);
      toast("Profile updated", undefined, "success");
    } catch (err) {
      toast("Couldn't save profile", err instanceof ApiError ? err.message : undefined, "error");
    } finally {
      setSaving(false);
    }
  }

  if (!profile) {
    return (
      <DashboardShell role="PATIENT" navItems={patientNavItems}>
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell role="PATIENT" navItems={patientNavItems}>
      <h1 className="mb-6 text-2xl font-bold text-slate-900">My Profile</h1>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Personal Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Field label="Full name" value={profile.fullName} onChange={(v) => update("fullName", v)} />
            <div className="grid grid-cols-2 gap-4">
              <Field
                label="Date of birth"
                type="date"
                value={profile.dateOfBirth?.slice(0, 10) ?? ""}
                onChange={(v) => update("dateOfBirth", v)}
              />
              <Field label="Gender" value={profile.gender ?? ""} onChange={(v) => update("gender", v)} />
            </div>
            <Field label="Phone" value={profile.phone ?? ""} onChange={(v) => update("phone", v)} />
            <div className="grid grid-cols-2 gap-4">
              <Field label="City" value={profile.city ?? ""} onChange={(v) => update("city", v)} />
              <Field label="Country" value={profile.country ?? ""} onChange={(v) => update("country", v)} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Medical Information (optional)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Field label="Blood group" value={profile.bloodGroup ?? ""} onChange={(v) => update("bloodGroup", v)} />
            <div>
              <Label>Allergies</Label>
              <Textarea value={profile.allergies ?? ""} onChange={(e) => update("allergies", e.target.value)} />
            </div>
            <div>
              <Label>Existing conditions</Label>
              <Textarea value={profile.conditions ?? ""} onChange={(e) => update("conditions", e.target.value)} />
            </div>
            <div>
              <Label>Current medications</Label>
              <Textarea value={profile.medications ?? ""} onChange={(e) => update("medications", e.target.value)} />
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Emergency Contact</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Name"
              value={profile.emergencyContactName ?? ""}
              onChange={(v) => update("emergencyContactName", v)}
            />
            <Field
              label="Phone"
              value={profile.emergencyContactPhone ?? ""}
              onChange={(v) => update("emergencyContactPhone", v)}
            />
          </CardContent>
        </Card>
      </div>
      <Button className="mt-6" onClick={onSave} loading={saving}>
        Save Changes
      </Button>
    </DashboardShell>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
}) {
  return (
    <div>
      <Label>{label}</Label>
      <Input type={type} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
