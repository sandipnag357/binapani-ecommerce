"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, CheckCircle2 } from "lucide-react";

function OAuthAuthorizeContent() {
  const searchParams = useSearchParams();
  const provider =
    searchParams.get("provider") === "github" ? "github" : "google";
  const state = searchParams.get("state") || "";

  const providerLabel = provider === "github" ? "GitHub" : "Google";
  const [name, setName] = useState(
    provider === "github" ? "Sandip Nag" : "Clara Sen"
  );
  const [email, setEmail] = useState(
    provider === "github" ? "sandipnag123456@gmail.com" : "clara@example.com"
  );
  const [submitting, setSubmitting] = useState(false);

  const completeOAuth = (chosenName: string, chosenEmail: string) => {
    setSubmitting(true);
    const qs = new URLSearchParams({
      mode: "sandbox",
      state,
      name: chosenName.trim(),
      email: chosenEmail.trim(),
    });
    window.location.href = `/api/auth/oauth/${provider}/callback?${qs.toString()}`;
  };

  const handleAuthorize = (e: React.FormEvent) => {
    e.preventDefault();
    completeOAuth(name, email);
  };

  const quickAccounts =
    provider === "google"
      ? [
          { name: "Clara Sen", email: "clara@example.com" },
          { name: "Sandip Nag", email: "sandipnag123456@gmail.com" },
        ]
      : [
          { name: "Sandip Nag", email: "sandipnag123456@gmail.com" },
          { name: "Arjun Mehta", email: "arjun@example.com" },
        ];

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="border border-[#E6DFD5] bg-white p-8 shadow-sm">
        <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.2em] text-[#9A5B3A] uppercase">
          <CheckCircle2 className="h-4 w-4" />
          Sign in with {providerLabel}
        </div>
        <h1 className="font-editorial mt-2 text-3xl font-medium text-[#141414]">
          Choose a {providerLabel} Account
        </h1>
        <p className="mt-1.5 text-xs leading-relaxed text-[#6F6A63]">
          Select an account below or enter your {providerLabel} email to sign
          in to <strong>BINAPANI</strong>.
        </p>

        {/* Quick 1-Click Account Cards */}
        <div className="mt-5 space-y-2.5">
          {quickAccounts.map((acc) => (
            <button
              key={acc.email}
              type="button"
              disabled={submitting}
              onClick={() => completeOAuth(acc.name, acc.email)}
              className="flex w-full items-center justify-between border border-[#D4CCC2] bg-[#FAF8F5] px-4 py-3 text-left transition-colors hover:border-[#141414] hover:bg-white disabled:opacity-60"
            >
              <div>
                <p className="text-sm font-semibold text-[#141414]">
                  {acc.name}
                </p>
                <p className="text-xs text-[#6F6A63]">{acc.email}</p>
              </div>
              <ArrowRight className="h-4 w-4 text-[#9A5B3A]" />
            </button>
          ))}
        </div>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#E6DFD5]" />
          <span className="text-[11px] font-medium tracking-[0.14em] text-[#9B958E] uppercase">
            Or Use Another Account
          </span>
          <div className="h-px flex-1 bg-[#E6DFD5]" />
        </div>

        <form onSubmit={handleAuthorize} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold tracking-wider text-[#6F6A63] uppercase">
              Full Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full border border-[#D4CCC2] px-3.5 py-2.5 text-sm focus:border-[#141414] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold tracking-wider text-[#6F6A63] uppercase">
              {providerLabel} Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full border border-[#D4CCC2] px-3.5 py-2.5 text-sm focus:border-[#141414] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-[#141414] py-3.5 text-xs font-semibold tracking-[0.16em] text-white uppercase hover:bg-[#9A5B3A] disabled:opacity-60"
          >
            {submitting
              ? "Signing In..."
              : `Continue with ${providerLabel}`}
          </button>
        </form>

        <p className="mt-4 text-[11px] leading-relaxed text-[#8C857D]">
          For production Google/GitHub consent screens, add{" "}
          <code>
            {provider === "google" ? "GOOGLE_CLIENT_ID" : "GITHUB_CLIENT_ID"}
          </code>{" "}
          and secret in <code>.env.local</code>.
        </p>

        <div className="mt-4 border-t border-[#E6DFD5] pt-4 text-center">
          <Link
            href="/login"
            className="text-xs text-[#6F6A63] underline underline-offset-4 hover:text-[#141414]"
          >
            Cancel &amp; return to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function OAuthAuthorizePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-20 text-center text-sm text-[#6F6A63]">
          Connecting...
        </div>
      }
    >
      <OAuthAuthorizeContent />
    </Suspense>
  );
}
