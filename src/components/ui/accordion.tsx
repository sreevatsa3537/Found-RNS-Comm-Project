import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface AccordionContextValue {
  openValue: string | null;
  toggle: (value: string) => void;
}

const AccordionContext = React.createContext<AccordionContextValue | null>(null);
const AccordionItemContext = React.createContext<string>("");

export function Accordion({
  defaultValue = null,
  className,
  children,
}: {
  defaultValue?: string | null;
  className?: string;
  children: React.ReactNode;
}) {
  const [openValue, setOpenValue] = React.useState<string | null>(defaultValue);

  const toggle = (value: string) => {
    setOpenValue((prev) => (prev === value ? null : value));
  };

  return (
    <AccordionContext.Provider value={{ openValue, toggle }}>
      <div className={cn("divide-y divide-[#F3EDE0]/14", className)}>
        {children}
      </div>
    </AccordionContext.Provider>
  );
}

export function AccordionItem({
  value,
  className,
  children,
}: {
  value: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <AccordionItemContext.Provider value={value}>
      <div className={cn("py-1", className)}>{children}</div>
    </AccordionItemContext.Provider>
  );
}

export function AccordionTrigger({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const ctx = React.useContext(AccordionContext);
  const value = React.useContext(AccordionItemContext);
  if (!ctx) return null;

  const isOpen = ctx.openValue === value;

  return (
    <button
      type="button"
      aria-expanded={isOpen}
      onClick={() => ctx.toggle(value)}
      className={cn(
        "flex w-full items-start justify-between gap-4 py-4 text-left font-editorial text-xl font-medium leading-snug text-[#F3EDE0] transition-colors hover:text-[#E78368] cursor-pointer sm:text-2xl",
        className
      )}
    >
      <span className="min-w-0 flex-1 pr-2">{children}</span>
      <ChevronDown
        className={cn(
          "mt-1 size-4 shrink-0 text-[#E78368] transition-transform duration-300",
          isOpen && "rotate-180"
        )}
      />
    </button>
  );
}

export function AccordionContent({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const ctx = React.useContext(AccordionContext);
  const value = React.useContext(AccordionItemContext);
  if (!ctx) return null;

  const isOpen = ctx.openValue === value;

  return (
    <div
      className={cn(
        "grid transition-[grid-template-rows,opacity] duration-300 ease-out",
        isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
      )}
    >
      <div className="overflow-hidden">
        <div
          className={cn(
            "pb-5 text-sm leading-relaxed text-[#B4BFB0]",
            className
          )}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
