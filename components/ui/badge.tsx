import * as React from "react";
import { cn } from "@/lib/utils/cn";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "muted";
}

function Badge({ className, variant = "default", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-block text-[9px] tracking-editorial uppercase",
        variant === "default" && "text-black",
        variant === "muted"   && "text-zinc-400",
        className,
      )}
      {...props}
    />
  );
}

export { Badge };
