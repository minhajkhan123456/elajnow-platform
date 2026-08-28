"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AgentShell } from "@/components/agent/agent-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { ApiError, apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/utils";

interface ConsultationPatient {
  id: string;
  fullName: string;
}

interface ConsultationFile {
  id: string;
  fileName: string;
}

interface ConsultationPayment {
  id: string;
  status: string;
  paidAt: string | null;
}

interface ConsultationDetail {
  id: string;
  status: string;
  healthConcern: string | null;
  symptoms: string | null;
  preferredLanguage: string | null;
  method: "CHAT" | "AUDIO" | "VIDEO" | null;
  homeopathicPreference: boolean;
  paidAt: string | null;
  patient: ConsultationPatient;
  files: ConsultationFile[];
  payment: ConsultationPayment | null;
}

interface AvailableDoctor {
  id: string;
  fullName: string;
  specialty: string;
  qualification: string | null;
  experienceYears: number;
  languages: string[];
  status: string;
  availability: string;
  homeopathicQualified: boolean;
}

interface StoredAssignment {
  consultationId: string;
  patientName: string;
  doctorName: string;
  method: string;
  preferredLanguage: string;
  assignedAt: string;
}

function getWaitingMinutes(paidAt: string | null) {
  if (!paidAt) return 0;
  return Math.max(0, Math.round((Date.now() - new Date(paidAt).getTime()) / 60000));
}

function methodLabel(method: ConsultationDetail["method"]) {
  return method ? method[0] + method.slice(1).toLowerCase() : "Not set";
}

export default function AgentAssignDoctorPage() {
  const params = useParams<{ id: string }>();
  const consultationId = Array.isArray(params.id) ? params.id[0] : params.id;
  const router = useRouter();
  const { toast } = useToast();

  const [consultation, setConsultation] = useState<ConsultationDetail | null>(null);
  const [doctors, setDoctors] = useState<AvailableDoctor[]>([]);
  const [consultationLoading, setConsultationLoading] = useState(true);
  const [doctorsLoading, setDoctorsLoading] = useState(true);
  const [assigningDoctorId, setAssigningDoctorId] = useState<string | null>(null);
  const [specialtyFilter, setSpecialtyFilter] = useState("");
  const [languageFilter, setLanguageFilter] = useState("");
  const [homeopathicOnly, setHomeopathicOnly] = useState(false);

  const loadConsultation = useCallback(async () => {
    setConsultationLoading(true);
    try {
      const response = await apiFetch<ConsultationDetail>(`/api/consultations/${consultationId}`);
      setConsultation(response);
      setLanguageFilter((current) => current || response.preferredLanguage || "");
      setHomeopathicOnly(response.homeopathicPreference);
    } catch (error) {
      toast("Unable to load consultation", error instanceof ApiError ? error.message : "Please try again.", "error");
    } finally {
      setConsultationLoading(false);
    }
  }, [consultationId, toast]);

  const loadDoctors = useCallback(async () => {
    setDoctorsLoading(true);
    try {
      const params = new URLSearchParams();
      if (specialtyFilter.trim()) params.set("specialty", specialtyFilter.trim());
      if (languageFilter.trim()) params.set("language", languageFilter.trim());
      if (homeopathicOnly) params.set("homeopathic", "true");
      const query = params.toString();
      const response = await apiFetch<AvailableDoctor[]>(`/api/doctors/available${query ? `?${query}` : ""}`);
      setDoctors(response);
    } catch (error) {
      toast("Unable to load doctors", error instanceof ApiError ? error.message : "Please try again.", "error");
    } finally {
      setDoctorsLoading(false);
    }
  }, [homeopathicOnly, languageFilter, specialtyFilter, toast]);

  useEffect(() => {
    void loadConsultation();
  }, [loadConsultation]);

  useEffect(() => {
    if (!consultation) return;
    void loadDoctors();
  }, [consultation, loadDoctors]);

  const waitingMinutes = useMemo(() => getWaitingMinutes(consultation?.paidAt ?? null), [consultation?.paidAt]);

  async function handleAssign(doctor: AvailableDoctor) {
    setAssigningDoctorId(doctor.id);
    try {
      await apiFetch(`/api/consultations/${consultationId}/assign`, {
        method: "POST",
        body: { doctorId: doctor.id },
      });

      const raw = window.sessionStorage.getItem("agentAssignedConsultations");
      const stored: StoredAssignment[] = raw ? (JSON.parse(raw) as StoredAssignment[]) : [];
      const updated = [
        {
          consultationId,
          patientName: consultation?.patient.fullName || "Unknown patient",
          doctorName: doctor.fullName,
          method: methodLabel(consultation?.method ?? null),
          preferredLanguage: consultation?.preferredLanguage || "Not specified",
          assignedAt: new Date().toISOString(),
        },
        ...stored.filter((item) => item.consultationId !== consultationId),
      ];
      window.sessionStorage.setItem("agentAssignedConsultations", JSON.stringify(updated));

      toast("Doctor assigned", `${doctor.fullName} has been assigned successfully.`, "success");
      router.push("/agent/queue");
    } catch (error) {
      toast("Assignment failed", error instanceof ApiError ? error.message : "Please try again.", "error");
    } finally {
      setAssigningDoctorId(null);
    }
  }

  return (
    <AgentShell>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">Assign doctor</h1>
            <p className="mt-1 text-sm text-slate-500">Match a waiting patient to an online verified doctor.</p>
          </div>
          <Link href="/agent/queue">
            <Button variant="outline">Back to queue</Button>
          </Link>
        </div>

        {consultationLoading ? (
          <div className="flex min-h-[240px] items-center justify-center rounded-xl border border-slate-200 bg-white">
            <Spinner className="h-8 w-8" />
          </div>
        ) : consultation ? (
          <>
            <Card>
              <CardHeader>
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <CardTitle>{consultation.patient.fullName}</CardTitle>
                    <CardDescription>Consultation #{consultation.id.slice(0, 8)} • {consultation.status.replaceAll("_", " ")}</CardDescription>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge tone="info">{methodLabel(consultation.method)}</Badge>
                    {consultation.homeopathicPreference && <Badge tone="warning">Homeopathic preferred</Badge>}
                    {consultation.payment?.status === "PAID" && <Badge tone="success">PAID</Badge>}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="grid gap-4 lg:grid-cols-2">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Health concern</p>
                  <p className="mt-1 text-sm text-slate-900">{consultation.healthConcern || "No health concern recorded yet."}</p>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Symptoms</p>
                  <p className="mt-1 text-sm text-slate-900">{consultation.symptoms || "No symptoms recorded yet."}</p>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Preferred language</p>
                  <p className="mt-1 text-sm text-slate-900">{consultation.preferredLanguage || "Not specified"}</p>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Waiting time</p>
                  <p className="mt-1 text-sm text-slate-900">{waitingMinutes} minutes</p>
                  <p className="mt-1 text-xs text-slate-500">Paid {consultation.paidAt ? formatDate(consultation.paidAt) : "time unavailable"}</p>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Supporting documents</p>
                  <p className="mt-1 text-sm text-slate-900">{consultation.files.length > 0 ? `${consultation.files.length} file(s) attached` : "No files attached"}</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Doctor filters</CardTitle>
                <CardDescription>Start with patient preferences, then broaden if needed.</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Specialty</label>
                  <input
                    className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
                    placeholder="Any specialty"
                    value={specialtyFilter}
                    onChange={(event) => setSpecialtyFilter(event.target.value)}
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">Language</label>
                  <input
                    className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
                    placeholder="Any language"
                    value={languageFilter}
                    onChange={(event) => setLanguageFilter(event.target.value)}
                  />
                </div>
                <label className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={homeopathicOnly}
                    onChange={(event) => setHomeopathicOnly(event.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
                  />
                  Homeopathic qualified only
                </label>
                <Button variant="outline" onClick={() => void loadDoctors()} loading={doctorsLoading}>
                  Refresh doctors
                </Button>
              </CardContent>
            </Card>

            {doctorsLoading ? (
              <div className="flex min-h-[220px] items-center justify-center rounded-xl border border-slate-200 bg-white">
                <Spinner className="h-8 w-8" />
              </div>
            ) : doctors.length === 0 ? (
              <Card>
                <CardContent className="flex min-h-[220px] flex-col items-center justify-center gap-3 text-center">
                  <p className="text-lg font-semibold text-slate-900">No online verified doctors match these filters.</p>
                  <p className="max-w-md text-sm text-slate-500">Clear or broaden the specialty and language filters to see more available doctors.</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 xl:grid-cols-2">
                {doctors.map((doctor) => (
                  <Card key={doctor.id}>
                    <CardHeader>
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <CardTitle className="text-base">{doctor.fullName}</CardTitle>
                          <CardDescription>{doctor.specialty}</CardDescription>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Badge tone="success">{doctor.availability}</Badge>
                          <Badge tone="info">{doctor.status}</Badge>
                          {doctor.homeopathicQualified && <Badge tone="warning">Homeopathic</Badge>}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Qualification</p>
                          <p className="mt-1 text-sm text-slate-900">{doctor.qualification || "Not provided"}</p>
                        </div>
                        <div>
                          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Experience</p>
                          <p className="mt-1 text-sm text-slate-900">{doctor.experienceYears} years</p>
                        </div>
                      </div>
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Languages</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {doctor.languages.length > 0 ? (
                            doctor.languages.map((language) => <Badge key={language}>{language}</Badge>)
                          ) : (
                            <span className="text-sm text-slate-500">No languages listed</span>
                          )}
                        </div>
                      </div>
                      <Button className="w-full" loading={assigningDoctorId === doctor.id} onClick={() => void handleAssign(doctor)}>
                        Assign to consultation
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </>
        ) : (
          <Card>
            <CardContent className="flex min-h-[220px] flex-col items-center justify-center gap-3 text-center">
              <p className="text-slate-600">This consultation could not be loaded.</p>
              <Button onClick={() => void loadConsultation()}>Try again</Button>
            </CardContent>
          </Card>
        )}
      </div>
    </AgentShell>
  );
}
