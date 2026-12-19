"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, ShieldCheck } from "lucide-react";
import { useAuth } from "@/components/AuthContext";
import { PasswordInput } from "@/components/PasswordInput";

export default function AdminLoginPage() {
  const router = useRouter();
  const { refresh } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, adminOnly: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Administrator login failed");
      await refresh();
      router.push("/admin");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Administrator login failed"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="border border-[#141414] bg-white p-8 shadow-sm">
        <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.2em] text-[#9A5B3A] uppercase">
          <ShieldCheck className="h-4 w-4" />
          BINAPANI Operations
        </div>
        <h1 className="font-editorial mt-1.5 text-4xl font-medium text-[#141414]">
          Admin Portal Sign In
        </h1>
        <p className="mt-1.5 text-sm text-[#6F6A63]">
          Authorized administrators only. Enter your administrator credentials to
          manage orders, fulfillment, and inventory.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold tracking-wider text-[#6F6A63] uppercase">
              Admin Email / ID
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@binapani.com"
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
            className="flex w-full items-center justify-center gap-2 bg-[#141414] py-3.5 text-xs font-semibold tracking-[0.18em] text-white uppercase hover:bg-[#9A5B3A] disabled:opacity-60"
          >
            <Lock className="h-3.5 w-3.5" />
            {loading ? "Verifying..." : "Sign In to Admin Dashboard"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#6F6A63]">
          Customer account?{" "}
          <Link
            href="/login"
            className="font-semibold text-[#141414] underline underline-offset-4 hover:text-[#9A5B3A]"
          >
            Go to Customer Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
