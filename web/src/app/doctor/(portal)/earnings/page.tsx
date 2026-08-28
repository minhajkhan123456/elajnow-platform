"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { apiFetch } from "@/lib/api";
import { formatCents, formatDate } from "@/lib/utils";
import { DoctorPageHeader, EmptyState, LoadingBlock } from "../../doctor-shared";
import type { EarningsSummary } from "../../types";
import { getErrorMessage } from "../../utils";

export default function DoctorEarningsPage() {
  const { toast } = useToast();
  const [earnings, setEarnings] = useState<EarningsSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadEarnings() {
      try {
        const response = await apiFetch<EarningsSummary>("/api/doctors/earnings");
        setEarnings(response);
      } catch (error) {
        toast("Unable to load earnings", getErrorMessage(error), "error");
      } finally {
        setLoading(false);
      }
    }

    void loadEarnings();
  }, [toast]);

  if (loading) return <LoadingBlock label="Loading earnings summary..." />;
  if (!earnings) return <LoadingBlock label="Earnings data is unavailable." />;

  return (
    <div className="space-y-6">
      <DoctorPageHeader
        title="Earnings"
        description="Track your consultation completion totals, current payouts, and payout history from the platform."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <SummaryCard
          title="This month"
          description={`${earnings.thisMonth.completed} completed consultations`}
          gross={earnings.thisMonth.gross}
          net={earnings.thisMonth.net}
        />
        <SummaryCard
          title="All time"
          description={`${earnings.allTime.completed} completed consultations`}
          gross={earnings.allTime.gross}
          net={earnings.allTime.net}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <InfoCard title="Pending payout" value={formatCents(earnings.pendingPayout)} />
        <InfoCard title="Paid payout" value={formatCents(earnings.paidPayout)} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Payout history</CardTitle>
          <CardDescription>Recent payout records generated for your doctor account.</CardDescription>
        </CardHeader>
        <CardContent>
          {earnings.payouts.length === 0 ? (
            <EmptyState title="No payouts yet" description="Completed consultations will contribute to future payout records once processed by the platform." />
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-3 pr-4 font-medium">Created</th>
                    <th className="py-3 pr-4 font-medium">Amount</th>
                    <th className="py-3 pr-4 font-medium">Status</th>
                    <th className="py-3 font-medium">Paid at</th>
                  </tr>
                </thead>
                <tbody>
                  {earnings.payouts.map((payout) => (
                    <tr key={payout.id} className="border-b border-slate-100 last:border-b-0">
                      <td className="py-3 pr-4 text-slate-700">{formatDate(payout.createdAt)}</td>
                      <td className="py-3 pr-4 font-medium text-slate-900">{formatCents(payout.amount)}</td>
                      <td className="py-3 pr-4">
                        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${payout.status === "PAID" ? "bg-secondary-100 text-secondary-800" : "bg-amber-100 text-amber-800"}`}>
                          {payout.status}
                        </span>
                      </td>
                      <td className="py-3 text-slate-700">{payout.paidAt ? formatDate(payout.paidAt) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function SummaryCard({ title, description, gross, net }: { title: string; description: string; gross: number; net: number }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2">
        <InfoCard title="Gross" value={formatCents(gross)} compact />
        <InfoCard title="Net" value={formatCents(net)} compact />
      </CardContent>
    </Card>
  );
}

function InfoCard({ title, value, compact = false }: { title: string; value: string; compact?: boolean }) {
  return (
    <div className={`rounded-xl border border-slate-200 bg-slate-50 ${compact ? "p-4" : "p-5"}`}>
      <p className="text-sm text-slate-500">{title}</p>
      <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
    </div>
  );
}
