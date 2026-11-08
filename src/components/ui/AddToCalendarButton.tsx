"use client";

import * as React from "react";
import { CalendarPlus, Check } from "lucide-react";
import { buttonVariants, type ButtonVariant } from "@/components/ui/Button";
import { downloadIcs, type IcsEvent } from "@/lib/calendar";

type Serializable = Omit<IcsEvent, "start" | "end"> & { start: string; end: string };

interface Props {
  filename: string;
  events: Serializable[];
  label?: string;
  variant?: ButtonVariant;
  size?: "sm" | "md" | "lg";
  className?: string;
}

/** Downloads an .ics file so the event lands in Google, Apple or Outlook calendars. */
export function AddToCalendarButton({ filename, events, label = "Add to calendar", variant = "outline", size = "sm", className }: Props) {
  const [done, setDone] = React.useState(false);

  return (
    <button
      type="button"
      className={buttonVariants({ variant, size, className })}
      onClick={() => {
        downloadIcs(
          filename,
          events.map((e) => ({ ...e, start: new Date(e.start), end: new Date(e.end) }))
        );
        setDone(true);
        setTimeout(() => setDone(false), 2500);
      }}
    >
      {done ? <Check className="h-4 w-4" /> : <CalendarPlus className="h-4 w-4" />}
      {done ? "Calendar file downloaded" : label}
    </button>
  );
}
