"use client";

import type { ReactNode } from "react";
import Link from "next/link";

export interface AuthFeatureBullet {
  icon: ReactNode;
  title: string;
  description: string;
}

export interface AuthSplitShellProps {
  badge: string;
  headline: string;
  subtitle: string;
  bullets: AuthFeatureBullet[];
  alternatePrompt: string;
  alternateLabel: string;
  alternateHref: string;
  cardTitle: string;
  cardSubtitle: string;
  children: ReactNode;
}

export function AuthSplitShell({
  badge,
  headline,
  subtitle,
  bullets,
  alternatePrompt,
  alternateLabel,
  alternateHref,
  cardTitle,
  cardSubtitle,
  children,
}: AuthSplitShellProps) {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-16">
      <div className="grid items-stretch gap-8 lg:grid-cols-12">
        {/* Left Story / Value Column */}
        <section className="relative flex flex-col justify-between overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[#121521] via-[#0d1018] to-[#090b10] p-7 shadow-2xl sm:p-10 lg:col-span-7">
          <div className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-orange-500/15 blur-3xl" />
          <div className="pointer-events-none absolute -right-20 -bottom-20 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl" />

          <div className="relative space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-3.5 py-1 text-xs font-semibold tracking-wide text-orange-300">
              <span className="h-1.5 w-1.5 rounded-full bg-orange-400" />
              {badge}
            </span>

            <div className="space-y-3">
              <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                {headline}
              </h1>
              <p className="max-w-xl text-sm leading-relaxed text-slate-400 sm:text-base">
                {subtitle}
              </p>
            </div>

            <div className="grid gap-4 pt-2 sm:grid-cols-1">
              {bullets.map((item) => (
                <div
                  key={item.title}
                  className="flex items-start gap-3.5 rounded-2xl border border-white/[0.06] bg-white/[0.025] p-4"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-orange-500/25 bg-orange-500/10 text-orange-400">
                    {item.icon}
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      {item.title}
                    </h3>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                      {item.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="relative mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-5 text-xs text-slate-400">
            <span>{alternatePrompt}</span>
            <Link
              href={alternateHref}
              className="font-semibold text-orange-400 transition hover:text-orange-300"
            >
              {alternateLabel} →
            </Link>
          </div>
        </section>

        {/* Right Action Card */}
        <section className="flex flex-col justify-center rounded-3xl border border-white/[0.09] bg-[#0f1117]/95 p-7 shadow-2xl sm:p-9 lg:col-span-5">
          <div className="space-y-2">
            <h2 className="font-display text-2xl font-bold text-white">
              {cardTitle}
            </h2>
            <p className="text-sm text-slate-400">{cardSubtitle}</p>
          </div>

          <div className="mt-7">{children}</div>
        </section>
      </div>
    </main>
  );
}
