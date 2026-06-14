import * as React from "react";
import { cn } from "@/lib/utils/cn";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /**
   * size:
   *   "sm"  — 10px text (labels, secondary actions)
   *   "md"  — 12px text (standard CTAs)
   *   "lg"  — 14px text (hero CTAs)
   */
  size?: "sm" | "md" | "lg";
  asChild?: boolean;
}

/** Minimal Slot — merges styles onto a single child element */
function Slot({
  children,
  ...slotProps
}: { children: React.ReactElement } & Record<string, unknown>) {
  return React.cloneElement(children, {
    ...slotProps,
    ...children.props,
    className: cn(
      slotProps.className as string | undefined,
      children.props.className as string | undefined,
    ),
  });
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, size = "md", asChild = false, children, ...props }, ref) => {
    const classes = cn(
      // Base — editorial text button
      "inline-flex items-center gap-2",
      "font-sans uppercase tracking-editorial",
      "border-b border-current pb-[2px]",
      "bg-transparent cursor-pointer",
      "transition-opacity duration-400",
      "hover:opacity-35",
      "disabled:opacity-25 disabled:cursor-not-allowed",
      "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-black",
      "select-none",
      // Sizes
      size === "sm" && "text-[10px]",
      size === "md" && "text-xs",
      size === "lg" && "text-sm",
      className,
    );

    if (asChild && React.isValidElement(children)) {
      return (
        <Slot className={classes} {...(props as Record<string, unknown>)}>
          {children}
        </Slot>
      );
    }

    return (
      <button ref={ref} className={classes} {...props}>
        {children}
      </button>
    );
  },
);

Button.displayName = "Button";

export { Button };
