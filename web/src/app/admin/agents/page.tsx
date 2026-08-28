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

interface AgentItem {
  id: string;
  fullName: string;
  team: string | null;
  region: string | null;
  createdAt: string;
  user: {
    email: string;
    status: "ACTIVE" | "SUSPENDED";
  };
}

interface AgentDraft {
  fullName: string;
  team: string;
  region: string;
}

export default function AdminAgentsPage() {
  const { toast } = useToast();
  const [agents, setAgents] = useState<AgentItem[]>([]);
  const [drafts, setDrafts] = useState<Record<string, AgentDraft>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [statusId, setStatusId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ email: "", password: "", fullName: "", team: "", region: "" });

  const loadAgents = useCallback(async () => {
    setLoading(true);
    try {
      const response = await apiFetch<AgentItem[]>("/api/admin/agents");
      setAgents(response);
      setDrafts(
        Object.fromEntries(
          response.map((agent) => [agent.id, { fullName: agent.fullName, team: agent.team || "", region: agent.region || "" }])
        )
      );
    } catch (error) {
      toast("Unable to load agents", error instanceof ApiError ? error.message : "Please try again.", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadAgents();
  }, [loadAgents]);

  async function createAgent() {
    setCreating(true);
    try {
      await apiFetch("/api/admin/agents", { method: "POST", body: form });
      setForm({ email: "", password: "", fullName: "", team: "", region: "" });
      toast("Agent created", "The new care coordinator account is ready.", "success");
      await loadAgents();
    } catch (error) {
      toast("Unable to create agent", error instanceof ApiError ? error.message : "Please try again.", "error");
    } finally {
      setCreating(false);
    }
  }

  async function saveAgent(id: string) {
    const draft = drafts[id];
    if (!draft) return;
    setSavingId(id);
    try {
      await apiFetch(`/api/admin/agents/${id}`, { method: "PATCH", body: draft });
      toast("Agent updated", "Profile changes have been saved.", "success");
      await loadAgents();
    } catch (error) {
      toast("Unable to update agent", error instanceof ApiError ? error.message : "Please try again.", "error");
    } finally {
      setSavingId(null);
    }
  }

  async function updateStatus(id: string, status: AgentItem["user"]["status"]) {
    setStatusId(id);
    try {
      await apiFetch(`/api/admin/agents/${id}/status`, { method: "PATCH", body: { status } });
      toast("Agent updated", `Agent status changed to ${status}.`, "success");
      await loadAgents();
    } catch (error) {
      toast("Unable to update agent", error instanceof ApiError ? error.message : "Please try again.", "error");
    } finally {
      setStatusId(null);
    }
  }

  return (
    <AdminShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Agent management</h1>
          <p className="mt-1 text-sm text-slate-500">Create new care coordinator accounts and update team assignments.</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Create agent</CardTitle>
            <CardDescription>Add a new care coordinator account.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
            <div>
              <Label htmlFor="agent-email">Email</Label>
              <Input id="agent-email" type="email" value={form.email} onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} />
            </div>
            <div>
              <Label htmlFor="agent-password">Password</Label>
              <Input id="agent-password" type="password" value={form.password} onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))} />
            </div>
            <div>
              <Label htmlFor="agent-name">Full name</Label>
              <Input id="agent-name" value={form.fullName} onChange={(event) => setForm((current) => ({ ...current, fullName: event.target.value }))} />
            </div>
            <div>
              <Label htmlFor="agent-team">Team</Label>
              <Input id="agent-team" value={form.team} onChange={(event) => setForm((current) => ({ ...current, team: event.target.value }))} />
            </div>
            <div>
              <Label htmlFor="agent-region">Region</Label>
              <Input id="agent-region" value={form.region} onChange={(event) => setForm((current) => ({ ...current, region: event.target.value }))} />
            </div>
            <div className="md:col-span-2 xl:col-span-5">
              <Button loading={creating} onClick={() => void createAgent()}>
                Create agent
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Agents</CardTitle>
            <CardDescription>{agents.length} care coordinator record(s).</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex min-h-[240px] items-center justify-center">
                <Spinner className="h-8 w-8" />
              </div>
            ) : agents.length === 0 ? (
              <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 text-center">
                <p className="text-lg font-semibold text-slate-900">No agents found.</p>
                <p className="text-sm text-slate-500">Create an agent above to get started.</p>
              </div>
            ) : (
              <div className="grid gap-4">
                {agents.map((agent) => {
                  const draft = drafts[agent.id];
                  return (
                    <div key={agent.id} className="rounded-xl border border-slate-200 p-4">
                      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                        <div className="flex-1 space-y-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h2 className="text-base font-semibold text-slate-900">{agent.fullName}</h2>
                              <Badge tone={agent.user.status === "ACTIVE" ? "success" : "danger"}>{agent.user.status}</Badge>
                            </div>
                            <p className="mt-1 text-sm text-slate-500">{agent.user.email}</p>
                          </div>
                          {draft && (
                            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                              <div>
                                <Label>Full name</Label>
                                <Input value={draft.fullName} onChange={(event) => setDrafts((current) => ({ ...current, [agent.id]: { ...draft, fullName: event.target.value } }))} />
                              </div>
                              <div>
                                <Label>Team</Label>
                                <Input value={draft.team} onChange={(event) => setDrafts((current) => ({ ...current, [agent.id]: { ...draft, team: event.target.value } }))} />
                              </div>
                              <div>
                                <Label>Region</Label>
                                <Input value={draft.region} onChange={(event) => setDrafts((current) => ({ ...current, [agent.id]: { ...draft, region: event.target.value } }))} />
                              </div>
                            </div>
                          )}
                          <p className="text-xs text-slate-500">Created {formatDate(agent.createdAt)}</p>
                        </div>
                        <div className="flex flex-wrap gap-2 xl:max-w-xs xl:justify-end">
                          <Button size="sm" variant="outline" loading={savingId == agent.id} onClick={() => void saveAgent(agent.id)}>
                            Save changes
                          </Button>
                          <Button
                            size="sm"
                            variant={agent.user.status === "ACTIVE" ? "danger" : "primary"}
                            loading={statusId === agent.id}
                            onClick={() => void updateStatus(agent.id, agent.user.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE")}
                          >
                            {agent.user.status === "ACTIVE" ? "Suspend" : "Reactivate"}
                          </Button>
                        </div>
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
