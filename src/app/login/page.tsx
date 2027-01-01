"use client";

import { Compass, Flame, ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { AuthSplitShell } from "@/components/auth/AuthSplitShell";
import { GoogleAuthButton } from "@/components/auth/GoogleAuthButton";
import { useAuthSession } from "@/hooks/useAuthSession";

export default function LoginPage() {
  const router = useRouter();
  const { rider, isHydrated, isAuthenticating, handleGoogleTokens } =
    useAuthSession();

  useEffect(() => {
    if (isHydrated && rider) {
      router.replace("/");
    }
  }, [isHydrated, rider, router]);

  return (
    <AuthSplitShell
      badge="Returning Riders • Log In"
      headline="Welcome back to the pack."
      subtitle="Sign in with Google to jump straight into ongoing expeditions, upcoming weekend runs, and routes matched to your saved Ride DNA."
      bullets={[
        {
          icon: <Flame className="h-5 w-5" />,
          title: "Instant Trips Dashboard",
          description:
            "Land directly on the Home feed with Ongoing, Upcoming, and Completed pack rides.",
        },
        {
          icon: <Sparkles className="h-5 w-5" />,
          title: "Synced Two-Level Ride DNA",
          description:
            "Your saved terrain, distance, pace, and custom tags automatically highlight matching routes.",
        },
        {
          icon: <ShieldCheck className="h-5 w-5" />,
          title: "Zero Passwords Stored",
          description:
            "Verified directly with Google OAuth — fast, secure, and clutter-free.",
        },
      ]}
      alternatePrompt="Riding with RidePulse for the first time?"
      alternateLabel="Create a new rider account"
      alternateHref="/signup"
      cardTitle="Rider Log In"
      cardSubtitle="Use your Google account to open your RidePulse session."
    >
      <div className="space-y-6">
        <GoogleAuthButton
          mode="login"
          isLoading={isAuthenticating}
          onSuccess={(tokens) => void handleGoogleTokens(tokens, "login")}
        />

        <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 text-xs leading-relaxed text-slate-400">
          <div className="flex items-center gap-2 font-semibold text-slate-200">
            <Compass className="h-4 w-4 text-orange-400" />
            <span>How Login Routing Works</span>
          </div>
          <p className="mt-1.5">
            Existing riders go straight to the{" "}
            <strong className="text-white">Trips Home</strong> feed. If you
            haven&apos;t created a profile yet, we&apos;ll guide you smoothly to set up
            your handle, avatar, and Ride DNA.
          </p>
        </div>

        <p className="text-center text-xs text-slate-500">
          Just looking around?{" "}
          <Link
            href="/"
            className="font-medium text-slate-300 underline-offset-4 hover:underline"
          >
            Browse trips in read-only mode
          </Link>
        </p>
      </div>
    </AuthSplitShell>
  );
}
