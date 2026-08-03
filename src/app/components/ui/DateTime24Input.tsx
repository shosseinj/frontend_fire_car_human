"use client";

import { useState, type HTMLAttributes } from "react";
import Time24Input from "./Time24Input";

type DateTimeParts = {
  date: string;
  time: string;
};

const splitDateTimeLocal = (value?: string): DateTimeParts => {
  const normalized = String(value ?? "").trim();
  const match = normalized.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/);
  return match ? { date: match[1], time: match[2] } : { date: "", time: "" };
};

export type DateTime24InputProps = Omit<HTMLAttributes<HTMLDivElement>, "defaultValue" | "onChange"> & {
  name: string;
  defaultValue?: string;
  required?: boolean;
  disabled?: boolean;
  dateAriaLabel?: string;
  timeAriaLabel?: string;
};

export default function DateTime24Input({
  name,
  defaultValue,
  required = false,
  disabled = false,
  dateAriaLabel = "تاریخ",
  timeAriaLabel = "ساعت به فرمت ۲۴ ساعته",
  className,
  ...props
}: DateTime24InputProps) {
  const initial = splitDateTimeLocal(defaultValue);
  const [date, setDate] = useState(initial.date);
  const [time, setTime] = useState(initial.time);
  const combinedValue = date && time ? `${date}T${time}` : "";

  return (
    <div {...props} className={[className, "app-datetime-input-24"].filter(Boolean).join(" ")}>
      <input
        type="date"
        value={date}
        onChange={(event) => setDate(event.target.value)}
        required={required}
        disabled={disabled}
        dir="ltr"
        aria-label={dateAriaLabel}
      />
      <Time24Input
        value={time}
        onValueChange={setTime}
        required={required}
        disabled={disabled}
        aria-label={timeAriaLabel}
      />
      <input type="hidden" name={name} value={combinedValue} readOnly />
    </div>
  );
}
