import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAppOctokit } from "@/lib/github";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);

  const installationId = searchParams.get("installation_id");
  const setupAction = searchParams.get("setup_action");

  console.log("GitHub callback received:", { installationId, setupAction, url: request.url });

  if (!installationId) {
    console.error("Missing installation_id in callback");
    return NextResponse.redirect(`${origin}/?error=missing_installation_id`);
  }

  // Handle update action - same as initial install
  // GitHub sends setup_action=update when installation permissions/repos are updated
  if (setupAction === "update") {
    console.log("Processing installation update");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    // Redirect to login, then back to complete installation
    return NextResponse.redirect(
      `${origin}/login?next=/api/github/callback?installation_id=${installationId}`
    );
  }

  try {
    if (setupAction === "delete") {
      await supabase
        .from("github_installations")
        .delete()
        .eq("installation_id", parseInt(installationId))
        .eq("user_id", user.id);

      return NextResponse.redirect(`${origin}/?github=uninstalled`);
    }

    // Fetch installation details from GitHub
    const appOctokit = getAppOctokit();
    const { data: installation } = await appOctokit.rest.apps.getInstallation({
      installation_id: parseInt(installationId),
    });

    // Extract account info - handle both User and Organization types
    const account = installation.account as {
      login?: string;
      slug?: string;
      name?: string;
      type?: string;
      avatar_url?: string;
    } | null;

    const accountLogin = account?.login || account?.slug || account?.name || "";
    const accountType = account?.type || "User";
    const accountAvatarUrl = account?.avatar_url || null;

    // Upsert installation record
    const { error } = await supabase.from("github_installations").upsert(
      {
        user_id: user.id,
        installation_id: parseInt(installationId),
        account_login: accountLogin,
        account_type: accountType,
        account_avatar_url: accountAvatarUrl,
        permissions: installation.permissions as Record<string, string>,
        repository_selection: installation.repository_selection,
      },
      {
        onConflict: "user_id,installation_id",
      }
    );

    if (error) {
      console.error("Error saving installation:", error);
      return NextResponse.redirect(`${origin}/?error=save_failed`);
    }

    // Redirect back to dashboard to view installations and repositories
    console.log("GitHub installation saved successfully, redirecting to dashboard");
    return NextResponse.redirect(`${origin}/?github=connected`);
  } catch (error) {
    console.error("GitHub callback error:", error);
    return NextResponse.redirect(`${origin}/?error=github_error`);
  }
}
