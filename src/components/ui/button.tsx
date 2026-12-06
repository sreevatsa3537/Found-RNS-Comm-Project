import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E78368] focus-visible:ring-offset-2 focus-visible:ring-offset-[#142620] disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-[#E78368] text-[#12231D] shadow-sm hover:bg-[#D66B4F] active:scale-[0.99]",
        cream:
          "bg-[#F3EDE0] text-[#142620] shadow-sm hover:bg-[#FAF7F0] active:scale-[0.99]",
        forest:
          "bg-[#142620] text-[#F3EDE0] border border-[#F3EDE0]/15 hover:bg-[#1D352D]",
        outline:
          "border border-[#F3EDE0]/25 bg-transparent text-[#F3EDE0] hover:bg-[#F3EDE0] hover:text-[#142620]",
        outlineDark:
          "border border-[#142620]/30 bg-transparent text-[#142620] hover:bg-[#142620] hover:text-[#F3EDE0]",
        ghost:
          "bg-transparent text-[#F3EDE0] hover:bg-[#F3EDE0]/10",
        destructive:
          "bg-[#C94C3A] text-[#FAF7F0] hover:bg-[#B23E2E]",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-12 rounded-lg px-7 text-base",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
