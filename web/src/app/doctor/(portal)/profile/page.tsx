"use client";

import { FormEvent, useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import { DoctorPageHeader, EmptyState, LoadingBlock } from "../../doctor-shared";
import type { DoctorProfile } from "../../types";
import { formatAvailabilitySlot, getDoctorStatusTone, getErrorMessage, parseLanguagesInput } from "../../utils";

interface ProfileFormState {
  fullName: string;
  specialty: string;
  subSpecialty: string;
  qualification: string;
  experienceYears: string;
  languages: string;
  hospitalAffiliation: string;
  bio: string;
}

export default function DoctorProfilePage() {
  const { toast } = useToast();
  const [profile, setProfile] = useState<DoctorProfile | null>(null);
  const [form, setForm] = useState<ProfileFormState | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function loadProfile() {
      try {
        const response = await apiFetch<DoctorProfile>("/api/doctors/profile");
        setProfile(response);
        setForm({
          fullName: response.fullName,
          specialty: response.specialty,
          subSpecialty: response.subSpecialty ?? "",
          qualification: response.qualification ?? "",
          experienceYears: String(response.experienceYears ?? 0),
          languages: response.languages.join(", "),
          hospitalAffiliation: response.hospitalAffiliation ?? "",
          bio: response.bio ?? "",
        });
      } catch (error) {
        toast("Unable to load profile", getErrorMessage(error), "error");
      } finally {
        setLoading(false);
      }
    }

    void loadProfile();
  }, [toast]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form) return;
    setSaving(true);
    try {
      const updated = await apiFetch<DoctorProfile>("/api/doctors/profile", {
        method: "PATCH",
        body: {
          fullName: form.fullName,
          specialty: form.specialty,
          subSpecialty: form.subSpecialty || undefined,
          qualification: form.qualification || undefined,
          experienceYears: Number(form.experienceYears || 0),
          languages: parseLanguagesInput(form.languages),
          hospitalAffiliation: form.hospitalAffiliation || undefined,
          bio: form.bio || undefined,
        },
      });
      setProfile((prev) => ({ ...prev, ...updated, documents: prev?.documents ?? [], availabilitySlots: prev?.availabilitySlots ?? [] } as DoctorProfile));
      toast("Profile updated", "Your professional profile has been saved.", "success");
    } catch (error) {
      toast("Unable to save profile", getErrorMessage(error), "error");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingBlock label="Loading professional profile..." />;
  if (!profile || !form) return <LoadingBlock label="Profile is unavailable." />;

  return (
    <div className="space-y-6">
      <DoctorPageHeader
        title="Professional profile"
        description="Keep your credentials, specialties, and biography current so patients and staff can work with accurate information."
      />

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <Card>
          <CardHeader>
            <CardTitle>Edit profile details</CardTitle>
            <CardDescription>Changes here update your doctor profile used throughout the platform.</CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={handleSubmit}>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name" id="fullName">
                  <Input id="fullName" value={form.fullName} onChange={(event) => setForm((prev) => (prev ? { ...prev, fullName: event.target.value } : prev))} required />
                </Field>
                <Field label="Specialty" id="specialty">
                  <Input id="specialty" value={form.specialty} onChange={(event) => setForm((prev) => (prev ? { ...prev, specialty: event.target.value } : prev))} required />
                </Field>
                <Field label="Sub-specialty" id="subSpecialty">
                  <Input id="subSpecialty" value={form.subSpecialty} onChange={(event) => setForm((prev) => (prev ? { ...prev, subSpecialty: event.target.value } : prev))} />
                </Field>
                <Field label="Qualification" id="qualification">
                  <Input id="qualification" value={form.qualification} onChange={(event) => setForm((prev) => (prev ? { ...prev, qualification: event.target.value } : prev))} />
                </Field>
                <Field label="Experience years" id="experienceYears">
                  <Input id="experienceYears" type="number" min={0} value={form.experienceYears} onChange={(event) => setForm((prev) => (prev ? { ...prev, experienceYears: event.target.value } : prev))} />
                </Field>
                <Field label="Hospital affiliation" id="hospitalAffiliation">
                  <Input id="hospitalAffiliation" value={form.hospitalAffiliation} onChange={(event) => setForm((prev) => (prev ? { ...prev, hospitalAffiliation: event.target.value } : prev))} />
                </Field>
                <Field label="Languages" id="languages" className="sm:col-span-2">
                  <Input id="languages" value={form.languages} onChange={(event) => setForm((prev) => (prev ? { ...prev, languages: event.target.value } : prev))} placeholder="English, Arabic, French" />
                </Field>
                <Field label="Professional bio" id="bio" className="sm:col-span-2">
                  <Textarea id="bio" rows={5} value={form.bio} onChange={(event) => setForm((prev) => (prev ? { ...prev, bio: event.target.value } : prev))} />
                </Field>
              </div>
              <Button type="submit" loading={saving}>Save profile</Button>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Verification details</CardTitle>
              <CardDescription>Read-only account details from the current backend profile.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-slate-600">
              <div className="flex items-center justify-between gap-3">
                <span>Status</span>
                <Badge tone={getDoctorStatusTone(profile.status)}>{profile.status}</Badge>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span>License number</span>
                <span className="font-medium text-slate-900">{profile.licenseNumber || "Not provided"}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span>Homeopathic qualified</span>
                <span className="font-medium text-slate-900">{profile.homeopathicQualified ? "Yes" : "No"}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Submitted documents</CardTitle>
              <CardDescription>Documents currently stored against your doctor profile.</CardDescription>
            </CardHeader>
            <CardContent>
              {profile.documents?.length ? (
                <div className="space-y-3">
                  {profile.documents.map((document) => (
                    <a
                      key={document.id}
                      href={document.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="block rounded-lg border border-slate-200 p-3 hover:border-primary-300"
                    >
                      <p className="font-medium text-slate-900">{document.type}</p>
                      <p className="mt-1 text-sm text-slate-500">Uploaded {formatDate(document.uploadedAt)}</p>
                    </a>
                  ))}
                </div>
              ) : (
                <EmptyState title="No documents on file" description="Uploaded verification documents will appear here once available." />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Availability slots</CardTitle>
              <CardDescription>Current read-only weekly schedule from your profile.</CardDescription>
            </CardHeader>
            <CardContent>
              {profile.availabilitySlots?.length ? (
                <ul className="space-y-2 text-sm text-slate-700">
                  {profile.availabilitySlots.map((slot) => (
                    <li key={slot.id} className="rounded-lg bg-slate-50 px-3 py-2">
                      {formatAvailabilitySlot(slot)}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-500">No working-hour slots have been configured yet.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Field({
  id,
  label,
  className,
  children,
}: {
  id: string;
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}
