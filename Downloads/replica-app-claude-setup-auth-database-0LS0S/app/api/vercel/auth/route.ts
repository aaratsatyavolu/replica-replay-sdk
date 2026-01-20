import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const { searchParams } = new URL(request.url);
  const next = searchParams.get("next") || "/"; // Route group (dashboard) creates / not /dashboard

  // Store the redirect path in state
  const state = Buffer.from(
    JSON.stringify({ next, userId: user.id })
  ).toString("base64");

  if (!process.env.VERCEL_CLIENT_ID) {
    return NextResponse.json(
      { error: "VERCEL_CLIENT_ID not configured" },
      { status: 500 }
    );
  }

  const params = new URLSearchParams({
    client_id: process.env.VERCEL_CLIENT_ID,
    redirect_uri: `${process.env.NEXT_PUBLIC_APP_URL}/api/vercel/callback`,
    scope: "read-all",
    state,
  });

  return NextResponse.redirect(
    `https://vercel.com/integrations/${process.env.VERCEL_CLIENT_ID}/new?${params.toString()}`
  );
}
