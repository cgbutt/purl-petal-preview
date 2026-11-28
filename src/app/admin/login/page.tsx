"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock, ArrowRight, ShieldCheck, AlertCircle } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        router.push("/admin");
        router.refresh();
      } else {
        setError(data.error || "Authentication failed.");
      }
    } catch {
      setError("Unable to reach authentication service.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-cream flex flex-col justify-center items-center py-16 px-4 sm:px-6">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <Link href="/" className="font-serif text-3xl text-[#8B1E36] font-normal">
            Purl &amp; Petal
          </Link>
          <span className="block text-[11px] uppercase tracking-[0.2em] font-sans text-brand-red font-medium">
            Atelier Management Console
          </span>
        </div>

        <div className="bg-white p-8 rounded-2xl border border-brand-border shadow-sm space-y-6">
          <div className="flex items-center space-x-3 pb-4 border-b border-brand-border">
            <div className="w-9 h-9 rounded-full bg-brand-neutral flex items-center justify-center text-charcoal">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-serif text-lg text-charcoal">Admin Sign In</h2>
              <p className="text-[11px] text-charcoal-muted">Authorized seller access only</p>
            </div>
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-brand-red/30 rounded-lg flex items-center space-x-2 text-brand-red text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs font-sans">
            <div>
              <label className="block text-charcoal font-medium mb-1">
                Admin Password
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your admin password"
                className="w-full px-3.5 py-2.5 border border-brand-border rounded-md bg-white focus:outline-none focus:border-charcoal text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-charcoal hover:bg-brand-red text-cream text-xs uppercase tracking-[0.15em] font-sans font-medium rounded-md transition-colors flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              <span>{loading ? "Authenticating..." : "Sign In to Console"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="pt-2 border-t border-brand-border flex items-center justify-center space-x-2 text-[11px] text-charcoal-muted">
            <ShieldCheck className="w-4 h-4 text-green-700" />
            <span>HTTP-only signed session &bull; Rate limited</span>
          </div>
        </div>
      </div>
    </div>
  );
}
