"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { Card, CardHeader, CardContent } from "@/components/ui/Card";
import { OAuthButton } from "@/components/auth/OAuthButton";

function LoginContent() {
  const searchParams = useSearchParams();
  const mode = searchParams.get("mode") || "signup";
  const error = searchParams.get("error");

  const isLogin = mode === "login";

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md">
        <Card className="shadow-lg">
          <CardHeader className="text-center pb-2">
            {/* Logo */}
            <div className="mx-auto mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600">
              <span className="text-2xl font-bold text-white">R</span>
            </div>

            <h1 className="text-2xl font-bold text-gray-900">
              {isLogin ? "Welcome back" : "Welcome to Replica"}
            </h1>
            <p className="mt-2 text-gray-500">
              Simulate A/B tests before you ship
            </p>
          </CardHeader>

          <CardContent className="pt-6">
            {error && (
              <div className="mb-4 rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">
                {error === "auth_failed"
                  ? "Authentication failed. Please try again."
                  : "An error occurred. Please try again."}
              </div>
            )}

            <OAuthButton mode={isLogin ? "login" : "signup"} />

            <div className="mt-6 text-center">
              {isLogin ? (
                <p className="text-sm text-gray-500">
                  Don&apos;t have an account?{" "}
                  <Link
                    href="/login"
                    className="font-medium text-blue-600 hover:text-blue-700"
                  >
                    Sign up
                  </Link>
                </p>
              ) : (
                <p className="text-sm text-gray-500">
                  Already have an account?{" "}
                  <Link
                    href="/login?mode=login"
                    className="font-medium text-blue-600 hover:text-blue-700"
                  >
                    Sign in
                  </Link>
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Footer links */}
        <div className="mt-6 text-center text-xs text-gray-400">
          <p>
            By continuing, you agree to our{" "}
            <a href="#" className="underline hover:text-gray-500">
              Terms of Service
            </a>{" "}
            and{" "}
            <a href="#" className="underline hover:text-gray-500">
              Privacy Policy
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="animate-pulse text-gray-400">Loading...</div>
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
