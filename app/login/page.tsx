"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { supabaseConfigured } from "@/lib/supabase/env";
import { safeNext } from "@/lib/auth/redirect";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [nextPath, setNextPath] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setNextPath(safeNext(params.get("next")));
    if (params.get("error") === "link") {
      setStatus("That sign-in link did not work. Ask for a new one.");
    }
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!supabaseConfigured()) {
      setStatus("Supabase is not configured in this environment.");
      return;
    }
    setStatus("Sending a sign-in link.");
    const supabase = createClient();
    const callback = new URL("/auth/callback", window.location.origin);
    if (nextPath) callback.searchParams.set("next", nextPath);
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: callback.toString(), shouldCreateUser: true },
    });
    setStatus(error ? error.message : "Check your email for the sign-in link.");
  }

  return (
    <div className="mx-auto max-w-[480px] px-5 py-16">
      <Link href="/" className="font-display text-[22px] italic text-ink">
        Aangan
      </Link>
      <h1 className="mt-8 font-display text-[32px] leading-[38px] md:text-[40px] md:leading-[46px]">Sign in with a link.</h1>
      <p className="mt-4 text-ink-2">
        A conversation does not need an account. Email sign-in on this site cannot finish until the sign-in redirect includes this address.
      </p>
      <form onSubmit={onSubmit} className="mt-10">
        <label className="text-[15px] leading-[22px] text-ink-2" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-2 h-12 w-full border-0 border-b border-rule bg-transparent text-ink outline-none"
        />
        <button type="submit" className="mt-8 inline-flex h-12 items-center bg-ink px-5 text-[15px] text-foam">
          Send the link
        </button>
      </form>
      {status ? <p className="mt-6 text-ink-2">{status}</p> : null}
      <p className="mt-10">
        <Link href="/" className="inline-flex min-h-12 items-center text-ink">
          Back to Aangan
        </Link>
      </p>
    </div>
  );
}
