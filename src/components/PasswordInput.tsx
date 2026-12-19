"use client";

import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

interface PasswordInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  minLength?: number;
  id?: string;
}

export function PasswordInput({
  value,
  onChange,
  placeholder = "••••••••",
  required = true,
  minLength,
  id,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative mt-1.5">
      <input
        id={id}
        type={visible ? "text" : "password"}
        required={required}
        minLength={minLength}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full border border-[#D4CCC2] py-2.5 pr-16 pl-3.5 text-sm focus:border-[#141414] focus:outline-none"
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute inset-y-0 right-0 flex items-center gap-1 px-3 text-[11px] font-semibold tracking-wider text-[#6F6A63] uppercase hover:text-[#141414]"
      >
        {visible ? (
          <>
            <EyeOff className="h-3.5 w-3.5" /> Hide
          </>
        ) : (
          <>
            <Eye className="h-3.5 w-3.5" /> Show
          </>
        )}
      </button>
    </div>
  );
}
