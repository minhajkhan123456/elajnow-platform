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
import { formatCents, formatDate } from "@/lib/utils";

interface PaymentItem {
  id: string;
  amount: number;
  currency: string;
  status: string;
  method: string | null;
  createdAt: string;
  paidAt: string | null;
  patient: {
    fullName: string;
  };
  refunds: {
    id: string;
    amount: number;
    reason: string | null;
    createdAt: string;
  }[];
  consultation: {
    id: string;
    doctor: {
      fullName: string;
    } | null;
  };
}

export default function AdminPaymentsPage() {
  const { toast } = useToast();
  const [payments, setPayments] = useState<PaymentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [activeRefundId, setActiveRefundId] = useState<string | null>(null);
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [refundForms, setRefundForms] = useState<Record<string, { amount: string; reason: string }>>({});

  const loadPayments = useCallback(async () => {
    setLoading(true);
    try {
      const query = statusFilter === "ALL" ? "" : `?status=${statusFilter}`;
      const response = await apiFetch<PaymentItem[]>(`/api/admin/payments${query}`);
      setPayments(response);
    } catch (error) {
      toast("Unable to load payments", error instanceof ApiError ? error.message : "Please try again.", "error");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, toast]);

  useEffect(() => {
    void loadPayments();
  }, [loadPayments]);

  async function submitRefund(paymentId: string) {
    const form = refundForms[paymentId] || { amount: "", reason: "" };
    const amountCents = Math.round(Number(form.amount) * 100);
    if (!Number.isFinite(amountCents) || amountCents <= 0) {
      toast("Invalid amount", "Enter a positive refund amount in dollars.", "error");
      return;
    }

    setSubmittingId(paymentId);
    try {
      await apiFetch(`/api/admin/payments/${paymentId}/refund`, {
        method: "POST",
        body: { amount: amountCents, reason: form.reason || undefined },
      });
      toast("Refund processed", "The refund has been submitted successfully.", "success");
      setActiveRefundId(null);
      setRefundForms((current) => ({ ...current, [paymentId]: { amount: "", reason: "" } }));
      await loadPayments();
    } catch (error) {
      toast("Unable to process refund", error instanceof ApiError ? error.message : "Please try again.", "error");
    } finally {
      setSubmittingId(null);
    }
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Payments</h1>
          <p className="mt-1 text-sm text-slate-500">Review payment status and process full or partial refunds.</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Filters</CardTitle>
            <CardDescription>Refetch payment records by status.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="max-w-sm">
              <Label>Status</Label>
              <select className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                <option value="ALL">All statuses</option>
                <option value="PENDING">Pending</option>
                <option value="PAID">Paid</option>
                <option value="PARTIALLY_REFUNDED">Partially refunded</option>
                <option value="REFUNDED">Refunded</option>
              </select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Payments</CardTitle>
            <CardDescription>{payments.length} matching payment record(s).</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex min-h-[240px] items-center justify-center">
                <Spinner className="h-8 w-8" />
              </div>
            ) : payments.length === 0 ? (
              <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 text-center">
                <p className="text-lg font-semibold text-slate-900">No payments found.</p>
                <p className="text-sm text-slate-500">Adjust the status filter to broaden the search.</p>
              </div>
            ) : (
              <div className="grid gap-4">
                {payments.map((payment) => {
                  const refundForm = refundForms[payment.id] || { amount: "", reason: "" };
                  const refundable = payment.status === "PAID" || payment.status === "PARTIALLY_REFUNDED";

                  return (
                    <div key={payment.id} className="rounded-xl border border-slate-200 p-4">
                      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-base font-semibold text-slate-900">{formatCents(payment.amount, payment.currency)}</h2>
                            <Badge tone={payment.status === "PAID" ? "success" : payment.status.includes("REFUND") ? "warning" : "default"}>{payment.status.replaceAll("_", " ")}</Badge>
                          </div>
                          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                            <div>
                              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Patient</p>
                              <p className="mt-1 text-sm text-slate-900">{payment.patient.fullName}</p>
                            </div>
                            <div>
                              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Doctor</p>
                              <p className="mt-1 text-sm text-slate-900">{payment.consultation.doctor?.fullName || "Unassigned"}</p>
                            </div>
                            <div>
                              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Method</p>
                              <p className="mt-1 text-sm text-slate-900">{payment.method || "Not recorded"}</p>
                            </div>
                            <div>
                              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Paid</p>
                              <p className="mt-1 text-sm text-slate-900">{payment.paidAt ? formatDate(payment.paidAt) : "Not paid"}</p>
                            </div>
                          </div>
                          <div>
                            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Existing refunds</p>
                            {payment.refunds.length === 0 ? (
                              <p className="mt-1 text-sm text-slate-500">No refunds on this payment.</p>
                            ) : (
                              <div className="mt-2 space-y-2">
                                {payment.refunds.map((refund) => (
                                  <div key={refund.id} className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
                                    {formatCents(refund.amount, payment.currency)} • {refund.reason || "No reason provided"} • {formatDate(refund.createdAt)}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                        {refundable && (
                          <div className="w-full max-w-sm rounded-xl border border-slate-200 p-4 xl:w-80">
                            {activeRefundId === payment.id ? (
                              <div className="space-y-3">
                                <div>
                                  <Label>Refund amount (USD)</Label>
                                  <Input value={refundForm.amount} onChange={(event) => setRefundForms((current) => ({ ...current, [payment.id]: { ...refundForm, amount: event.target.value } }))} placeholder="0.00" />
                                </div>
                                <div>
                                  <Label>Reason</Label>
                                  <Input value={refundForm.reason} onChange={(event) => setRefundForms((current) => ({ ...current, [payment.id]: { ...refundForm, reason: event.target.value } }))} placeholder="Optional reason" />
                                </div>
                                <div className="flex gap-2">
                                  <Button size="sm" loading={submittingId === payment.id} onClick={() => void submitRefund(payment.id)}>
                                    Submit refund
                                  </Button>
                                  <Button size="sm" variant="outline" onClick={() => setActiveRefundId(null)}>
                                    Cancel
                                  </Button>
                                </div>
                              </div>
                            ) : (
                              <Button size="sm" onClick={() => setActiveRefundId(payment.id)}>
                                Refund
                              </Button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminShell>
  );
}
