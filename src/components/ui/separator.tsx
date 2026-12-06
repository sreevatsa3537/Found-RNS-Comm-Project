import { cn } from "@/lib/utils";

export function Separator({ className }: { className?: string }) {
  return (
    <hr
      className={cn("my-4 border-0 border-t border-[#F3EDE0]/14", className)}
    />
  );
}
