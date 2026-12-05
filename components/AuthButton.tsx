"use client";

import { useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

export default function AuthButton({ user }: { user: User | null }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");

  if (!supabase) return null; // cloud not configured

  if (user) {
    return (
      <span className="flex items-center gap-2">
        <span className="hidden text-gray-400 sm:inline">{user.email}</span>
        <button className="hover:text-gray-900" onClick={() => supabase!.auth.signOut()}>Sign out</button>
      </span>
    );
  }

  const send = async () => {
    setMsg("Sending…");
    const { error } = await supabase!.auth.signInWithOtp({ email, options: { emailRedirectTo: window.location.origin } });
    setMsg(error ? error.message : "Check your email for the sign-in link.");
  };

  return (
    <span className="relative">
      <button className="font-medium text-emerald-600 hover:text-emerald-700" onClick={() => setOpen(!open)}>Sign in</button>
      {open && (
        <div className="absolute right-0 top-8 z-50 w-72 rounded-lg border bg-white p-4 shadow-lg">
          <p className="mb-2 text-sm text-gray-700">Sign in to save invoices across devices.</p>
          <input type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded border border-gray-300 px-3 py-2 text-sm" />
          <button onClick={send} disabled={!email}
            className="mt-2 w-full rounded bg-emerald-600 py-2 text-sm font-semibold text-white disabled:opacity-50">
            Email me a sign-in link
          </button>
          {msg && <p className="mt-2 text-xs text-gray-500">{msg}</p>}
        </div>
      )}
    </span>
  );
}
