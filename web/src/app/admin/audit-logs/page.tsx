"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/admin-shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { useToast } from "@/components/ui/toast";
import { ApiError, apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/utils";

interface AuditLogItem {
  id: string;
  action: string;
  targetType: string | null;
  targetId: string | null;
  metadata: string | null;
  createdAt: string;
  user: {
    email: string;
    role: string;
  } | null;
}

export default function AdminAuditLogsPage() {
  const { toast } = useToast();
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState("");

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const query = actionFilter.trim() ? `?action=${encodeURIComponent(actionFilter.trim())}` : "";
      const response = await apiFetch<AuditLogItem[]>(`/api/admin/audit-logs${query}`);
      setLogs(response);
    } catch (error) {
      toast("Unable to load audit logs", error instanceof ApiError ? error.message : "Please try again.", "error");
    } finally {
      setLoading(false);
    }
  }, [actionFilter, toast]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Audit logs</h1>
          <p className="mt-1 text-sm text-slate-500">Review recent administrative actions across the platform.</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Filters</CardTitle>
            <CardDescription>Filter logs by action text.</CardDescription>
          </CardHeader>
          <CardContent className="max-w-sm">
            <Label htmlFor="action-filter">Action contains</Label>
            <Input id="action-filter" placeholder="e.g. STATUS or REFUND" value={actionFilter} onChange={(event) => setActionFilter(event.target.value)} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent activity</CardTitle>
            <CardDescription>{logs.length} log entries returned.</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex min-h-[240px] items-center justify-center">
                <Spinner className="h-8 w-8" />
              </div>
            ) : logs.length === 0 ? (
              <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 text-center">
                <p className="text-lg font-semibold text-slate-900">No audit logs found.</p>
                <p className="text-sm text-slate-500">Adjust the action filter to broaden the search.</p>
              </div>
            ) : (
              <div className="grid gap-4">
                {logs.map((log) => (
                  <div key={log.id} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-base font-semibold text-slate-900">{log.action.replaceAll("_", " ")}</h2>
                          {log.user?.role && <Badge tone="info">{log.user.role}</Badge>}
                        </div>
                        <p className="mt-1 text-sm text-slate-500">{log.user?.email || "System action"}</p>
                      </div>
                      <p className="text-xs text-slate-500">{formatDate(log.createdAt)}</p>
                    </div>
                    <div className="mt-4 grid gap-3 md:grid-cols-2">
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Target</p>
                        <p className="mt-1 text-sm text-slate-900">{log.targetType || "—"} {log.targetId ? `• ${log.targetId}` : ""}</p>
                      </div>
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Metadata</p>
                        <p className="mt-1 break-all text-sm text-slate-700">{log.metadata || "No metadata recorded"}</p>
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
