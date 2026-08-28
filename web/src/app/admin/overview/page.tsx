"use client";

import { useCallback, useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AdminShell } from "@/components/admin/admin-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { ApiError, apiFetch } from "@/lib/api";
import { cn, formatCents } from "@/lib/utils";

interface OverviewData {
  totalPatients: number;
  totalPatientsGrowth: number;
  verifiedDoctors: number;
  verifiedDoctorsGrowth: number;
  activeDoctors: number;
  totalConsultations: number;
  totalConsultationsGrowth: number;
  completedConsultations: number;
  cancelledConsultations: number;
  avgWaitingMinutes: number;
  totalRevenue: number;
  totalRefunds: number;
  consultationsByDay: { day: string; count: number }[];
  consultationsBySpecialty: { specialty: string; count: number }[];
  consultationsByMethod: { method: string; count: number }[];
}

const pieColors = ["#0f766e", "#2563eb", "#7c3aed", "#ea580c", "#dc2626"];

function GrowthPill({ value }: { value: number }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-1 text-xs font-medium",
        value >= 0 ? "bg-secondary-100 text-secondary-800" : "bg-red-100 text-red-800"
      )}
    >
      {value >= 0 ? "+" : ""}
      {value}% vs prev. 30d
    </span>
  );
}

export default function AdminOverviewPage() {
  const { toast } = useToast();
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadOverview = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    else setRefreshing(true);

    try {
      const response = await apiFetch<OverviewData>("/api/admin/overview");
      setData(response);
    } catch (error) {
      toast("Unable to load overview", error instanceof ApiError ? error.message : "Please try again.", "error");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  return (
    <AdminShell>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">Platform overview</h1>
            <p className="mt-1 text-sm text-slate-500">Track growth, queue health, and operational performance.</p>
          </div>
          <Button variant="outline" onClick={() => void loadOverview(false)} loading={refreshing}>
            Refresh
          </Button>
        </div>

        {loading ? (
          <div className="flex min-h-[280px] items-center justify-center rounded-xl border border-slate-200 bg-white">
            <Spinner className="h-8 w-8" />
          </div>
        ) : data ? (
          <>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <Card>
                <CardHeader>
                  <CardDescription>Total patients</CardDescription>
                  <CardTitle className="text-3xl">{data.totalPatients}</CardTitle>
                </CardHeader>
                <CardContent>
                  <GrowthPill value={data.totalPatientsGrowth} />
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardDescription>Verified doctors</CardDescription>
                  <CardTitle className="text-3xl">{data.verifiedDoctors}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <GrowthPill value={data.verifiedDoctorsGrowth} />
                  <p className="text-sm text-slate-500">{data.activeDoctors} currently online or busy</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardDescription>Total consultations</CardDescription>
                  <CardTitle className="text-3xl">{data.totalConsultations}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <GrowthPill value={data.totalConsultationsGrowth} />
                  <p className="text-sm text-slate-500">{data.completedConsultations} completed • {data.cancelledConsultations} cancelled</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardDescription>Average waiting time</CardDescription>
                  <CardTitle className="text-3xl">{data.avgWaitingMinutes} min</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-slate-500">Across consultations still waiting for assignment</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardDescription>Total revenue</CardDescription>
                  <CardTitle className="text-3xl">{formatCents(data.totalRevenue)}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-slate-500">Paid consultation revenue to date</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardDescription>Total refunds</CardDescription>
                  <CardTitle className="text-3xl">{formatCents(data.totalRefunds)}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-slate-500">Refunds processed across the platform</p>
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-6 xl:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Consultations by day</CardTitle>
                  <CardDescription>Last 14 days of consultation volume.</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.consultationsByDay}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#2563eb" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Consultation methods</CardTitle>
                  <CardDescription>Breakdown of consultations by preferred consult method.</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={data.consultationsByMethod} dataKey="count" nameKey="method" outerRadius={110} label>
                          {data.consultationsByMethod.map((entry, index) => (
                            <Cell key={entry.method} fill={pieColors[index % pieColors.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Consultations by specialty</CardTitle>
                <CardDescription>Top specialties represented in assigned consultations.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-96">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.consultationsBySpecialty} layout="vertical" margin={{ left: 20, right: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
                      <YAxis type="category" dataKey="specialty" width={110} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#0f766e" radius={[0, 8, 8, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </>
        ) : (
          <Card>
            <CardContent className="flex min-h-[220px] flex-col items-center justify-center gap-3 text-center">
              <p className="text-slate-600">Overview data could not be loaded.</p>
              <Button onClick={() => void loadOverview()}>Try again</Button>
            </CardContent>
          </Card>
        )}
      </div>
    </AdminShell>
  );
}
