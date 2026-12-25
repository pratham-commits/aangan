"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { safeNext } from "@/lib/auth/redirect";

export default function AuthCallbackPage() {
  const [status, setStatus] = useState("Finishing sign-in.");

  useEffect(() => {
    let cancelled = false;
    async function finish() {
      const supabase = createClient();
      const params = new URLSearchParams(window.location.search);
      const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      const code = params.get("code");
      const access = hash.get("access_token");
      const refresh = hash.get("refresh_token");
      try {
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
        } else if (access && refresh) {
          const { error } = await supabase.auth.setSession({ access_token: access, refresh_token: refresh });
          if (error) throw error;
        } else {
          const { data } = await supabase.auth.getSession();
          if (!data.session) throw new Error("missing session");
        }
        const next = safeNext(params.get("next"));
        const res = await fetch("/api/auth/settle", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ next }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error("settle failed");
        if (!cancelled) window.location.replace(data.path || "/new");
      } catch {
        if (!cancelled) window.location.replace("/login?error=link");
      }
    }
    finish().catch(() => setStatus("That sign-in link did not work."));
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="mx-auto max-w-[480px] px-6 py-16">
      <p className="label-strip">Sign in</p>
      <h1 className="mt-4 font-display text-[40px]">{status}</h1>
    </div>
  );
}
