"use client";

import { ReactNode } from "react";
import { Circle, CheckCircle2 } from "lucide-react";

interface TodoCardProps {
  complete: boolean;
  disabled?: boolean;
  icon: ReactNode;
  title: string;
  description: string;
  action: ReactNode;
}

export function TodoCard({
  complete,
  disabled,
  icon,
  title,
  description,
  action,
}: TodoCardProps) {
  return (
    <div
      className={`flex items-start gap-4 rounded-xl border p-6 transition-colors ${
        complete
          ? "border-green-200 bg-green-50"
          : "border-gray-200 bg-white"
      } ${disabled && !complete ? "opacity-60" : ""}`}
    >
      {/* Status icon */}
      <div className="flex-shrink-0 pt-0.5">
        {complete ? (
          <CheckCircle2 className="h-6 w-6 text-green-600" />
        ) : (
          <Circle className="h-6 w-6 text-gray-300" />
        )}
      </div>

      {/* Service icon */}
      <div className="flex-shrink-0">{icon}</div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <h3
          className={`font-semibold ${
            complete ? "text-green-900" : "text-gray-900"
          }`}
        >
          {title}
        </h3>
        <p
          className={`mt-1 text-sm ${
            complete ? "text-green-700" : "text-gray-500"
          }`}
        >
          {description}
        </p>
      </div>

      {/* Action */}
      <div className="flex-shrink-0">{action}</div>
    </div>
  );
}
