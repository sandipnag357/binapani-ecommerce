"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  Check,
  Copy,
  ExternalLink,
  QrCode,
  ShieldCheck,
  Timer,
  X,
} from "lucide-react";
import { formatExactPrice } from "@/lib/format";

export interface UpiQrSession {
  paymentIntentId: string;
  txnRef: string;
  merchantVpa: string;
  merchantName: string;
  amountInr: string;
  upiUri: string;
  expiresInSeconds: number;
}

interface UpiQrModalProps {
  session: UpiQrSession;
  totalCents: number;
  verifying: boolean;
  error: string;
  onConfirmPaid: (utrNumber: string) => void;
  onCancel: () => void;
}

export function UpiQrModal({
  session,
  totalCents,
  verifying,
  error,
  onConfirmPaid,
  onCancel,
}: UpiQrModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [secondsLeft, setSecondsLeft] = useState(session.expiresInSeconds);
  const [copied, setCopied] = useState(false);
  const [utrNumber, setUtrNumber] = useState("");

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(session.upiUri, {
      width: 260,
      margin: 2,
      color: { dark: "#141414", light: "#FFFFFF" },
    }).then((url) => {
      if (active) setQrDataUrl(url);
    });
    return () => {
      active = false;
    };
  }, [session.upiUri]);

  useEffect(() => {
    setSecondsLeft(session.expiresInSeconds);
    const id = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [session.expiresInSeconds, session.paymentIntentId]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  const handleCopyVpa = async () => {
    try {
      await navigator.clipboard.writeText(session.merchantVpa);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="relative w-full max-w-md border border-[#D4CCC2] bg-[#FAF8F5] p-6 shadow-2xl sm:p-7">
        <button
          type="button"
          onClick={onCancel}
          disabled={verifying}
          aria-label="Close UPI QR scanner"
          className="absolute top-4 right-4 p-1 text-[#6F6A63] hover:text-[#141414]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.18em] text-[#9A5B3A] uppercase">
          <QrCode className="h-4 w-4" />
          BINAPANI UPI QR Scanner
        </div>

        <h3 className="font-editorial mt-1 text-3xl font-medium text-[#141414]">
          Scan to Pay
        </h3>
        <p className="mt-1 text-xs text-[#6F6A63]">
          Scan with Google Pay, PhonePe, Paytm, or BHIM. Your order will be
          placed only after payment confirmation.
        </p>

        {/* Amount & Timer Bar */}
        <div className="mt-4 flex items-center justify-between border border-[#E6DFD5] bg-white px-4 py-3">
          <div>
            <p className="text-[11px] text-[#6F6A63] uppercase">Amount Payable</p>
            <p className="text-base font-semibold text-[#141414]">
              {formatExactPrice(totalCents)}
            </p>
          </div>
          <div className="flex items-center gap-1.5 rounded bg-[#FAF8F5] px-2.5 py-1 text-xs font-semibold text-[#9A5B3A]">
            <Timer className="h-3.5 w-3.5" />
            {mins}:{secs}
          </div>
        </div>

        {/* QR Code Display */}
        <div className="mt-4 flex flex-col items-center border border-[#E6DFD5] bg-white p-5">
          {qrDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={qrDataUrl}
              alt="BINAPANI UPI Payment QR Code"
              width={220}
              height={220}
              className="h-[220px] w-[220px] border border-[#EAE4DC]"
            />
          ) : (
            <div className="flex h-[220px] w-[220px] items-center justify-center bg-[#FAF8F5] text-xs text-[#6F6A63]">
              Generating QR...
            </div>
          )}

          <div className="mt-3 flex items-center gap-2 text-xs">
            <span className="font-medium text-[#141414]">
              {session.merchantVpa}
            </span>
            <button
              type="button"
              onClick={handleCopyVpa}
              className="inline-flex items-center gap-1 border border-[#D4CCC2] px-2 py-0.5 text-[11px] hover:border-[#141414]"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-emerald-700" /> Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" /> Copy
                </>
              )}
            </button>
          </div>

          <a
            href={session.upiUri}
            className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#9A5B3A] underline underline-offset-4 hover:text-[#141414]"
          >
            Open directly in UPI App <ExternalLink className="h-3 w-3" />
          </a>
        </div>

        {/* Optional UTR Reference */}
        <div className="mt-4">
          <label className="block text-[11px] font-semibold tracking-wider text-[#6F6A63] uppercase">
            UPI Reference / UTR (Optional)
          </label>
          <input
            type="text"
            value={utrNumber}
            onChange={(e) => setUtrNumber(e.target.value)}
            placeholder="e.g. 434912889012"
            className="mt-1 w-full border border-[#D4CCC2] bg-white px-3 py-2 text-xs focus:border-[#141414] focus:outline-none"
          />
        </div>

        {error && (
          <p className="mt-3 border border-red-200 bg-red-50 p-2.5 text-xs text-red-700">
            {error}
          </p>
        )}

        <div className="mt-5 space-y-2">
          <button
            type="button"
            disabled={verifying || secondsLeft === 0}
            onClick={() => onConfirmPaid(utrNumber)}
            className="flex w-full items-center justify-center gap-2 bg-[#141414] py-3.5 text-xs font-semibold tracking-[0.16em] text-white uppercase transition-colors hover:bg-[#9A5B3A] disabled:opacity-50"
          >
            <ShieldCheck className="h-4 w-4" />
            {verifying
              ? "Verifying UPI Payment..."
              : secondsLeft === 0
              ? "QR Expired — Close & Regenerate"
              : "I Have Paid · Verify & Place Order"}
          </button>
          <button
            type="button"
            disabled={verifying}
            onClick={onCancel}
            className="w-full border border-[#D4CCC2] bg-white py-2.5 text-xs font-medium tracking-wider text-[#6F6A63] uppercase hover:border-[#141414] hover:text-[#141414]"
          >
            Cancel &amp; Change Payment Method
          </button>
        </div>
      </div>
    </div>
  );
}
