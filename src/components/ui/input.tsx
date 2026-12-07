import * as React from "react";
import { cn } from "@/lib/utils";

const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => {
  return (
    <input
      type={type}
      className={cn(
        "flex h-11 sm:h-10 w-full rounded-lg border border-[#F3EDE0]/18 bg-[#0E1D18]/80 px-3.5 py-2 text-base sm:text-sm text-[#F3EDE0] placeholder:text-[#9AA896] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E78368] disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Input.displayName = "Input";

export { Input };
