"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface AccordionContextValue {
  openValue: string | null;
  toggleValue: (value: string) => void;
}

const AccordionContext = React.createContext<AccordionContextValue | null>(null);

interface AccordionItemContextValue {
  value: string;
  isOpen: boolean;
  triggerId: string;
  contentId: string;
}

const AccordionItemContext = React.createContext<AccordionItemContextValue | null>(null);

export interface AccordionProps extends React.HTMLAttributes<HTMLDivElement> {
  type?: "single";
  collapsible?: boolean;
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
}

function Accordion({
  collapsible = true,
  defaultValue,
  value,
  onValueChange,
  className,
  children,
  ...props
}: AccordionProps) {
  const [internalValue, setInternalValue] = React.useState<string | null>(
    defaultValue ?? null,
  );
  const isControlled = value !== undefined;
  const openValue = isControlled ? value || null : internalValue;

  const toggleValue = React.useCallback(
    (itemValue: string) => {
      const next = openValue === itemValue ? (collapsible ? null : itemValue) : itemValue;
      if (!isControlled) {
        setInternalValue(next);
      }
      onValueChange?.(next ?? "");
    },
    [collapsible, isControlled, onValueChange, openValue],
  );

  return (
    <AccordionContext.Provider value={{ openValue, toggleValue }}>
      <div data-slot="accordion" className={cn("w-full", className)} {...props}>
        {children}
      </div>
    </AccordionContext.Provider>
  );
}

export interface AccordionItemProps extends React.HTMLAttributes<HTMLDivElement> {
  value: string;
}

function AccordionItem({ value, className, children, ...props }: AccordionItemProps) {
  const ctx = React.useContext(AccordionContext);
  const reactId = React.useId();
  const isOpen = ctx?.openValue === value;

  return (
    <AccordionItemContext.Provider
      value={{
        value,
        isOpen,
        triggerId: `accordion-trigger-${reactId}`,
        contentId: `accordion-content-${reactId}`,
      }}
    >
      <div
        data-slot="accordion-item"
        data-state={isOpen ? "open" : "closed"}
        className={cn("border-b border-white/[0.08]", className)}
        {...props}
      >
        {children}
      </div>
    </AccordionItemContext.Provider>
  );
}

function AccordionTrigger({
  className,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const accordion = React.useContext(AccordionContext);
  const item = React.useContext(AccordionItemContext);
  if (!accordion || !item) return null;

  return (
    <h3 className="flex">
      <button
        id={item.triggerId}
        type="button"
        aria-expanded={item.isOpen}
        aria-controls={item.contentId}
        data-slot="accordion-trigger"
        data-state={item.isOpen ? "open" : "closed"}
        onClick={() => accordion.toggleValue(item.value)}
        className={cn(
          "flex flex-1 items-center justify-between gap-4 py-4.5 text-left text-sm sm:text-base font-medium text-[#F4F2EC] transition-colors hover:text-[#D1A450] cursor-pointer",
          className,
        )}
        {...props}
      >
        <span>{children}</span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "h-4 w-4 shrink-0 text-[#9CA6BA] transition-transform duration-200",
            item.isOpen && "rotate-180 text-[#D1A450]",
          )}
        />
      </button>
    </h3>
  );
}

function AccordionContent({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const item = React.useContext(AccordionItemContext);
  const prefersReducedMotion = useReducedMotion();
  if (!item) return null;

  return (
    <AnimatePresence initial={false}>
      {item.isOpen && (
        <motion.div
          id={item.contentId}
          role="region"
          aria-labelledby={item.triggerId}
          data-slot="accordion-content"
          data-state="open"
          initial={prefersReducedMotion ? false : { height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={prefersReducedMotion ? undefined : { height: 0, opacity: 0 }}
          transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
          className="overflow-hidden"
        >
          <div className={cn("pb-5 pt-0.5 text-sm text-[#9CA6BA] leading-relaxed", className)}>
            {children}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent };
