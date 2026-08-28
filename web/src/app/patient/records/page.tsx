"use client";

import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { patientNavItems } from "../nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { apiFetch, ApiError } from "@/lib/api";
import { formatDate, sanitizeFileName } from "@/lib/utils";

interface MedicalFile {
  id: string;
  fileName: string;
}

interface MedicalRecord {
  id: string;
  title: string;
  category: string;
  createdAt: string;
  files: MedicalFile[];
}

export default function MedicalRecordsPage() {
  const { toast } = useToast();
  const [records, setRecords] = useState<MedicalRecord[] | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Lab Report");
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  function load() {
    apiFetch<MedicalRecord[]>("/api/patients/medical-records")
      .then(setRecords)
      .catch(() => setRecords([]));
  }

  useEffect(load, []);

  async function onAdd() {
    if (!title.trim()) return toast("Please enter a title", undefined, "error");
    setSaving(true);
    try {
      await apiFetch("/api/patients/medical-records", {
        method: "POST",
        body: {
          title,
          category,
          files: file ? [{ fileName: file.name, fileUrl: `pending-upload://${sanitizeFileName(file.name)}` }] : [],
        },
      });
      setTitle("");
      setFile(null);
      toast("Record added", undefined, "success");
      load();
    } catch (err) {
      toast("Couldn't add record", err instanceof ApiError ? err.message : undefined, "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <DashboardShell role="PATIENT" navItems={patientNavItems}>
      <h1 className="mb-6 text-2xl font-bold text-slate-900">Medical Records</h1>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Add a Record</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div>
            <Label htmlFor="title">Title</Label>
            <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Blood test" />
          </div>
          <div>
            <Label htmlFor="category">Category</Label>
            <select
              id="category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"
            >
              <option>Lab Report</option>
              <option>Prescription</option>
              <option>Imaging</option>
              <option>Other</option>
            </select>
          </div>
          <div>
            <Label htmlFor="file">Attachment (optional)</Label>
            <input
              id="file"
              type="file"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="block w-full text-sm"
            />
          </div>
          <Button onClick={onAdd} loading={saving} className="sm:col-span-3 sm:w-fit">
            Add Record
          </Button>
        </CardContent>
      </Card>

      {!records ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : records.length === 0 ? (
        <p className="text-sm text-slate-500">No medical records yet.</p>
      ) : (
        <div className="space-y-3">
          {records.map((r) => (
            <Card key={r.id}>
              <CardContent className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-slate-900">{r.title}</p>
                  <p className="text-xs text-slate-500">
                    {r.category} · {formatDate(r.createdAt)} · {r.files.length} file(s)
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
