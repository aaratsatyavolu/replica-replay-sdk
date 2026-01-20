import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const origin = requestUrl.origin;

  if (code) {
    const supabase = await createClient();

    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      console.error("Auth error:", error);
      return NextResponse.redirect(`${origin}/login?error=auth_failed`);
    }

    // Get the user's profile to check if they're new
    const { data: { user } } = await supabase.auth.getUser();

    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("onboarding_completed, created_at")
        .eq("id", user.id)
        .single<{ onboarding_completed: boolean; created_at: string }>();

      if (profile) {
        const createdAt = new Date(profile.created_at);
        const now = new Date();
        const secondsSinceCreation = (now.getTime() - createdAt.getTime()) / 1000;

        // New user: profile created within last 30 seconds AND onboarding not completed
        const isNewUser = secondsSinceCreation < 30 && !profile.onboarding_completed;

        if (isNewUser) {
          return NextResponse.redirect(`${origin}/welcome`);
        }
      }
    }

    // Returning user - go to dashboard
    return NextResponse.redirect(`${origin}/`);
  }

  // No code, redirect to login
  return NextResponse.redirect(`${origin}/login?error=auth_failed`);
}
