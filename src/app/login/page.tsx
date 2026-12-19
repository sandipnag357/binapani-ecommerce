"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { useAuth } from "@/components/AuthContext";
import { OAuthButtons } from "@/components/OAuthButtons";
import { PasswordInput } from "@/components/PasswordInput";

const OAUTH_ERRORS: Record<string, string> = {
  unsupported_provider: "Unsupported sign-in provider.",
  oauth_state_mismatch: "OAuth session expired. Please try again.",
  invalid_oauth_email: "A valid email address is required to sign in.",
  oauth_failed: "Could not complete social sign-in. Please check OAuth configuration.",
};

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refresh } = useAuth();

  const oauthErrorKey = searchParams.get("error") || "";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(OAUTH_ERRORS[oauthErrorKey] || "");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Sign in failed");
      await refresh();
      router.push(data.user.role === "admin" ? "/admin" : "/account");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="border border-[#E6DFD5] bg-white p-8">
        <p className="text-xs font-semibold tracking-[0.22em] text-[#9A5B3A] uppercase">
          Client Portal
        </p>
        <h1 className="font-editorial mt-1.5 text-4xl font-medium text-[#141414]">
          Sign In
        </h1>
        <p className="mt-1.5 text-sm text-[#6F6A63]">
          Access your orders, saved addresses, and private client privileges.
        </p>

        {/* Next.js OAuth Providers */}
        <div className="mt-6">
          <OAuthButtons />
        </div>

        <div className="my-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#E6DFD5]" />
          <span className="text-[11px] font-medium tracking-[0.16em] text-[#9B958E] uppercase">
            Or with Email
          </span>
          <div className="h-px flex-1 bg-[#E6DFD5]" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold tracking-wider text-[#6F6A63] uppercase">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5 w-full border border-[#D4CCC2] px-3.5 py-2.5 text-sm focus:border-[#141414] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold tracking-wider text-[#6F6A63] uppercase">
              Password
            </label>
            <PasswordInput value={password} onChange={setPassword} />
          </div>

          {error && (
            <p className="border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#141414] py-3.5 text-xs font-semibold tracking-[0.18em] text-white uppercase hover:bg-[#9A5B3A] disabled:opacity-60"
          >
            {loading ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#6F6A63]">
          New to BINAPANI?{" "}
          <Link
            href="/register"
            className="font-semibold text-[#141414] underline underline-offset-4 hover:text-[#9A5B3A]"
          >
            Create an Account
          </Link>
        </p>

        <div className="mt-6 border-t border-[#E6DFD5] pt-5 text-center">
          <Link
            href="/admin/login"
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.14em] text-[#6F6A63] uppercase hover:text-[#9A5B3A]"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Atelier Administrator Login →
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-20 text-center text-sm text-[#6F6A63]">
          Loading sign-in...
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
