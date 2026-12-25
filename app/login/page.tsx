"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { supabaseConfigured } from "@/lib/supabase/env";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!supabaseConfigured()) {
      setStatus("Supabase is not configured in this environment.");
      return;
    }
    setStatus("Sending a sign-in link.");
    const supabase = createClient();
    const redirect = `${window.location.origin}/auth/callback`;
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: redirect },
    });
    setStatus(error ? error.message : "Check your email for the sign-in link.");
  }

  return (
    <div className="mx-auto max-w-[480px] px-6 py-16">
      <p className="label-strip">Sign in</p>
      <h1 className="mt-4 font-display text-[40px]">A link, not a password.</h1>
      <form onSubmit={onSubmit} className="mt-10">
        <label className="label-strip" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-2 h-12 w-full border-0 border-b border-rule-2 bg-transparent text-ink outline-none focus:border-b-2 focus:border-ink"
        />
        <button
          type="submit"
          className="mt-8 inline-flex h-12 items-center bg-ink px-5 text-[15px] font-medium text-paper"
        >
          Send the link
        </button>
      </form>
      {status ? <p className="mt-6 text-ink-2">{status}</p> : null}
      <p className="mt-10">
        <Link href="/" className="text-indigo underline-offset-4 hover:underline">
          Back to Aangan
        </Link>
      </p>
    </div>
  );
}
