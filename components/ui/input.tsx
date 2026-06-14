import * as React from "react";
import { cn } from "@/lib/utils/cn";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          // Editorial: no box — only bottom border
          "w-full bg-transparent",
          "border-0 border-b border-zinc-300",
          "rounded-none",
          "px-0 py-3",
          "text-sm text-black",
          "placeholder:text-zinc-400",
          "focus:outline-none focus:border-black",
          "transition-colors duration-400",
          "disabled:opacity-40 disabled:cursor-not-allowed",
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);

Input.displayName = "Input";

export { Input };
