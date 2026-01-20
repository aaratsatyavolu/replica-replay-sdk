import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { createHmac } from "crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export async function POST(request: Request) {
  const body = await request.text();
  const headersList = await headers();

  const signature = headersList.get("x-hub-signature-256");
  const event = headersList.get("x-github-event");

  if (!verifyWebhookSignature(body, signature)) {
    console.error("Invalid webhook signature");
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const payload = JSON.parse(body);
  const supabase = createAdminClient();

  try {
    switch (event) {
      case "installation":
        await handleInstallationEvent(payload, supabase);
        break;

      case "installation_repositories":
        console.log("Repos changed for installation:", payload.installation?.id);
        break;

      default:
        console.log(`Received event: ${event}`);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Webhook processing error:", error);
    return NextResponse.json({ error: "Processing failed" }, { status: 500 });
  }
}

function verifyWebhookSignature(
  body: string,
  signature: string | null
): boolean {
  if (!signature) return false;

  const hmac = createHmac("sha256", process.env.GITHUB_APP_WEBHOOK_SECRET!);
  const digest = "sha256=" + hmac.update(body).digest("hex");

  return signature === digest;
}

async function handleInstallationEvent(
  payload: { action: string; installation: { id: number } },
  supabase: SupabaseClient<Database>
) {
  const { action, installation } = payload;

  if (action === "deleted") {
    await supabase
      .from("github_installations")
      .delete()
      .eq("installation_id", installation.id);
    console.log(`Installation ${installation.id} deleted`);
  }

  if (action === "suspend") {
    await supabase
      .from("github_installations")
      .update({ suspended_at: new Date().toISOString() })
      .eq("installation_id", installation.id);
    console.log(`Installation ${installation.id} suspended`);
  }

  if (action === "unsuspend") {
    await supabase
      .from("github_installations")
      .update({ suspended_at: null })
      .eq("installation_id", installation.id);
    console.log(`Installation ${installation.id} unsuspended`);
  }
}
