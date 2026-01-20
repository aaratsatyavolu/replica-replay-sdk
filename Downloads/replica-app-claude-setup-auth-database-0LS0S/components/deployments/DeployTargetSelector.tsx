"use client";

import { Triangle, Cloud, Globe } from "lucide-react";
import { cn } from "@/lib/utils";

interface VercelConnection {
  id: string;
  team_name: string | null;
  team_id: string | null;
}

interface NetlifyConnection {
  id: string;
  account_name: string | null;
  account_id: string | null;
}

interface DeployTargetSelectorProps {
  selected: "replica" | "user" | "netlify";
  onSelect: (target: "replica" | "user" | "netlify") => void;
  vercelConnections: VercelConnection[];
  netlifyConnections?: NetlifyConnection[];
  selectedConnectionId?: string;
  onSelectConnection?: (id: string, type: "vercel" | "netlify") => void;
  disabled?: boolean;
}

export function DeployTargetSelector({
  selected,
  onSelect,
  vercelConnections,
  netlifyConnections = [],
  selectedConnectionId,
  onSelectConnection,
  disabled,
}: DeployTargetSelectorProps) {
  const hasVercelConnected = vercelConnections.length > 0;
  const hasNetlifyConnected = netlifyConnections.length > 0;

  return (
    <div className="space-y-3">
      <label className="text-sm font-medium text-gray-700">Deploy to</label>

      <div className="space-y-2">
        {/* Replica Cloud option */}
        <button
          onClick={() => onSelect("replica")}
          disabled={disabled}
          className={cn(
            "w-full p-4 rounded-lg border text-left transition-all",
            selected === "replica"
              ? "border-blue-500 bg-blue-50 ring-1 ring-blue-500"
              : "border-gray-200 hover:border-gray-300 bg-white",
            disabled && "opacity-50 cursor-not-allowed"
          )}
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg">
              <Cloud className="w-4 h-4 text-white" />
            </div>
            <div className="flex-1">
              <div className="font-medium">Replica Cloud</div>
              <div className="text-sm text-gray-500">
                Quick preview on Replica&apos;s infrastructure
              </div>
            </div>
            <div
              className={cn(
                "w-4 h-4 rounded-full border-2",
                selected === "replica"
                  ? "border-blue-500 bg-blue-500"
                  : "border-gray-300"
              )}
            >
              {selected === "replica" && (
                <div className="w-full h-full flex items-center justify-center">
                  <div className="w-1.5 h-1.5 bg-white rounded-full" />
                </div>
              )}
            </div>
          </div>
        </button>

        {/* User's Vercel option */}
        <button
          onClick={() => hasVercelConnected && onSelect("user")}
          disabled={disabled || !hasVercelConnected}
          className={cn(
            "w-full p-4 rounded-lg border text-left transition-all",
            selected === "user"
              ? "border-blue-500 bg-blue-50 ring-1 ring-blue-500"
              : "border-gray-200 hover:border-gray-300 bg-white",
            (!hasVercelConnected || disabled) && "opacity-50 cursor-not-allowed"
          )}
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-black rounded-lg">
              <Triangle className="w-4 h-4 text-white" fill="white" />
            </div>
            <div className="flex-1">
              <div className="font-medium">My Vercel Account</div>
              <div className="text-sm text-gray-500">
                {hasVercelConnected
                  ? "Full build with your environment variables"
                  : "Connect Vercel to enable this option"}
              </div>
            </div>
            <div
              className={cn(
                "w-4 h-4 rounded-full border-2",
                selected === "user"
                  ? "border-blue-500 bg-blue-500"
                  : "border-gray-300"
              )}
            >
              {selected === "user" && (
                <div className="w-full h-full flex items-center justify-center">
                  <div className="w-1.5 h-1.5 bg-white rounded-full" />
                </div>
              )}
            </div>
          </div>
        </button>

        {/* User's Netlify option */}
        <button
          onClick={() => hasNetlifyConnected && onSelect("netlify")}
          disabled={disabled || !hasNetlifyConnected}
          className={cn(
            "w-full p-4 rounded-lg border text-left transition-all",
            selected === "netlify"
              ? "border-blue-500 bg-blue-50 ring-1 ring-blue-500"
              : "border-gray-200 hover:border-gray-300 bg-white",
            (!hasNetlifyConnected || disabled) && "opacity-50 cursor-not-allowed"
          )}
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-teal-500 rounded-lg">
              <Globe className="w-4 h-4 text-white" />
            </div>
            <div className="flex-1">
              <div className="font-medium">My Netlify Account</div>
              <div className="text-sm text-gray-500">
                {hasNetlifyConnected
                  ? "Full build with your environment variables"
                  : "Connect Netlify to enable this option"}
              </div>
            </div>
            <div
              className={cn(
                "w-4 h-4 rounded-full border-2",
                selected === "netlify"
                  ? "border-blue-500 bg-blue-500"
                  : "border-gray-300"
              )}
            >
              {selected === "netlify" && (
                <div className="w-full h-full flex items-center justify-center">
                  <div className="w-1.5 h-1.5 bg-white rounded-full" />
                </div>
              )}
            </div>
          </div>
        </button>
      </div>

      {/* Vercel account selector (if multiple) */}
      {selected === "user" && vercelConnections.length > 1 && (
        <div className="pl-4 border-l-2 border-blue-200 ml-4">
          <label className="text-sm text-gray-600 mb-2 block">
            Select Vercel account
          </label>
          <select
            value={selectedConnectionId}
            onChange={(e) => onSelectConnection?.(e.target.value, "vercel")}
            className="w-full p-2 border border-gray-200 rounded-lg text-sm"
          >
            {vercelConnections.map((conn) => (
              <option key={conn.id} value={conn.id}>
                {conn.team_name || "Personal Account"}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Netlify account selector (if multiple) */}
      {selected === "netlify" && netlifyConnections.length > 1 && (
        <div className="pl-4 border-l-2 border-teal-200 ml-4">
          <label className="text-sm text-gray-600 mb-2 block">
            Select Netlify account
          </label>
          <select
            value={selectedConnectionId}
            onChange={(e) => onSelectConnection?.(e.target.value, "netlify")}
            className="w-full p-2 border border-gray-200 rounded-lg text-sm"
          >
            {netlifyConnections.map((conn) => (
              <option key={conn.id} value={conn.id}>
                {conn.account_name || "Personal Account"}
              </option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}
