"use client";

import { Bike, Camera, Check, Eye, Sliders } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { AuthSplitShell } from "@/components/auth/AuthSplitShell";
import { GoogleAuthButton } from "@/components/auth/GoogleAuthButton";
import { useAuthSession } from "@/hooks/useAuthSession";

export default function SignupPage() {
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
      badge="New Riders • Sign Up"
      headline="Claim your handle. Build your Ride DNA."
      subtitle="Verify once with Google, customize your rider avatar & motorcycle, and pick your two-level riding preferences. Your database account is created only when you finish your profile."
      bullets={[
        {
          icon: <Camera className="h-5 w-5" />,
          title: "1. Custom Avatar & Handle",
          description:
            "Keep your Google photo, upload your own helmet shot, or pick a RidePulse emblem.",
        },
        {
          icon: <Bike className="h-5 w-5" />,
          title: "2. Register Your Machine",
          description:
            "Add your motorcycle so pack leaders and fellow riders know what you ride.",
        },
        {
          icon: <Sliders className="h-5 w-5" />,
          title: "3. Two-Level Ride Preferences",
          description:
            "Select ghats, coastal runs, distance bands, and pace to unlock personalized route matches.",
        },
      ]}
      alternatePrompt="Already have a RidePulse profile?"
      alternateLabel="Log in instead"
      alternateHref="/login"
      cardTitle="Create Rider Account"
      cardSubtitle="Start with Google verification — no passwords or personal clutter."
    >
      <div className="space-y-6">
        <GoogleAuthButton
          mode="signup"
          isLoading={isAuthenticating}
          onSuccess={(tokens) => void handleGoogleTokens(tokens, "signup")}
        />

        {/* Guest Read-Only vs Rider Write Access Comparison */}
        <div className="space-y-3 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 text-xs">
          <div className="font-semibold text-slate-200">
            Guest vs. Registered Rider Access
          </div>

          <div className="space-y-2 text-slate-400">
            <div className="flex items-start gap-2">
              <Eye className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span>
                <strong className="text-slate-200">Guests (Read-Only):</strong>{" "}
                Browse ongoing, upcoming &amp; completed trips and filter by tags.
              </span>
            </div>
            <div className="flex items-start gap-2">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span>
                <strong className="text-emerald-300">Riders (Read + Write):</strong>{" "}
                Custom avatar &amp; handle, saved Ride DNA, custom Level 2 tags, and
                route DNA matching.
              </span>
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-slate-500">
          Want to explore first?{" "}
          <Link
            href="/"
            className="font-medium text-slate-300 underline-offset-4 hover:underline"
          >
            View ongoing &amp; upcoming trips
          </Link>
        </p>
      </div>
    </AuthSplitShell>
  );
}
