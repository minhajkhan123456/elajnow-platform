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

interface DoctorItem {
  id: string;
  fullName: string;
  specialty: string;
  qualification: string | null;
  experienceYears: number;
  languages: string[];
  homeopathicQualified: boolean;
  status: "PENDING" | "UNDER_REVIEW" | "VERIFIED" | "REJECTED" | "SUSPENDED";
  availability: "ONLINE" | "BUSY" | "OFFLINE";
  createdAt: string;
  documents: { id: string }[];
  user: {
    email: string;
    status: string;
  };
}

function statusTone(status: DoctorItem["status"]) {
  if (status === "VERIFIED") return "success" as const;
  if (status === "REJECTED" || status === "SUSPENDED") return "danger" as const;
  return "warning" as const;
}

export default function AdminDoctorsPage() {
  const { toast } = useToast();
  const [doctors, setDoctors] = useState<DoctorItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [specialtyFilter, setSpecialtyFilter] = useState("");
  const [availabilityFilter, setAvailabilityFilter] = useState("ALL");

  const loadDoctors = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (specialtyFilter.trim()) params.set("specialty", specialtyFilter.trim());
      if (availabilityFilter !== "ALL") params.set("availability", availabilityFilter);
      const queryString = params.toString();
      const response = await apiFetch<DoctorItem[]>(`/api/admin/doctors${queryString ? `?${queryString}` : ""}`);
      setDoctors(response);
    } catch (error) {
      toast("Unable to load doctors", error instanceof ApiError ? error.message : "Please try again.", "error");
    } finally {
      setLoading(false);
    }
  }, [availabilityFilter, query, specialtyFilter, statusFilter, toast]);

  useEffect(() => {
    void loadDoctors();
  }, [loadDoctors]);

  async function updateStatus(id: string, status: DoctorItem["status"]) {
    setUpdatingId(id);
    try {
      await apiFetch(`/api/admin/doctors/${id}/status`, { method: "PATCH", body: { status } });
      toast("Doctor updated", `Doctor status changed to ${status.replaceAll("_", " ")}.`, "success");
      await loadDoctors();
    } catch (error) {
      toast("Unable to update doctor", error instanceof ApiError ? error.message : "Please try again.", "error");
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Doctor management</h1>
          <p className="mt-1 text-sm text-slate-500">Review verification status, availability, and application documents.</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Filters</CardTitle>
            <CardDescription>Search by doctor name and refetch server-side filtered results.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <div>
              <Label htmlFor="doctor-search">Search</Label>
              <Input id="doctor-search" placeholder="Doctor name" value={query} onChange={(event) => setQuery(event.target.value)} />
            </div>
            <div>
              <Label>Status</Label>
              <select className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                <option value="ALL">All statuses</option>
                <option value="PENDING">Pending</option>
                <option value="UNDER_REVIEW">Under review</option>
                <option value="VERIFIED">Verified</option>
                <option value="REJECTED">Rejected</option>
                <option value="SUSPENDED">Suspended</option>
              </select>
            </div>
            <div>
              <Label htmlFor="specialty-filter">Specialty</Label>
              <Input id="specialty-filter" placeholder="e.g. Cardiology" value={specialtyFilter} onChange={(event) => setSpecialtyFilter(event.target.value)} />
            </div>
            <div>
              <Label>Availability</Label>
              <select className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm" value={availabilityFilter} onChange={(event) => setAvailabilityFilter(event.target.value)}>
                <option value="ALL">All availability</option>
                <option value="ONLINE">Online</option>
                <option value="BUSY">Busy</option>
                <option value="OFFLINE">Offline</option>
              </select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Doctors</CardTitle>
            <CardDescription>{doctors.length} matching doctor record(s).</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex min-h-[240px] items-center justify-center">
                <Spinner className="h-8 w-8" />
              </div>
            ) : doctors.length === 0 ? (
              <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 text-center">
                <p className="text-lg font-semibold text-slate-900">No doctors found.</p>
                <p className="text-sm text-slate-500">Adjust the filters to broaden the search.</p>
              </div>
            ) : (
              <div className="grid gap-4">
                {doctors.map((doctor) => (
                  <div key={doctor.id} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                      <div className="space-y-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-base font-semibold text-slate-900">{doctor.fullName}</h2>
                            <Badge tone={statusTone(doctor.status)}>{doctor.status.replaceAll("_", " ")}</Badge>
                            <Badge tone="info">{doctor.availability}</Badge>
                            {doctor.homeopathicQualified && <Badge tone="warning">Homeopathic</Badge>}
                          </div>
                          <p className="mt-1 text-sm text-slate-500">{doctor.user.email}</p>
                        </div>
                        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                          <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Specialty</p>
                            <p className="mt-1 text-sm text-slate-900">{doctor.specialty}</p>
                          </div>
                          <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Qualification</p>
                            <p className="mt-1 text-sm text-slate-900">{doctor.qualification || "Not provided"}</p>
                          </div>
                          <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Experience</p>
                            <p className="mt-1 text-sm text-slate-900">{doctor.experienceYears} years</p>
                          </div>
                          <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Documents</p>
                            <p className="mt-1 text-sm text-slate-900">{doctor.documents.length} uploaded</p>
                          </div>
                        </div>
                        <div>
                          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Languages</p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            {doctor.languages.length > 0 ? doctor.languages.map((language) => <Badge key={language}>{language}</Badge>) : <span className="text-sm text-slate-500">No languages listed</span>}
                          </div>
                        </div>
                        <p className="text-xs text-slate-500">Joined {formatDate(doctor.createdAt)} • User status: {doctor.user.status}</p>
                      </div>
                      <div className="flex flex-wrap gap-2 xl:max-w-xs xl:justify-end">
                        {doctor.status !== "UNDER_REVIEW" && (
                          <Button size="sm" variant="outline" loading={updatingId === doctor.id} onClick={() => void updateStatus(doctor.id, "UNDER_REVIEW")}>
                            Under review
                          </Button>
                        )}
                        {doctor.status !== "VERIFIED" && (
                          <Button size="sm" loading={updatingId === doctor.id} onClick={() => void updateStatus(doctor.id, "VERIFIED")}>
                            {doctor.status === "SUSPENDED" ? "Reactivate" : "Verify"}
                          </Button>
                        )}
                        {doctor.status !== "REJECTED" && (
                          <Button size="sm" variant="danger" loading={updatingId === doctor.id} onClick={() => void updateStatus(doctor.id, "REJECTED")}>
                            Reject
                          </Button>
                        )}
                        {doctor.status !== "SUSPENDED" && (
                          <Button size="sm" variant="ghost" loading={updatingId === doctor.id} onClick={() => void updateStatus(doctor.id, "SUSPENDED")}>
                            Suspend
                          </Button>
                        )}
                      </div>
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
