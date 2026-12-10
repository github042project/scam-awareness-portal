import { BookOpen, Building2, ClipboardCheck, Route, type LucideIcon } from "lucide-react";
import type { SectionKey } from "@/lib/content-schema";

export const SECTION_ICONS: Record<SectionKey, LucideIcon> = {
  general: Building2,
  home: Route,
  lessons: BookOpen,
  quiz: ClipboardCheck,
};
