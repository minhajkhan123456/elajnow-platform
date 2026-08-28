"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { patientNavItems } from "../nav";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { apiFetch, ApiError } from "@/lib/api";
import { sanitizeFileName } from "@/lib/utils";
import { formatCents } from "@/lib/utils";
import { AlertTriangle } from "lucide-react";

interface Consultation {
  id: string;
  status: string;
  feeAmount: number;
  doctorId?: string | null;
}

const STEPS = [
  "Health Concern",
  "Symptoms",
  "Documents",
  "Preferences",
  "Review",
  "Payment",
  "Waiting Room",
];

export default function ConsultWizardPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [step, setStep] = useState(0);
  const [consultation, setConsultation] = useState<Consultation | null>(null);
  const [saving, setSaving] = useState(false);
  const [waitTime, setWaitTime] = useState(0);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [healthConcern, setHealthConcern] = useState("");
  const [isEmergency, setIsEmergency] = useState(false);
  const [symptoms, setSymptoms] = useState("");
  const [symptomDuration, setSymptomDuration] = useState("");
  const [symptomSeverity, setSymptomSeverity] = useState("Mild");
  const [fileNames, setFileNames] = useState<string[]>([]);
  const [preferredLanguage, setPreferredLanguage] = useState("English");
  const [method, setMethod] = useState<"CHAT" | "AUDIO" | "VIDEO">("CHAT");
  const [homeopathicPreference, setHomeopathicPreference] = useState(false);

  useEffect(() => {
    // Restore an existing draft if the patient previously started (from localStorage) so
    // "save draft" behavior survives navigation/refresh within the same session.
    const draftId = window.localStorage.getItem("elajnow_draft_consultation");
    if (draftId) {
      apiFetch<Consultation>(`/api/consultations/${draftId}`)
        .then((c) => {
          if (c.status === "DRAFT") setConsultation(c);
        })
        .catch(() => undefined);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  async function ensureDraft() {
    if (consultation) return consultation;
    const created = await apiFetch<Consultation>("/api/consultations", { method: "POST" });
    window.localStorage.setItem("elajnow_draft_consultation", created.id);
    setConsultation(created);
    return created;
  }

  async function saveStep(data: Record<string, unknown>) {
    setSaving(true);
    try {
      const draft = await ensureDraft();
      const updated = await apiFetch<Consultation>(`/api/consultations/${draft.id}`, {
        method: "PATCH",
        body: data,
      });
      setConsultation(updated);
      return true;
    } catch (err) {
      toast("Couldn't save", err instanceof ApiError ? err.message : "Please try again.", "error");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handleNext() {
    if (step === 0) {
      if (!healthConcern.trim()) return toast("Please describe your concern", undefined, "error");
      const ok = await saveStep({ healthConcern, isEmergency });
      if (!ok) return;
    } else if (step === 1) {
      const ok = await saveStep({ symptoms, symptomDuration, symptomSeverity });
      if (!ok) return;
    } else if (step === 3) {
      const ok = await saveStep({ preferredLanguage, method, homeopathicPreference });
      if (!ok) return;
    } else if (step === 5) {
      return handlePay();
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const draft = await ensureDraft();
    for (const file of Array.from(files)) {
      // NOTE: real cloud object storage integration (S3/GCS) would generate a signed
      // upload URL here. For this build we record the file name as a placeholder
      // reference so the consultation record accurately reflects what was attached.
      try {
        await apiFetch(`/api/consultations/${draft.id}/files`, {
          method: "POST",
          body: { fileName: file.name, fileUrl: `pending-upload://${sanitizeFileName(file.name)}` },
        });
        setFileNames((prev) => [...prev, file.name]);
      } catch (err) {
        toast("Upload failed", err instanceof ApiError ? err.message : file.name, "error");
      }
    }
  }

  async function handlePay() {
    if (!consultation) return;
    setSaving(true);
    try {
      await apiFetch(`/api/consultations/${consultation.id}/pay`, { method: "POST", body: { method: "card" } });
      window.localStorage.removeItem("elajnow_draft_consultation");
      setStep(6);
      startPolling(consultation.id);
    } catch (err) {
      toast("Payment failed", err instanceof ApiError ? err.message : "Please try again.", "error");
    } finally {
      setSaving(false);
    }
  }

  function startPolling(id: string) {
    const startedAt = Date.now();
    pollRef.current = setInterval(async () => {
      setWaitTime(Math.floor((Date.now() - startedAt) / 1000));
      try {
        const updated = await apiFetch<Consultation>(`/api/consultations/${id}`);
        if (["ACCEPTED", "IN_PROGRESS", "DOCTOR_ASSIGNED", "AWAITING_DOCTOR_ACCEPTANCE"].includes(updated.status)) {
          if (pollRef.current) clearInterval(pollRef.current);
          router.push(`/patient/consultations/${id}`);
        }
      } catch {
        // ignore transient errors while polling
      }
    }, 4000);
  }

  return (
    <DashboardShell role="PATIENT" navItems={patientNavItems}>
      <div className="mx-auto max-w-2xl">
        <h1 className="text-2xl font-bold text-slate-900">Consult a Doctor</h1>
        <div className="mt-4 flex flex-wrap gap-2">
          {STEPS.map((label, i) => (
            <Badge key={label} tone={i === step ? "info" : i < step ? "success" : "default"}>
              {i + 1}. {label}
            </Badge>
          ))}
        </div>

        <Card className="mt-6">
          <CardContent className="space-y-4">
            {step === 0 && (
              <>
                <div className="flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  Elajnow is not for medical emergencies. If this is life-threatening, contact your local emergency
                  services immediately.
                </div>
                <div>
                  <Label htmlFor="concern">What&apos;s your health concern?</Label>
                  <Textarea
                    id="concern"
                    rows={5}
                    value={healthConcern}
                    onChange={(e) => setHealthConcern(e.target.value)}
                    placeholder="Describe what's bothering you..."
                  />
                </div>
                <label className="flex items-center gap-2 text-sm text-slate-600">
                  <input
                    type="checkbox"
                    checked={isEmergency}
                    onChange={(e) => setIsEmergency(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300"
                  />
                  This feels urgent (flag for priority review)
                </label>
              </>
            )}

            {step === 1 && (
              <>
                <div>
                  <Label htmlFor="symptoms">Symptoms</Label>
                  <Textarea id="symptoms" rows={4} value={symptoms} onChange={(e) => setSymptoms(e.target.value)} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="duration">Duration</Label>
                    <Input
                      id="duration"
                      placeholder="e.g. 3 days"
                      value={symptomDuration}
                      onChange={(e) => setSymptomDuration(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="severity">Severity</Label>
                    <select
                      id="severity"
                      value={symptomSeverity}
                      onChange={(e) => setSymptomSeverity(e.target.value)}
                      className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"
                    >
                      <option>Mild</option>
                      <option>Moderate</option>
                      <option>Severe</option>
                    </select>
                  </div>
                </div>
              </>
            )}

            {step === 2 && (
              <div>
                <Label htmlFor="files">Upload documents (optional)</Label>
                <input
                  id="files"
                  type="file"
                  multiple
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleFileSelect}
                  className="block w-full text-sm text-slate-600"
                />
                {fileNames.length > 0 && (
                  <ul className="mt-3 space-y-1 text-sm text-slate-600">
                    {fileNames.map((f) => (
                      <li key={f}>📎 {f}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {step === 3 && (
              <>
                <div>
                  <Label htmlFor="language">Preferred language</Label>
                  <Input
                    id="language"
                    value={preferredLanguage}
                    onChange={(e) => setPreferredLanguage(e.target.value)}
                  />
                </div>
                <div>
                  <Label>Consultation method</Label>
                  <div className="flex gap-2">
                    {(["CHAT", "AUDIO", "VIDEO"] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMethod(m)}
                        className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium ${
                          method === m
                            ? "border-primary-600 bg-primary-50 text-primary-700"
                            : "border-slate-300 text-slate-600"
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
                <label className="flex items-center gap-2 text-sm text-slate-600">
                  <input
                    type="checkbox"
                    checked={homeopathicPreference}
                    onChange={(e) => setHomeopathicPreference(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300"
                  />
                  I prefer a homeopathic doctor
                </label>
              </>
            )}

            {step === 4 && (
              <dl className="space-y-3 text-sm">
                <Row label="Health concern" value={healthConcern} />
                <Row label="Symptoms" value={symptoms} />
                <Row label="Duration / Severity" value={`${symptomDuration || "—"} / ${symptomSeverity}`} />
                <Row label="Documents" value={fileNames.length ? fileNames.join(", ") : "None"} />
                <Row label="Language" value={preferredLanguage} />
                <Row label="Method" value={method} />
                <Row label="Homeopathic preference" value={homeopathicPreference ? "Yes" : "No"} />
              </dl>
            )}

            {step === 5 && consultation && (
              <div className="text-center">
                <p className="text-sm text-slate-500">Consultation fee</p>
                <p className="text-3xl font-bold text-slate-900">{formatCents(consultation.feeAmount)}</p>
                <p className="mt-2 text-xs text-slate-400">
                  Payment is processed via our secure payment provider (demo mode).
                </p>
              </div>
            )}

            {step === 6 && consultation && (
              <div className="py-6 text-center">
                <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-2 border-slate-200 border-t-primary-600" />
                <p className="font-semibold text-slate-900">You&apos;re in the queue</p>
                <p className="mt-1 text-sm text-slate-500">Consultation ID: {consultation.id.slice(0, 8)}</p>
                <p className="mt-1 text-sm text-slate-500">Waiting time: {waitTime}s</p>
                <p className="mt-4 text-xs text-slate-400">
                  We&apos;ll match you with an available doctor shortly. You&apos;ll be redirected automatically.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {step < 6 && (
          <div className="mt-6 flex justify-between">
            <Button variant="outline" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}>
              Back
            </Button>
            <Button onClick={handleNext} loading={saving}>
              {step === 5 ? "Pay & Join Queue" : "Continue"}
            </Button>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between border-b border-slate-100 pb-2">
      <dt className="text-slate-500">{label}</dt>
      <dd className="max-w-[60%] text-right font-medium text-slate-900">{value || "—"}</dd>
    </div>
  );
}
