"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, UserPlus } from "lucide-react";

export default function AdminJoinPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/crm/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Failed to submit request");
      }
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-t-surface text-t-ink flex flex-col justify-between p-5 sm:p-8">
      <div className="mx-auto w-full max-w-md flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-full border border-t-border bg-t-card px-4 py-2 text-xs font-semibold text-t-ink transition hover:border-t-accent"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Website
        </Link>
        <Link
          href="/admin/login"
          className="text-xs font-semibold text-t-accent hover:underline"
        >
          Already have access? Sign In →
        </Link>
      </div>

      <div className="mx-auto w-full max-w-md rounded-[2.25rem] border border-t-border bg-t-card p-8 sm:p-10 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="relative h-14 w-[84px] shrink-0 overflow-hidden rounded-xl border border-t-border/60 bg-black">
            <Image
              src="/images/logo.png"
              alt="Mahalaxmi Visuals Private Limited"
              fill
              unoptimized
              className="object-contain p-0.5"
              sizes="84px"
            />
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-t-accent-soft px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-t-accent">
            <UserPlus className="h-3 w-3" />
            Team Invite
          </span>
        </div>

        {submitted ? (
          <div className="mt-7 space-y-4">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h1 className="font-display text-xl font-bold text-t-ink">
              Join Request Sent!
            </h1>
            <p className="text-xs leading-relaxed text-t-muted">
              Your request for <strong className="text-t-ink">{email}</strong> has
              been submitted. Once an active team member accepts your request in the
              CRM, you can sign in using your email and password.
            </p>
            <Link
              href="/admin/login"
              className="inline-flex w-full items-center justify-center rounded-full bg-t-accent px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-t-accent-fg transition hover:bg-t-accent-hover"
            >
              Go to Sign In
            </Link>
          </div>
        ) : (
          <>
            <div className="mt-6">
              <h1 className="font-display text-2xl font-bold text-t-ink">
                Request CRM Access
              </h1>
              <p className="mt-1.5 text-xs text-t-muted">
                Enter your name, email, and a password. An existing team member will
                approve your access.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block font-mono text-[11px] font-bold uppercase tracking-wider text-t-muted mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Rahul Sharma"
                  className="w-full rounded-2xl border border-t-border bg-t-surface/70 px-4 py-3 text-sm text-t-ink outline-none transition focus:border-t-accent focus:bg-t-card"
                />
              </div>

              <div>
                <label className="block font-mono text-[11px] font-bold uppercase tracking-wider text-t-muted mb-1.5">
                  Work Email *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="rahul@mahalaxmi.com"
                  className="w-full rounded-2xl border border-t-border bg-t-surface/70 px-4 py-3 text-sm text-t-ink outline-none transition focus:border-t-accent focus:bg-t-card"
                />
              </div>

              <div>
                <label className="block font-mono text-[11px] font-bold uppercase tracking-wider text-t-muted mb-1.5">
                  Create Password *
                </label>
                <input
                  type="password"
                  required
                  minLength={4}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 4 characters"
                  className="w-full rounded-2xl border border-t-border bg-t-surface/70 px-4 py-3 text-sm text-t-ink outline-none transition focus:border-t-accent focus:bg-t-card"
                />
              </div>

              {error && (
                <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-600">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-t-accent px-6 py-4 text-xs font-semibold uppercase tracking-wider text-t-accent-fg shadow-lg transition hover:bg-t-accent-hover disabled:opacity-60 cursor-pointer"
              >
                {loading ? "Submitting..." : "Request to Join CRM"}
              </button>
            </form>
          </>
        )}
      </div>

      <p className="text-center font-mono text-[11px] text-t-muted">
        Mahalaxmi LED Video Walls • Team Access Portal
      </p>
    </div>
  );
}
