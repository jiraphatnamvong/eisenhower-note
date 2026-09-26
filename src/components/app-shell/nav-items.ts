"use client";

import {
  CalendarIcon,
  LayoutGridIcon,
  RadarIcon,
  StickyNoteIcon,
} from "lucide-react";
import { usePathname } from "next/navigation";

export const NAV_ITEMS = [
  { href: "/", label: "Matrix", icon: LayoutGridIcon, exact: true },
  { href: "/notes", label: "Notes", icon: StickyNoteIcon, exact: false },
  { href: "/calendar", label: "Calendar", icon: CalendarIcon, exact: false },
  { href: "/dashboard", label: "Dashboard", icon: RadarIcon, exact: false },
] as const;

export function useNavActive(href: string, exact: boolean) {
  const pathname = usePathname();
  return exact ? pathname === href : pathname.startsWith(href);
}
