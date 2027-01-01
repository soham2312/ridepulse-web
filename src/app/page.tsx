"use client";

import { useEffect, useState } from "react";

interface HealthResponse {
  status: string;
  service: string;
  database: string;
  timestamp: string;
  dbError?: string;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

export default function HomePage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const checkHealth = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/api/health`, { cache: "no-store" });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data: HealthResponse = await res.json();
      setHealth(data);
    } catch (err) {
      setHealth(null);
      setError(err instanceof Error ? err.message : "Failed to reach backend");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkHealth();
  }, []);

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-6 py-16">
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-8 shadow-xl">
        <span className="inline-block rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
          RidePulse • First Cut Setup
        </span>

        <h1 className="mt-4 text-3xl font-bold tracking-tight text-white">
          RidePulse Web + Spring Boot API
        </h1>
        <p className="mt-2 text-sm text-zinc-400">
          Connected to backend at <code className="text-zinc-200">{API_URL}</code>
        </p>

        <div className="mt-6 rounded-xl border border-zinc-800 bg-zinc-950 p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-zinc-200">Backend Health Check</h2>
            <button
              onClick={checkHealth}
              className="rounded-lg bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-700"
            >
              Refresh
            </button>
          </div>

          {loading ? (
            <p className="mt-3 text-sm text-zinc-400">Checking Spring Boot API...</p>
          ) : error ? (
            <p className="mt-3 text-sm text-rose-400">
              Backend unreachable ({error}). Make sure <code>ridepulse-api</code> is running and{" "}
              <code>NEXT_PUBLIC_API_URL</code> is set.
            </p>
          ) : health ? (
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-zinc-500">Service</dt>
                <dd className="font-medium text-zinc-100">{health.service}</dd>
              </div>
              <div>
                <dt className="text-zinc-500">API Status</dt>
                <dd className="font-medium text-emerald-400">{health.status}</dd>
              </div>
              <div>
                <dt className="text-zinc-500">Supabase DB</dt>
                <dd
                  className={`font-medium ${
                    health.database === "connected" ? "text-emerald-400" : "text-amber-400"
                  }`}
                >
                  {health.database}
                </dd>
              </div>
              <div>
                <dt className="text-zinc-500">Checked At</dt>
                <dd className="font-mono text-xs text-zinc-300">{health.timestamp}</dd>
              </div>
            </dl>
          ) : null}
        </div>
      </div>
    </main>
  );
}
