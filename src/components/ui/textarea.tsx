import * as React from "react";
import { cn } from "@/lib/utils";

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => {
  return (
    <textarea
      className={cn(
        "flex min-h-[104px] sm:min-h-[96px] w-full rounded-lg border border-[#F3EDE0]/18 bg-[#0E1D18]/80 px-3.5 py-2.5 text-base sm:text-sm text-[#F3EDE0] placeholder:text-[#9AA896] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E78368] disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Textarea.displayName = "Textarea";

export { Textarea };
