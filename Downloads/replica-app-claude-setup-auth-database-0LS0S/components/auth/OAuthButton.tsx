"use client";

import { useState } from "react";
import { Github } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";

interface OAuthButtonProps {
  mode?: "signup" | "login";
}

export function OAuthButton({ mode = "signup" }: OAuthButtonProps) {
  const [loading, setLoading] = useState(false);

  const handleOAuthLogin = async () => {
    setLoading(true);
    const supabase = createClient();

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "github",
      options: {
        redirectTo: `${window.location.origin}/callback`,
      },
    });

    if (error) {
      console.error("OAuth error:", error);
      setLoading(false);
    }
  };

  return (
    <Button
      onClick={handleOAuthLogin}
      loading={loading}
      size="lg"
      className="w-full"
    >
      <Github className="h-5 w-5" />
      {mode === "signup" ? "Continue with GitHub" : "Sign in with GitHub"}
    </Button>
  );
}
