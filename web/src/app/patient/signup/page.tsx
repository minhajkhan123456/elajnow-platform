"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/components/ui/toast";
import { ApiError } from "@/lib/api";

export default function PatientSignupPage() {
  const { signupPatient, loginWithGoogle } = useAuth();
  const router = useRouter();
  const { toast } = useToast();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await signupPatient(email, password, fullName);
      router.push("/patient/dashboard");
    } catch (err) {
      toast("Sign up failed", err instanceof ApiError ? err.message : "Something went wrong", "error");
    } finally {
      setLoading(false);
    }
  }

  // Demo-only Google sign-in stub: a full OAuth redirect flow requires a configured
  // Google Client ID (NEXT_PUBLIC_GOOGLE_CLIENT_ID). Until configured, this simulates
  // the flow using the entered details so the end-to-end account creation still works.
  async function onGoogleSignup() {
    if (!email || !fullName) {
      toast("Enter your name and email first", "We use these to link your Google account in this demo.", "error");
      return;
    }
    setGoogleLoading(true);
    try {
      await loginWithGoogle(email, fullName, `demo-google-${email}`);
      router.push("/patient/dashboard");
    } catch (err) {
      toast("Google sign up failed", err instanceof ApiError ? err.message : "Something went wrong", "error");
    } finally {
      setGoogleLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">Create your account</h1>
        <p className="mt-1 text-sm text-slate-500">Get matched with a doctor in minutes.</p>
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <Label htmlFor="fullName">Full name</Label>
            <Input id="fullName" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              minLength={8}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <Button type="submit" className="w-full" loading={loading}>
            Sign up
          </Button>
        </form>
        <div className="my-4 flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-200" />
          <span className="text-xs text-slate-400">OR</span>
          <div className="h-px flex-1 bg-slate-200" />
        </div>
        <Button variant="outline" className="w-full" loading={googleLoading} onClick={onGoogleSignup} type="button">
          Continue with Google
        </Button>
        <p className="mt-6 text-center text-sm text-slate-500">
          Already have an account?{" "}
          <Link href="/patient/login" className="font-medium text-primary-600 hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
