"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowUpDown, FileText, RefreshCw } from "lucide-react";
import { AgentShell } from "@/components/agent/agent-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { ApiError, apiFetch } from "@/lib/api";
import { cn, formatDate } from "@/lib/utils";

interface QueuePatient {
  id: string;
  fullName: string;
}

interface QueueFile {
  id: string;
}

interface QueuePayment {
  id: string;
  status: string;
}

interface QueueConsultation {
  id: string;
  patientId: string;
  healthConcern: string | null;
  symptoms: string | null;
  preferredLanguage: string | null;
  method: "CHAT" | "AUDIO" | "VIDEO" | null;
  homeopathicPreference: boolean;
  paidAt: string | null;
  createdAt: string;
  patient: QueuePatient;
  files: QueueFile[];
  payment: QueuePayment | null;
}

function getWaitingMinutes(paidAt: string | null) {
  if (!paidAt) return 0;
  return Math.max(0, Math.round((Date.now() - new Date(paidAt).getTime()) / 60000));
}

function methodLabel(method: QueueConsultation["method"]) {
  return method ? method[0] + method.slice(1).toLowerCase() : "Not set";
}

export default function AgentQueuePage() {
  const { toast } = useToast();
  const [consultations, setConsultations] = useState<QueueConsultation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [methodFilter, setMethodFilter] = useState("ALL");
  const [languageFilter, setLanguageFilter] = useState("ALL");
  const [homeopathicOnly, setHomeopathicOnly] = useState(false);
  const [sortOrder, setSortOrder] = useState<"LONGEST" | "SHORTEST">("LONGEST");

  const loadQueue = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    else setRefreshing(true);

    try {
      const response = await apiFetch<QueueConsultation[]>("/api/consultations/queue");
      setConsultations(response);
    } catch (error) {
      toast("Unable to load queue", error instanceof ApiError ? error.message : "Please try again.", "error");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  const languages = useMemo(() => {
    return Array.from(
      new Set(
        consultations
          .map((consultation) => consultation.preferredLanguage)
          .filter((language): language is string => Boolean(language))
      )
    ).sort();
  }, [consultations]);

  const filteredConsultations = useMemo(() => {
    return [...consultations]
      .filter((consultation) => methodFilter === "ALL" || consultation.method === methodFilter)
      .filter(
        (consultation) =>
          languageFilter === "ALL" || (consultation.preferredLanguage ?? "").toLowerCase() === languageFilter.toLowerCase()
      )
      .filter((consultation) => !homeopathicOnly || consultation.homeopathicPreference)
      .sort((left, right) => {
        const leftMinutes = getWaitingMinutes(left.paidAt);
        const rightMinutes = getWaitingMinutes(right.paidAt);
        return sortOrder === "LONGEST" ? rightMinutes - leftMinutes : leftMinutes - rightMinutes;
      });
  }, [consultations, homeopathicOnly, languageFilter, methodFilter, sortOrder]);

  return (
    <AgentShell>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">Waiting patients queue</h1>
            <p className="mt-1 text-sm text-slate-500">Review paid consultations waiting for doctor assignment.</p>
          </div>
          <Button variant="outline" onClick={() => void loadQueue(false)} loading={refreshing}>
            <RefreshCw className="h-4 w-4" />
            Refresh queue
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Filters</CardTitle>
            <CardDescription>Sort by waiting time and narrow the queue by patient preferences.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Method</label>
              <select
                className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
                value={methodFilter}
                onChange={(event) => setMethodFilter(event.target.value)}
              >
                <option value="ALL">All methods</option>
                <option value="CHAT">Chat</option>
                <option value="AUDIO">Audio</option>
                <option value="VIDEO">Video</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Language</label>
              <select
                className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
                value={languageFilter}
                onChange={(event) => setLanguageFilter(event.target.value)}
              >
                <option value="ALL">All languages</option>
                {languages.map((language) => (
                  <option key={language} value={language}>
                    {language}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Waiting time</label>
              <select
                className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900"
                value={sortOrder}
                onChange={(event) => setSortOrder(event.target.value as "LONGEST" | "SHORTEST")}
              >
                <option value="LONGEST">Longest wait first</option>
                <option value="SHORTEST">Shortest wait first</option>
              </select>
            </div>
            <label className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={homeopathicOnly}
                onChange={(event) => setHomeopathicOnly(event.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-primary-600 focus:ring-primary-500"
              />
              Homeopathic only
            </label>
          </CardContent>
        </Card>

        {loading ? (
          <div className="flex min-h-[260px] items-center justify-center rounded-xl border border-slate-200 bg-white">
            <Spinner className="h-8 w-8" />
          </div>
        ) : filteredConsultations.length === 0 ? (
          <Card>
            <CardContent className="flex min-h-[220px] flex-col items-center justify-center gap-3 text-center">
              <p className="text-lg font-semibold text-slate-900">No consultations match these filters.</p>
              <p className="max-w-md text-sm text-slate-500">Try broadening the method, language, or homeopathic filter to see more waiting patients.</p>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white lg:block">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-medium">Consultation</th>
                    <th className="px-4 py-3 font-medium">Patient</th>
                    <th className="px-4 py-3 font-medium">Concern</th>
                    <th className="px-4 py-3 font-medium">Preferences</th>
                    <th className="px-4 py-3 font-medium">Waiting</th>
                    <th className="px-4 py-3 font-medium">Docs</th>
                    <th className="px-4 py-3 font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredConsultations.map((consultation) => (
                    <tr key={consultation.id}>
                      <td className="px-4 py-4 font-mono text-xs text-slate-600">{consultation.id.slice(0, 8)}</td>
                      <td className="px-4 py-4">
                        <p className="font-medium text-slate-900">{consultation.patient.fullName}</p>
                        <p className="text-slate-500">{consultation.preferredLanguage || "Language not specified"}</p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-medium text-slate-900">{consultation.healthConcern || "No concern entered"}</p>
                        <p className="mt-1 max-w-xs text-slate-500">{consultation.symptoms || "Symptoms not provided yet."}</p>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap gap-2">
                          <Badge tone="info">{methodLabel(consultation.method)}</Badge>
                          {consultation.homeopathicPreference && <Badge tone="warning">Homeopathic</Badge>}
                          {consultation.payment?.status === "PAID" && <Badge tone="success">PAID</Badge>}
                        </div>
                      </td>
                      <td className="px-4 py-4 text-slate-700">
                        <div className="flex items-center gap-2">
                          <ArrowUpDown className="h-4 w-4 text-slate-400" />
                          {getWaitingMinutes(consultation.paidAt)} min
                        </div>
                        <p className="mt-1 text-xs text-slate-500">Paid {consultation.paidAt ? formatDate(consultation.paidAt) : "Unknown"}</p>
                      </td>
                      <td className="px-4 py-4 text-slate-700">{consultation.files.length > 0 ? `${consultation.files.length} file(s)` : "None"}</td>
                      <td className="px-4 py-4">
                        <Link href={`/agent/assign/${consultation.id}`}>
                          <Button size="sm">Assign doctor</Button>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid gap-4 lg:hidden">
              {filteredConsultations.map((consultation) => {
                const waitingMinutes = getWaitingMinutes(consultation.paidAt);
                return (
                  <Card key={consultation.id}>
                    <CardHeader>
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <CardTitle className="text-base">{consultation.patient.fullName}</CardTitle>
                          <CardDescription>Consultation #{consultation.id.slice(0, 8)}</CardDescription>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Badge tone="info">{methodLabel(consultation.method)}</Badge>
                          {consultation.homeopathicPreference && <Badge tone="warning">Homeopathic</Badge>}
                          {consultation.payment?.status === "PAID" && <Badge tone="success">PAID</Badge>}
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Health concern</p>
                          <p className="mt-1 text-sm text-slate-900">{consultation.healthConcern || "No concern entered"}</p>
                        </div>
                        <div>
                          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Preferred language</p>
                          <p className="mt-1 text-sm text-slate-900">{consultation.preferredLanguage || "Not specified"}</p>
                        </div>
                        <div>
                          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Waiting time</p>
                          <p className="mt-1 text-sm text-slate-900">{waitingMinutes} minutes</p>
                        </div>
                        <div>
                          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Documents</p>
                          <p className={cn("mt-1 flex items-center gap-2 text-sm", consultation.files.length > 0 ? "text-slate-900" : "text-slate-500")}>
                            <FileText className="h-4 w-4" />
                            {consultation.files.length > 0 ? `${consultation.files.length} attached` : "No documents"}
                          </p>
                        </div>
                      </div>
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Symptoms</p>
                        <p className="mt-1 text-sm text-slate-700">{consultation.symptoms || "Symptoms not provided yet."}</p>
                      </div>
                      <Link href={`/agent/assign/${consultation.id}`} className="block">
                        <Button className="w-full">Assign doctor</Button>
                      </Link>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </>
        )}
      </div>
    </AgentShell>
  );
}
