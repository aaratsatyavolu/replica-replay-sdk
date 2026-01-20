import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAppOctokit } from "@/lib/github";

export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Validate environment variables
    if (!process.env.GITHUB_APP_ID) {
      console.error("GITHUB_APP_ID is not set");
      return NextResponse.json(
        { error: "GitHub App ID not configured" },
        { status: 500 }
      );
    }

    if (!process.env.GITHUB_APP_PRIVATE_KEY) {
      console.error("GITHUB_APP_PRIVATE_KEY is not set");
      return NextResponse.json(
        { error: "GitHub App private key not configured" },
        { status: 500 }
      );
    }

    console.log("Attempting to get GitHub app Octokit instance...");
    let appOctokit;
    try {
      appOctokit = getAppOctokit();
      console.log("Successfully created Octokit instance");
    } catch (octokitError) {
      const octokitErrorMessage = octokitError instanceof Error ? octokitError.message : String(octokitError);
      const octokitErrorStack = octokitError instanceof Error ? octokitError.stack : undefined;
      console.error("Failed to create Octokit instance:", octokitErrorMessage, octokitErrorStack);
      return NextResponse.json(
        { 
          error: "Failed to initialize GitHub client",
          details: octokitErrorMessage 
        },
        { status: 500 }
      );
    }

    // Get all installations for this app
    console.log("Fetching installations from GitHub...");
    let installations;
    try {
      const response = await appOctokit.rest.apps.listInstallations();
      console.log("Raw GitHub API response:", {
        status: response.status,
        hasData: !!response.data,
        dataKeys: response.data ? Object.keys(response.data) : [],
        dataType: typeof response.data,
      });
      
      // GitHub API returns { data: { installations: [...] } }
      // But check if response.data is already an array or has installations property
      const responseData = response.data;
      
      if (!responseData) {
        throw new Error("GitHub API returned empty response");
      }
      
      // Handle different possible response structures
      if (Array.isArray(responseData)) {
        // If response.data is directly an array
        installations = responseData;
        console.log("Response data is directly an array with", installations.length, "items");
      } else if (Array.isArray(responseData.installations)) {
        // If response.data has an installations property
        installations = responseData.installations;
        console.log("Found installations array with", installations.length, "items");
      } else {
        // Log the full structure to debug
        console.error("Unexpected response structure:", JSON.stringify(responseData, null, 2));
        throw new Error(`Expected installations array, got: ${typeof responseData.installations}. Response structure: ${JSON.stringify(Object.keys(responseData))}`);
      }
    } catch (apiError) {
      const apiErrorMessage = apiError instanceof Error ? apiError.message : String(apiError);
      const apiErrorStack = apiError instanceof Error ? apiError.stack : undefined;
      console.error("GitHub API error:", apiErrorMessage, apiErrorStack);
      return NextResponse.json(
        { 
          error: "Failed to fetch installations from GitHub",
          details: apiErrorMessage 
        },
        { status: 500 }
      );
    }

    // installations is now set from the try block above
    console.log(`Found ${installations.length} installations to sync`);

    const syncedInstallations = [];
    const errors = [];

    // For each installation, fetch details and save to database
    for (const installation of installations) {
      try {
        const { data: installationDetails } = await appOctokit.rest.apps.getInstallation({
          installation_id: installation.id,
        });

        // Extract account info
        const account = installationDetails.account as {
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
            installation_id: installation.id,
            account_login: accountLogin,
            account_type: accountType,
            account_avatar_url: accountAvatarUrl,
            permissions: installationDetails.permissions as Record<string, string>,
            repository_selection: installationDetails.repository_selection,
          },
          {
            onConflict: "user_id,installation_id",
          }
        );

        if (error) {
          console.error(`Database error for installation ${installation.id}:`, error);
          errors.push(`Installation ${installation.id}: ${error.message}`);
        } else {
          syncedInstallations.push(installation.id);
          console.log(`Successfully synced installation ${installation.id} for account ${accountLogin}`);
        }
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : String(err);
        console.error(`Error syncing installation ${installation.id}:`, errorMessage);
        errors.push(`Installation ${installation.id}: ${errorMessage}`);
      }
    }

    if (errors.length > 0 && syncedInstallations.length === 0) {
      return NextResponse.json(
        { 
          error: "Failed to sync installations",
          details: errors 
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      synced: syncedInstallations.length,
      total: installations.length,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    const errorStack = error instanceof Error ? error.stack : undefined;
    console.error("Error syncing installations:", errorMessage, errorStack);
    return NextResponse.json(
      { 
        error: "Failed to sync installations",
        details: errorMessage,
        stack: errorStack 
      },
      { status: 500 }
    );
  }
}
