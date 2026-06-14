import * as React from "react";
import { cn } from "@/lib/utils/cn";

const Label = React.forwardRef<
  HTMLLabelElement,
  React.LabelHTMLAttributes<HTMLLabelElement>
>(({ className, ...props }, ref) => (
  <label
    ref={ref}
    className={cn(
      "block text-[10px] tracking-editorial uppercase text-zinc-400 mb-3",
      className,
    )}
    {...props}
  />
));

Label.displayName = "Label";

export { Label };
