"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { resendVerificationAction } from "@/actions/auth";

export function LoginForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);

  async function signInWith(email: FormDataEntryValue | null, password: FormDataEntryValue | null) {
    setError(null);
    setUnverifiedEmail(null);
    setLoading(true);
    const res = await signIn("credentials", { email, password, redirect: false });
    setLoading(false);
    if (res?.error) {
      if (res.code === "email_not_verified") {
        setUnverifiedEmail(typeof email === "string" ? email : null);
        setError("Please verify your email before signing in — we just sent you a new link.");
      } else {
        setError("Invalid email or password.");
      }
      return;
    }
    toast.success("Welcome back!");
    router.push("/dashboard");
    router.refresh();
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    await signInWith(form.get("email"), form.get("password"));
  }

  async function resend() {
    if (!unverifiedEmail) return;
    const res = await resendVerificationAction(unverifiedEmail);
    if (res.success) toast.success("Verification email sent.");
    else toast.error(res.message ?? "Couldn't send email.");
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" placeholder="you@example.com" required autoComplete="email" />
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="password">Password</Label>
          <Link href="/forgot-password" className="text-xs text-primary hover:underline">
            Forgot password?
          </Link>
        </div>
        <Input id="password" name="password" type="password" placeholder="••••••••" required autoComplete="current-password" />
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {unverifiedEmail && (
        <button type="button" onClick={resend} className="text-sm text-primary hover:underline">
          Resend verification email
        </button>
      )}
      <Button type="submit" className="w-full" disabled={loading}>
        {loading && <Loader2 className="h-4 w-4 animate-spin" />}
        Sign in
      </Button>
      <Button
        type="button"
        variant="outline"
        className="w-full"
        disabled={loading}
        onClick={() => signInWith("demo@pennypilot.app", "Demo1234!")}
      >
        Try the demo account
      </Button>
    </form>
  );
}
