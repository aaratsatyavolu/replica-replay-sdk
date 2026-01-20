import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);

  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const configurationId = searchParams.get("configurationId");
  const teamId = searchParams.get("teamId"); // null if personal account

  if (!code) {
    return NextResponse.redirect(`${origin}/?error=vercel_no_code`);
  }

  // Decode state
  let nextPath = "/"; // Route group (dashboard) creates / not /dashboard
  let userId: string | null = null;

  if (state) {
    try {
      const decoded = JSON.parse(Buffer.from(state, "base64").toString());
      nextPath = decoded.next || "/";
      userId = decoded.userId;
    } catch (e) {
      console.error("Failed to decode state:", e);
    }
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(
      `${origin}/login?next=${encodeURIComponent(nextPath)}`
    );
  }

  if (!process.env.VERCEL_CLIENT_ID || !process.env.VERCEL_CLIENT_SECRET) {
    return NextResponse.redirect(
      `${origin}/?error=vercel_not_configured`
    );
  }

  try {
    // Exchange code for access token
    const tokenResponse = await fetch(
      "https://api.vercel.com/v2/oauth/access_token",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          client_id: process.env.VERCEL_CLIENT_ID,
          client_secret: process.env.VERCEL_CLIENT_SECRET,
          code,
          redirect_uri: `${process.env.NEXT_PUBLIC_APP_URL}/api/vercel/callback`,
        }),
      }
    );

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.json();
      console.error("Token exchange failed:", errorData);
      return NextResponse.redirect(
        `${origin}/?error=vercel_token_failed`
      );
    }

    const tokenData = await tokenResponse.json();
    const { access_token, token_type, team_id } = tokenData;

    // Get team/user info
    let teamName = null;
    let teamSlug = null;

    const finalTeamId = team_id || teamId;

    if (finalTeamId) {
      const teamResponse = await fetch(
        `https://api.vercel.com/v2/teams/${finalTeamId}`,
        {
          headers: {
            Authorization: `Bearer ${access_token}`,
          },
        }
      );

      if (teamResponse.ok) {
        const teamData = await teamResponse.json();
        teamName = teamData.name;
        teamSlug = teamData.slug;
      }
    }

    // Upsert Vercel connection
    const { error: dbError } = await supabase
      .from("vercel_connections")
      .upsert(
        {
          user_id: user.id,
          access_token,
          token_type: token_type || "Bearer",
          team_id: finalTeamId || null,
          team_name: teamName,
          team_slug: teamSlug,
          configuration_id: configurationId,
        },
        {
          onConflict: "user_id,team_id",
        }
      );

    if (dbError) {
      console.error("Failed to save Vercel connection:", dbError);
      return NextResponse.redirect(
        `${origin}/?error=vercel_save_failed`
      );
    }

    // Redirect to dashboard (/) or vercel page with success indicator
    // Use vercel=connected to trigger a refresh and show success
    return NextResponse.redirect(`${origin}${nextPath}?vercel=connected`);
  } catch (error) {
    console.error("Vercel OAuth error:", error);
    return NextResponse.redirect(
      `${origin}/?error=vercel_oauth_failed`
    );
  }
}
