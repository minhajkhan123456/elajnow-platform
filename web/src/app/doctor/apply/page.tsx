"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { PublicHeader } from "@/components/layout/public-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { apiFetch } from "@/lib/api";
import { getErrorMessage, parseLanguagesInput } from "../utils";

interface ApplyFormState {
  fullName: string;
  email: string;
  password: string;
  specialty: string;
  qualification: string;
  experienceYears: string;
  languages: string;
  hospitalAffiliation: string;
  licenseNumber: string;
  homeopathicQualified: boolean;
}

const initialState: ApplyFormState = {
  fullName: "",
  email: "",
  password: "",
  specialty: "",
  qualification: "",
  experienceYears: "",
  languages: "",
  hospitalAffiliation: "",
  licenseNumber: "",
  homeopathicQualified: false,
};

export default function DoctorApplyPage() {
  const { toast } = useToast();
  const [form, setForm] = useState<ApplyFormState>(initialState);
  const [submitting, setSubmitting] = useState(false);
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);

    try {
      const response = await apiFetch<{ message: string }>("/api/auth/doctor/apply", {
        method: "POST",
        auth: false,
        body: {
          fullName: form.fullName,
          email: form.email,
          password: form.password,
          specialty: form.specialty,
          qualification: form.qualification || undefined,
          experienceYears: form.experienceYears ? Number(form.experienceYears) : undefined,
          languages: form.languages ? parseLanguagesInput(form.languages) : undefined,
          hospitalAffiliation: form.hospitalAffiliation || undefined,
          licenseNumber: form.licenseNumber || undefined,
          homeopathicQualified: form.homeopathicQualified,
        },
      });
      setSubmittedMessage(response.message);
      toast("Application submitted", "Your credentials are now pending review.", "success");
    } catch (error) {
      toast("Unable to submit application", getErrorMessage(error), "error");
    } finally {
      setSubmitting(false);
    }
  }

  if (submittedMessage) {
    return (
      <div className="min-h-screen bg-slate-50">
        <PublicHeader />
        <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-3xl items-center px-4 py-10 sm:px-6 lg:px-8">
          <Card className="w-full">
            <CardContent className="py-12 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-secondary-100 text-secondary-700">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h1 className="mt-6 text-3xl font-bold text-slate-900">Application submitted, pending review</h1>
              <p className="mx-auto mt-3 max-w-xl text-sm text-slate-600 sm:text-base">
                {submittedMessage} You can sign in after your doctor account has been reviewed and verified by the Elajnow team.
              </p>
              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                <Link href="/doctor/login">
                  <Button>Go to doctor login</Button>
                </Link>
                <Link href="/">
                  <Button variant="outline">Back to home</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <PublicHeader />
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <Card>
          <CardHeader>
            <CardTitle>Apply to join the Elajnow doctor network</CardTitle>
            <CardDescription>
              Share your professional information so our team can review and verify your profile.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-6" onSubmit={handleSubmit}>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Label htmlFor="fullName">Full name</Label>
                  <Input id="fullName" value={form.fullName} onChange={(event) => setForm((prev) => ({ ...prev, fullName: event.target.value }))} required />
                </div>
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" value={form.email} onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))} required />
                </div>
                <div>
                  <Label htmlFor="password">Password</Label>
                  <Input id="password" type="password" minLength={8} value={form.password} onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))} required />
                </div>
                <div>
                  <Label htmlFor="specialty">Specialty</Label>
                  <Input id="specialty" value={form.specialty} onChange={(event) => setForm((prev) => ({ ...prev, specialty: event.target.value }))} required />
                </div>
                <div>
                  <Label htmlFor="qualification">Qualification</Label>
                  <Input id="qualification" value={form.qualification} onChange={(event) => setForm((prev) => ({ ...prev, qualification: event.target.value }))} />
                </div>
                <div>
                  <Label htmlFor="experienceYears">Years of experience</Label>
                  <Input
                    id="experienceYears"
                    type="number"
                    min={0}
                    value={form.experienceYears}
                    onChange={(event) => setForm((prev) => ({ ...prev, experienceYears: event.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="licenseNumber">License number</Label>
                  <Input id="licenseNumber" value={form.licenseNumber} onChange={(event) => setForm((prev) => ({ ...prev, licenseNumber: event.target.value }))} />
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="languages">Languages spoken</Label>
                  <Input
                    id="languages"
                    value={form.languages}
                    onChange={(event) => setForm((prev) => ({ ...prev, languages: event.target.value }))}
                    placeholder="English, Arabic, French"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="hospitalAffiliation">Hospital affiliation</Label>
                  <Input
                    id="hospitalAffiliation"
                    value={form.hospitalAffiliation}
                    onChange={(event) => setForm((prev) => ({ ...prev, hospitalAffiliation: event.target.value }))}
                  />
                </div>
              </div>
              <label className="flex items-start gap-3 rounded-lg border border-slate-200 p-4 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={form.homeopathicQualified}
                  onChange={(event) => setForm((prev) => ({ ...prev, homeopathicQualified: event.target.checked }))}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                />
                <span>I am qualified to provide homeopathic consultations.</span>
              </label>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-slate-500">Applications are reviewed before doctor accounts can sign in.</p>
                <Button type="submit" loading={submitting}>
                  Submit application
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
