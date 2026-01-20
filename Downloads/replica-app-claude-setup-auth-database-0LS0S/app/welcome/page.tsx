"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";

export default function WelcomePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    // Check if user should see this page
    const checkOnboarding = async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        router.push("/login");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("onboarding_completed, created_at")
        .eq("id", user.id)
        .single();

      if (profile?.onboarding_completed) {
        // Already completed onboarding, skip to dashboard
        router.push("/");
        return;
      }

      setChecking(false);
    };

    checkOnboarding();
  }, [router]);

  const handleGetStarted = async () => {
    setLoading(true);

    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (user) {
      // Mark onboarding as completed
      await supabase
        .from("profiles")
        .update({ onboarding_completed: true })
        .eq("id", user.id);
    }

    // Small delay for visual feedback
    await new Promise((resolve) => setTimeout(resolve, 500));

    router.push("/");
  };

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-pulse text-gray-400">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md text-center">
        <div className="mb-8 text-6xl">🎉</div>

        <h1 className="text-3xl font-bold text-gray-900 mb-4">
          Welcome to Replica!
        </h1>

        <p className="text-gray-500 mb-8 leading-relaxed">
          Simulate A/B tests with AI-powered user agents before you ship.
          Let&apos;s get your first project set up.
        </p>

        <Button onClick={handleGetStarted} loading={loading} size="lg">
          Get Started
        </Button>
      </div>
    </div>
  );
}
