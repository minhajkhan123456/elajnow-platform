"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { patientNavItems } from "../../nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/utils";

interface Message {
  id: string;
  content: string;
  senderRole: string;
  createdAt: string;
}

interface PrescriptionItem {
  id: string;
  medicineName: string;
  strength?: string | null;
  dosage?: string | null;
  frequency?: string | null;
  duration?: string | null;
}

interface Consultation {
  id: string;
  status: string;
  healthConcern: string | null;
  method: string | null;
  doctor?: { fullName: string; specialty: string } | null;
  prescription?: {
    diagnosis?: string | null;
    advice?: string | null;
    recommendedTests?: string | null;
    notes?: string | null;
    followUpDate?: string | null;
    items: PrescriptionItem[];
  } | null;
}

export default function ConsultationRoomPage() {
  const params = useParams<{ id: string }>();
  const [consultation, setConsultation] = useState<Consultation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  async function loadAll() {
    const [c, m] = await Promise.all([
      apiFetch<Consultation>(`/api/consultations/${params.id}`),
      apiFetch<Message[]>(`/api/consultations/${params.id}/messages`),
    ]);
    setConsultation(c);
    setMessages(m);
  }

  useEffect(() => {
    loadAll().catch(() => undefined);
    const interval = setInterval(() => {
      apiFetch<Message[]>(`/api/consultations/${params.id}/messages`)
        .then(setMessages)
        .catch(() => undefined);
      apiFetch<Consultation>(`/api/consultations/${params.id}`)
        .then(setConsultation)
        .catch(() => undefined);
    }, 4000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function sendMessage() {
    if (!text.trim()) return;
    setSending(true);
    try {
      await apiFetch(`/api/consultations/${params.id}/messages`, { method: "POST", body: { content: text } });
      setText("");
      const m = await apiFetch<Message[]>(`/api/consultations/${params.id}/messages`);
      setMessages(m);
    } finally {
      setSending(false);
    }
  }

  if (!consultation) {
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
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{consultation.healthConcern || "Consultation"}</h1>
          <p className="text-sm text-slate-500">
            {consultation.doctor ? `Dr. ${consultation.doctor.fullName} · ${consultation.doctor.specialty}` : "Awaiting doctor"}
          </p>
        </div>
        <Badge tone="info">{consultation.status.replaceAll("_", " ")}</Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="flex h-[28rem] flex-col lg:col-span-2">
          <CardHeader>
            <CardTitle>Chat</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col overflow-hidden">
            <div className="flex-1 space-y-3 overflow-y-auto pr-1">
              {messages.length === 0 && <p className="text-sm text-slate-400">No messages yet.</p>}
              {messages.map((m) => (
                <div key={m.id} className={`flex ${m.senderRole === "PATIENT" ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[75%] rounded-2xl px-4 py-2 text-sm ${
                      m.senderRole === "PATIENT" ? "bg-primary-600 text-white" : "bg-slate-100 text-slate-800"
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))}
              <div ref={bottomRef} />
            </div>
            <div className="mt-3 flex gap-2">
              <Input
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                placeholder="Type a message..."
              />
              <Button onClick={sendMessage} loading={sending}>
                Send
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Prescription</CardTitle>
          </CardHeader>
          <CardContent>
            {consultation.prescription ? (
              <div className="space-y-3 text-sm">
                {consultation.prescription.diagnosis && (
                  <p>
                    <span className="font-medium">Diagnosis:</span> {consultation.prescription.diagnosis}
                  </p>
                )}
                <ul className="space-y-2">
                  {consultation.prescription.items.map((item) => (
                    <li key={item.id} className="rounded-lg bg-slate-50 p-2">
                      <p className="font-medium text-slate-900">
                        {item.medicineName} {item.strength}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.dosage} · {item.frequency} · {item.duration}
                      </p>
                    </li>
                  ))}
                </ul>
                {consultation.prescription.advice && (
                  <p>
                    <span className="font-medium">Advice:</span> {consultation.prescription.advice}
                  </p>
                )}
                {consultation.prescription.followUpDate && (
                  <p className="text-xs text-slate-500">
                    Follow-up: {formatDate(consultation.prescription.followUpDate)}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                Your prescription will appear here once your doctor completes the consultation.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
