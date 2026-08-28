"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { ApiError, apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/utils";

interface PatientItem {
  id: string;
  fullName: string;
  phone: string | null;
  city: string | null;
  country: string | null;
  createdAt: string;
  user: {
    email: string;
    status: "ACTIVE" | "SUSPENDED";
  };
  consultations: { id: string; status: string }[];
}

export default function AdminPatientsPage() {
  const { toast } = useToast();
  const [patients, setPatients] = useState<PatientItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const loadPatients = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      const response = await apiFetch<PatientItem[]>(`/api/admin/patients${params.toString() ? `?${params.toString()}` : ""}`);
      setPatients(response);
    } catch (error) {
      toast("Unable to load patients", error instanceof ApiError ? error.message : "Please try again.", "error");
    } finally {
      setLoading(false);
    }
  }, [query, statusFilter, toast]);

  useEffect(() => {
    void loadPatients();
  }, [loadPatients]);

  async function updateStatus(id: string, status: PatientItem["user"]["status"]) {
    setUpdatingId(id);
    try {
      await apiFetch(`/api/admin/patients/${id}/status`, { method: "PATCH", body: { status } });
      toast("Patient updated", `Patient status changed to ${status}.`, "success");
      await loadPatients();
    } catch (error) {
      toast("Unable to update patient", error instanceof ApiError ? error.message : "Please try again.", "error");
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Patient management</h1>
          <p className="mt-1 text-sm text-slate-500">Search patient records and manage account access.</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Filters</CardTitle>
            <CardDescription>Search patients by name and filter by account status.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div>
              <Label htmlFor="patient-search">Search</Label>
              <Input id="patient-search" placeholder="Patient name" value={query} onChange={(event) => setQuery(event.target.value)} />
            </div>
            <div>
              <Label>Status</Label>
              <select className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                <option value="ALL">All statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="SUSPENDED">Suspended</option>
              </select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Patients</CardTitle>
            <CardDescription>{patients.length} matching patient record(s).</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex min-h-[240px] items-center justify-center">
                <Spinner className="h-8 w-8" />
              </div>
            ) : patients.length === 0 ? (
              <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 text-center">
                <p className="text-lg font-semibold text-slate-900">No patients found.</p>
                <p className="text-sm text-slate-500">Adjust the filters to broaden the search.</p>
              </div>
            ) : (
              <div className="grid gap-4">
                {patients.map((patient) => (
                  <div key={patient.id} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                      <div className="space-y-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-base font-semibold text-slate-900">{patient.fullName}</h2>
                            <Badge tone={patient.user.status === "ACTIVE" ? "success" : "danger"}>{patient.user.status}</Badge>
                          </div>
                          <p className="mt-1 text-sm text-slate-500">{patient.user.email}</p>
                        </div>
                        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                          <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Phone</p>
                            <p className="mt-1 text-sm text-slate-900">{patient.phone || "Not provided"}</p>
                          </div>
                          <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">City</p>
                            <p className="mt-1 text-sm text-slate-900">{patient.city || "Unknown"}</p>
                          </div>
                          <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Country</p>
                            <p className="mt-1 text-sm text-slate-900">{patient.country || "Unknown"}</p>
                          </div>
                          <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Consultations</p>
                            <p className="mt-1 text-sm text-slate-900">{patient.consultations.length} total</p>
                          </div>
                        </div>
                        <p className="text-xs text-slate-500">Joined {formatDate(patient.createdAt)}</p>
                      </div>
                      <Button
                        size="sm"
                        variant={patient.user.status === "ACTIVE" ? "danger" : "primary"}
                        loading={updatingId === patient.id}
                        onClick={() => void updateStatus(patient.id, patient.user.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE")}
                      >
                        {patient.user.status === "ACTIVE" ? "Suspend" : "Reactivate"}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminShell>
  );
}
