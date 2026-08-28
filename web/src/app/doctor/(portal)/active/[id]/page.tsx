"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Plus, RefreshCw, Send, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/lib/auth-context";
import { apiFetch } from "@/lib/api";
import { formatCents, formatDate } from "@/lib/utils";
import { DoctorPageHeader, LoadingBlock } from "../../../doctor-shared";
import type { Consultation, ConsultationMessage, PrescriptionItem } from "../../../types";
import {
  formatElapsedTime,
  formatMethod,
  formatPatientMeta,
  formatStatusLabel,
  getConsultationStatusTone,
  getErrorMessage,
} from "../../../utils";

interface PrescriptionFormState {
  diagnosis: string;
  advice: string;
  recommendedTests: string;
  followUpDate: string;
  notes: string;
  items: Array<{
    medicineName: string;
    strength: string;
    dosage: string;
    frequency: string;
    duration: string;
  }>;
}

const initialPrescriptionForm = (): PrescriptionFormState => ({
  diagnosis: "",
  advice: "",
  recommendedTests: "",
  followUpDate: "",
  notes: "",
  items: [{ medicineName: "", strength: "", dosage: "", frequency: "", duration: "" }],
});

export default function DoctorConsultationRoomPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { toast } = useToast();
  const consultationId = typeof params.id === "string" ? params.id : "";
  const [consultation, setConsultation] = useState<Consultation | null>(null);
  const [messages, setMessages] = useState<ConsultationMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [actionLoading, setActionLoading] = useState<"start" | "complete" | null>(null);
  const [showPrescriptionBuilder, setShowPrescriptionBuilder] = useState(false);
  const [prescriptionForm, setPrescriptionForm] = useState<PrescriptionFormState>(initialPrescriptionForm);
  const [prescriptionError, setPrescriptionError] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const loadConsultation = useCallback(async (showErrorToast = true) => {
    if (!consultationId) return;
    try {
      const response = await apiFetch<Consultation>(`/api/consultations/${consultationId}`);
      setConsultation(response);
      if (response.prescription) {
        setPrescriptionForm({
          diagnosis: response.prescription.diagnosis ?? "",
          advice: response.prescription.advice ?? "",
          recommendedTests: response.prescription.recommendedTests ?? "",
          followUpDate: response.prescription.followUpDate ? response.prescription.followUpDate.slice(0, 10) : "",
          notes: response.prescription.notes ?? "",
          items:
            response.prescription.items.length > 0
              ? response.prescription.items.map((item) => ({
                  medicineName: item.medicineName,
                  strength: item.strength ?? "",
                  dosage: item.dosage ?? "",
                  frequency: item.frequency ?? "",
                  duration: item.duration ?? "",
                }))
              : initialPrescriptionForm().items,
        });
      }
    } catch (error) {
      if (showErrorToast) toast("Unable to load consultation", getErrorMessage(error), "error");
    } finally {
      setLoading(false);
    }
  }, [consultationId, toast]);

  const loadMessages = useCallback(async (showErrorToast = false) => {
    if (!consultationId) return;
    try {
      const response = await apiFetch<ConsultationMessage[]>(`/api/consultations/${consultationId}/messages`);
      setMessages(response);
    } catch (error) {
      if (showErrorToast) toast("Unable to load messages", getErrorMessage(error), "error");
    }
  }, [consultationId, toast]);

  useEffect(() => {
    if (!consultationId) return;
    void Promise.all([loadConsultation(false), loadMessages(false)]);

    const messageInterval = window.setInterval(() => {
      void loadMessages(false);
    }, 4000);
    const detailInterval = window.setInterval(() => {
      void loadConsultation(false);
    }, 6000);
    const timerInterval = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => {
      window.clearInterval(messageInterval);
      window.clearInterval(detailInterval);
      window.clearInterval(timerInterval);
    };
  }, [consultationId, loadConsultation, loadMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const timerStart = consultation?.startedAt ?? consultation?.acceptedAt ?? null;
  const timerLabel = consultation?.startedAt ? "Live consultation time" : "Time since acceptance";
  const elapsedTime = useMemo(() => formatElapsedTime(timerStart, now), [now, timerStart]);

  async function handleStartConsultation() {
    if (!consultationId) return;
    setActionLoading("start");
    try {
      const updated = await apiFetch<Consultation>(`/api/consultations/${consultationId}/start`, { method: "POST" });
      setConsultation((prev) => (prev ? { ...prev, ...updated } : updated));
      toast("Consultation started", "You can now chat with the patient and prepare a prescription.", "success");
    } catch (error) {
      toast("Unable to start consultation", getErrorMessage(error), "error");
    } finally {
      setActionLoading(null);
    }
  }

  async function handleSendMessage() {
    if (!consultationId || !chatInput.trim()) return;
    setSendingMessage(true);
    try {
      const message = await apiFetch<ConsultationMessage>(`/api/consultations/${consultationId}/messages`, {
        method: "POST",
        body: { content: chatInput.trim() },
      });
      setMessages((prev) => [...prev, message]);
      setChatInput("");
    } catch (error) {
      toast("Unable to send message", getErrorMessage(error), "error");
    } finally {
      setSendingMessage(false);
    }
  }

  function updatePrescriptionItem(index: number, field: keyof PrescriptionFormState["items"][number], value: string) {
    setPrescriptionForm((prev) => ({
      ...prev,
      items: prev.items.map((item, itemIndex) => (itemIndex === index ? { ...item, [field]: value } : item)),
    }));
  }

  function validatePrescription() {
    if (prescriptionForm.items.length === 0) return "Add at least one medicine item.";
    if (prescriptionForm.items.some((item) => !item.medicineName.trim())) return "Each medicine item must include a medicine name.";
    return null;
  }

  async function handleCompleteConsultation() {
    if (!consultationId || !consultation) return;
    const validationError = validatePrescription();
    setPrescriptionError(validationError);
    if (validationError) return;

    setActionLoading("complete");
    try {
      if (!consultation.prescription) {
        const createdPrescription = await apiFetch(`/api/doctors/prescriptions/${consultationId}`, {
          method: "POST",
          body: {
            diagnosis: prescriptionForm.diagnosis || undefined,
            advice: prescriptionForm.advice || undefined,
            recommendedTests: prescriptionForm.recommendedTests || undefined,
            followUpDate: prescriptionForm.followUpDate || undefined,
            notes: prescriptionForm.notes || undefined,
            items: prescriptionForm.items.map((item) => ({
              medicineName: item.medicineName.trim(),
              strength: item.strength || undefined,
              dosage: item.dosage || undefined,
              frequency: item.frequency || undefined,
              duration: item.duration || undefined,
            })),
          },
        });
        setConsultation((prev) => (prev ? { ...prev, prescription: createdPrescription as Consultation["prescription"] } : prev));
      }
      await apiFetch(`/api/consultations/${consultationId}/complete`, { method: "POST" });
      toast("Consultation completed", "The prescription has been saved and the consultation is now complete.", "success");
      router.replace("/doctor/active");
      router.refresh();
    } catch (error) {
      await loadConsultation(false);
      toast("Unable to complete consultation", getErrorMessage(error), "error");
    } finally {
      setActionLoading(null);
    }
  }

  if (loading) return <LoadingBlock label="Loading consultation room..." />;
  if (!consultation) return <LoadingBlock label="Consultation could not be found." />;

  return (
    <div className="space-y-6">
      <DoctorPageHeader
        title={consultation.patient?.fullName ?? "Consultation room"}
        description={consultation.healthConcern || "Continue this consultation, review patient details, and finalize the prescription when ready."}
        actions={
          <div className="flex flex-wrap gap-3">
            <Link href="/doctor/active">
              <Button type="button" variant="outline">
                <ArrowLeft className="h-4 w-4" />
                Back to active list
              </Button>
            </Link>
            <Button type="button" variant="outline" onClick={() => void Promise.all([loadConsultation(), loadMessages(true)])}>
              <RefreshCw className="h-4 w-4" />
              Refresh room
            </Button>
          </div>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <CardTitle>Consultation summary</CardTitle>
                  <CardDescription>
                    {formatPatientMeta(consultation.patient?.dateOfBirth, consultation.patient?.gender) ?? "Patient profile details are limited."}
                  </CardDescription>
                </div>
                <Badge tone={getConsultationStatusTone(consultation.status)}>{formatStatusLabel(consultation.status)}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <Detail label="Consultation method" value={formatMethod(consultation.method)} />
              <Detail label="Symptoms" value={consultation.symptoms || "Not provided"} />
              <Detail label="Severity and duration" value={[consultation.symptomSeverity, consultation.symptomDuration].filter(Boolean).join(" • ") || "Not specified"} />
              <Detail label="Preferred language" value={consultation.preferredLanguage || "Not specified"} />
              <Detail label="Payment" value={consultation.payment ? `${formatCents(consultation.payment.amount)} • ${consultation.payment.status}` : "Payment details unavailable"} />
              <div className="rounded-lg bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{timerLabel}</p>
                <p className="mt-2 text-3xl font-bold text-slate-900">{elapsedTime}</p>
                <p className="mt-2 text-sm text-slate-500">
                  Accepted {consultation.acceptedAt ? formatDate(consultation.acceptedAt) : "Not yet"}
                  {consultation.startedAt ? ` • Started ${formatDate(consultation.startedAt)}` : ""}
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                {consultation.status === "ACCEPTED" ? (
                  <Button type="button" loading={actionLoading === "start"} onClick={() => void handleStartConsultation()}>
                    Start consultation
                  </Button>
                ) : null}
                {consultation.status === "IN_PROGRESS" ? (
                  <Button type="button" variant="secondary" onClick={() => setShowPrescriptionBuilder((prev) => !prev)}>
                    {showPrescriptionBuilder ? "Hide prescription builder" : "Complete & Prescribe"}
                  </Button>
                ) : null}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Patient documents</CardTitle>
              <CardDescription>Files the patient uploaded with this consultation.</CardDescription>
            </CardHeader>
            <CardContent>
              {consultation.files?.length ? (
                <div className="space-y-3">
                  {consultation.files.map((file) => (
                    <a
                      key={file.id}
                      href={file.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="block rounded-lg border border-slate-200 p-3 text-sm text-slate-700 hover:border-primary-300 hover:text-primary-700"
                    >
                      <p className="font-medium">{file.fileName}</p>
                      <p className="mt-1 text-slate-500">Uploaded {formatDate(file.uploadedAt)}</p>
                    </a>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-500">No patient documents are attached to this consultation.</p>
              )}
            </CardContent>
          </Card>

          {consultation.prescription ? (
            <Card>
              <CardHeader>
                <CardTitle>Prescription on file</CardTitle>
                <CardDescription>This consultation already has a prescription attached.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-slate-700">
                <p><span className="font-medium text-slate-900">Diagnosis:</span> {consultation.prescription.diagnosis || "Not provided"}</p>
                <p><span className="font-medium text-slate-900">Advice:</span> {consultation.prescription.advice || "Not provided"}</p>
                <p><span className="font-medium text-slate-900">Follow-up:</span> {consultation.prescription.followUpDate ? formatDate(consultation.prescription.followUpDate) : "Not scheduled"}</p>
                <div>
                  <p className="font-medium text-slate-900">Medicines</p>
                  <ul className="mt-2 space-y-2">
                    {consultation.prescription.items.map((item, index) => (
                      <li key={item.id ?? `${item.medicineName}-${index}`} className="rounded-lg bg-slate-50 px-3 py-2">
                        {formatPrescriptionItem(item)}
                      </li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>
          ) : null}
        </div>

        <div className="space-y-6">
          <Card className="flex min-h-[440px] flex-col">
            <CardHeader>
              <CardTitle>Consultation chat</CardTitle>
              <CardDescription>Messages refresh automatically every few seconds.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col gap-4">
              <div className="flex-1 space-y-3 overflow-y-auto rounded-xl bg-slate-50 p-3">
                {messages.length === 0 ? (
                  <p className="text-sm text-slate-500">No messages yet. Send a message to start the consultation chat.</p>
                ) : (
                  messages.map((message) => {
                    const mine = message.senderId === user?.id;
                    return (
                      <div key={message.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                        <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm shadow-sm ${mine ? "bg-primary-600 text-white" : "bg-white text-slate-800"}`}>
                          <p className="text-xs font-semibold uppercase tracking-wide opacity-75">{message.senderRole}</p>
                          <p className="mt-1 whitespace-pre-wrap">{message.content}</p>
                          <p className={`mt-2 text-xs ${mine ? "text-primary-100" : "text-slate-400"}`}>{formatDate(message.createdAt)}</p>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Textarea
                  rows={3}
                  value={chatInput}
                  onChange={(event) => setChatInput(event.target.value)}
                  placeholder="Type a message to the patient"
                  className="min-h-[88px]"
                />
                <Button type="button" className="sm:self-end" loading={sendingMessage} onClick={() => void handleSendMessage()}>
                  <Send className="h-4 w-4" />
                  Send
                </Button>
              </div>
            </CardContent>
          </Card>

          {consultation.status === "IN_PROGRESS" || consultation.prescription ? (
            <Card>
              <CardHeader>
                <CardTitle>Prescription builder</CardTitle>
                <CardDescription>Complete at least one medicine item before finalizing the consultation.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {showPrescriptionBuilder || consultation.prescription ? (
                  <>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="Diagnosis" id="diagnosis" className="sm:col-span-2">
                        <Textarea id="diagnosis" rows={3} value={prescriptionForm.diagnosis} onChange={(event) => setPrescriptionForm((prev) => ({ ...prev, diagnosis: event.target.value }))} />
                      </Field>
                      <Field label="Advice" id="advice" className="sm:col-span-2">
                        <Textarea id="advice" rows={3} value={prescriptionForm.advice} onChange={(event) => setPrescriptionForm((prev) => ({ ...prev, advice: event.target.value }))} />
                      </Field>
                      <Field label="Recommended tests" id="recommendedTests" className="sm:col-span-2">
                        <Textarea id="recommendedTests" rows={3} value={prescriptionForm.recommendedTests} onChange={(event) => setPrescriptionForm((prev) => ({ ...prev, recommendedTests: event.target.value }))} />
                      </Field>
                      <Field label="Follow-up date" id="followUpDate">
                        <Input id="followUpDate" type="date" value={prescriptionForm.followUpDate} onChange={(event) => setPrescriptionForm((prev) => ({ ...prev, followUpDate: event.target.value }))} />
                      </Field>
                      <Field label="Private notes" id="notes">
                        <Input id="notes" value={prescriptionForm.notes} onChange={(event) => setPrescriptionForm((prev) => ({ ...prev, notes: event.target.value }))} />
                      </Field>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="text-base font-semibold text-slate-900">Medicine items</h3>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setPrescriptionForm((prev) => ({
                              ...prev,
                              items: [...prev.items, { medicineName: "", strength: "", dosage: "", frequency: "", duration: "" }],
                            }))
                          }
                        >
                          <Plus className="h-4 w-4" />
                          Add item
                        </Button>
                      </div>
                      {prescriptionForm.items.map((item, index) => (
                        <div key={`${item.medicineName}-${index}`} className="space-y-3 rounded-xl border border-slate-200 p-4">
                          <div className="flex items-center justify-between gap-3">
                            <p className="font-medium text-slate-900">Medicine {index + 1}</p>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                if (prescriptionForm.items.length === 1) return;
                                setPrescriptionForm((prev) => ({ ...prev, items: prev.items.filter((_, itemIndex) => itemIndex !== index) }));
                              }}
                              disabled={prescriptionForm.items.length === 1}
                            >
                              <Trash2 className="h-4 w-4" />
                              Remove
                            </Button>
                          </div>
                          <div className="grid gap-3 sm:grid-cols-2">
                            <Field label="Medicine name" id={`medicineName-${index}`} className="sm:col-span-2">
                              <Input id={`medicineName-${index}`} value={item.medicineName} onChange={(event) => updatePrescriptionItem(index, "medicineName", event.target.value)} required />
                            </Field>
                            <Field label="Strength" id={`strength-${index}`}>
                              <Input id={`strength-${index}`} value={item.strength} onChange={(event) => updatePrescriptionItem(index, "strength", event.target.value)} />
                            </Field>
                            <Field label="Dosage" id={`dosage-${index}`}>
                              <Input id={`dosage-${index}`} value={item.dosage} onChange={(event) => updatePrescriptionItem(index, "dosage", event.target.value)} />
                            </Field>
                            <Field label="Frequency" id={`frequency-${index}`}>
                              <Input id={`frequency-${index}`} value={item.frequency} onChange={(event) => updatePrescriptionItem(index, "frequency", event.target.value)} />
                            </Field>
                            <Field label="Duration" id={`duration-${index}`}>
                              <Input id={`duration-${index}`} value={item.duration} onChange={(event) => updatePrescriptionItem(index, "duration", event.target.value)} />
                            </Field>
                          </div>
                        </div>
                      ))}
                    </div>

                    {prescriptionError ? <p className="text-sm text-red-600">{prescriptionError}</p> : null}

                    {consultation.status === "IN_PROGRESS" ? (
                      <Button type="button" variant="secondary" loading={actionLoading === "complete"} onClick={() => void handleCompleteConsultation()}>
                        Complete consultation now
                      </Button>
                    ) : null}
                  </>
                ) : (
                  <p className="text-sm text-slate-500">Open the prescription builder when you are ready to complete this consultation.</p>
                )}
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-slate-50 p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-sm text-slate-800">{value}</p>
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

function formatPrescriptionItem(item: PrescriptionItem) {
  return [item.medicineName, item.strength, item.dosage, item.frequency, item.duration].filter(Boolean).join(" • ");
}
