import { clsx, type ClassValue } from "clsx";
import { differenceInCalendarDays, eachDayOfInterval, format, parseISO } from "date-fns";
import type { TimeEntry } from "@/lib/types";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function formatDate(date: string, pattern = "MMM d") {
  return format(parseISO(date), pattern);
}

export function getEntryHours(entry: TimeEntry) {
  const [startHour, startMinute] = entry.startTime.split(":").map(Number);
  const [endHour, endMinute] = entry.endTime.split(":").map(Number);
  const start = startHour * 60 + startMinute;
  const end = endHour * 60 + endMinute;
  return Math.max(0, (end - start - entry.breakMinutes) / 60);
}

export function getEntriesTotal(entries: TimeEntry[]) {
  return entries.reduce((sum, entry) => sum + getEntryHours(entry), 0);
}

export function businessDaysBetween(startDate: string, endDate: string) {
  return eachDayOfInterval({ start: parseISO(startDate), end: parseISO(endDate) }).filter((date) => {
    const day = date.getDay();
    return day !== 0 && day !== 6;
  }).length;
}

export function calendarDaysBetween(startDate: string, endDate: string) {
  return differenceInCalendarDays(parseISO(endDate), parseISO(startDate)) + 1;
}
