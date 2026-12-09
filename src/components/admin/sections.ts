import { Award, BookOpen, Building2, ClipboardCheck, Film, Gamepad2, House, MailSearch, type LucideIcon } from "lucide-react";
import type { SectionKey } from "@/lib/content-schema";

export const SECTION_ICONS: Record<SectionKey, LucideIcon> = {
  general: Building2,
  welcome: House,
  anatomy: MailSearch,
  video: Film,
  lessons: BookOpen,
  games: Gamepad2,
  quiz: ClipboardCheck,
  certificate: Award,
};
