import {
  Briefcase, Car, Coffee, Film, Gift, GraduationCap, HeartPulse, Home, Laptop, Plane, Receipt,
  ShoppingBag, Smartphone, Tag, Utensils, Wallet, Dumbbell, PiggyBank, type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

export const ICONS: Record<string, LucideIcon> = {
  utensils: Utensils, "shopping-bag": ShoppingBag, car: Car, receipt: Receipt, film: Film,
  "heart-pulse": HeartPulse, "graduation-cap": GraduationCap, briefcase: Briefcase, laptop: Laptop,
  tag: Tag, home: Home, plane: Plane, coffee: Coffee, gift: Gift, smartphone: Smartphone,
  wallet: Wallet, dumbbell: Dumbbell, "piggy-bank": PiggyBank,
};

export const COLORS = ["#8b5cf6", "#3b82f6", "#06b6d4", "#14b8a6", "#22c55e", "#eab308", "#f97316", "#ef4444", "#ec4899", "#64748b"];

export function CategoryIcon({ icon, color, className }: { icon?: string | null; color?: string | null; className?: string }) {
  const Icon = ICONS[icon ?? "tag"] ?? Tag;
  const c = color ?? "#64748b";
  return (
    <span
      className={cn("inline-flex size-9 shrink-0 items-center justify-center rounded-xl", className)}
      style={{ backgroundColor: `${c}22`, color: c }}
    >
      <Icon className="size-4" aria-hidden="true" />
    </span>
  );
}
