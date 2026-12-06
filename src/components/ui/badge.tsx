import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono-code text-[11px] font-medium tracking-wide transition-colors",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-[#E78368] text-[#12231D]",
        cream:
          "border-transparent bg-[#F3EDE0] text-[#142620]",
        forest:
          "border-[#F3EDE0]/20 bg-[#142620] text-[#F3EDE0]",
        sage:
          "border-[#9AA896]/30 bg-[#9AA896]/15 text-[#D8E2D5]",
        outline:
          "border-[#F3EDE0]/25 bg-transparent text-[#F3EDE0]",
        outlineDark:
          "border-[#142620]/25 bg-transparent text-[#142620]",
        warning:
          "border-[#E78368]/40 bg-[#E78368]/15 text-[#F5C3B4]",
        destructive:
          "border-[#C94C3A]/40 bg-[#C94C3A]/20 text-[#F7C5BE]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
